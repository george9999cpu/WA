import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AppState as PhoneAppState } from "react-native";

import type { Area, MeetingPoint } from "@/data/areas";
import type { Listing, ListingStatus, NewListing } from "@/data/listings";
import type { Meetup } from "@/data/meetups";
import type { ClothingRequest } from "@/data/requests";
import type { User } from "@/data/users";
import type { NewWish, SwapWant, Wish } from "@/data/wishes";
import {
  canChangeStatus,
  canEditListing,
} from "@/features/listings/listing-rules";
import {
  deleteListingRow,
  fetchListings,
  insertListing,
  setListingStatus,
  updateListingRow,
} from "@/features/listings/listings-api";
import {
  cancelMeetupRow,
  completeHandoverRow,
  confirmMeetupRow,
  createHandoverCodeRow,
  fetchAreas,
  fetchMeetingPoints,
  fetchMeetups,
  proposeMeetupRow,
  type HandoverCode,
  type HandoverResult,
} from "@/features/pickup/pickup-api";
import { validateMeetupTime } from "@/features/pickup/pickup-rules";
import { fetchProfiles, updateProfileRow } from "@/features/profile/profile-api";
import {
  canAcceptRequest,
  checkCanSendRequest,
} from "@/features/requests/request-rules";
import {
  acceptRequestRow,
  cancelRequestRow,
  fetchRequests,
  insertRequest,
  rejectRequestRow,
  withdrawRequestRow,
} from "@/features/requests/requests-api";
import type { ListingDraft } from "@/features/scan/draft-rules";
import {
  deleteWishRow,
  fetchSwapWants,
  fetchWishes,
  insertWish,
  updateWishRow,
} from "@/features/wishlist/wishes-api";
import { getErrorMessage, isConnectionError } from "@/lib/errors";
import { playError, playSuccess } from "@/lib/feedback";
import { uploadPhoto, type PhotoChoice } from "@/lib/photos";
import { supabase } from "@/lib/supabase";
import { useAuth } from "./auth-context";

type AppData = {
  users: User[];
  listings: Listing[];
  requests: ClothingRequest[];
  areas: Area[];
  meetingPoints: MeetingPoint[];
  meetups: Meetup[];
  wishes: Wish[];
  swapWants: SwapWant[];
};

type AppState = AppData & {
  currentUserId: string;
  loading: boolean;
  loadError: string;
};

type ProfileInput = Pick<User, "name" | "location" | "bio"> & {
  photo: PhotoChoice | null;
};

//every action returns an error message, or null when it worked
type ActionResult = Promise<string | null>;

type AppContextValue = {
  state: AppState;
  refresh: (quiet?: boolean) => Promise<AppData | null>;
  updateProfile: (input: ProfileInput) => ActionResult;
  addListing: (input: NewListing) => ActionResult;
  updateListing: (listingId: string, input: NewListing) => ActionResult;
  deleteListing: (listingId: string) => ActionResult;
  updateListingStatus: (listingId: string, status: ListingStatus) => ActionResult;
  sendRequest: (listingId: string, offerDescription: string, offeredListingId?: string) => ActionResult;
  proposeSwap: (myListingId: string, theirListingId: string) => ActionResult;
  acceptRequest: (requestId: string) => ActionResult;
  rejectRequest: (requestId: string) => ActionResult;
  withdrawRequest: (requestId: string) => ActionResult;
  cancelRequest: (requestId: string, reason: string) => ActionResult;
  proposeMeetup: (requestId: string, meetingPointId: string, meetAt: Date, note: string) => ActionResult;
  confirmMeetup: (meetupId: string) => ActionResult;
  cancelMeetup: (meetupId: string) => ActionResult;
  createHandoverCode: (requestId: string) => Promise<{ code?: HandoverCode; error?: string }>;
  completeHandover: (requestId: string, code: string) => Promise<{ result?: HandoverResult; error?: string }>;
  addWish: (wish: NewWish) => ActionResult;
  updateWish: (wishId: string, wish: NewWish) => ActionResult;
  deleteWish: (wishId: string) => ActionResult;
  //a scanned listing waiting for the create listing form
  pendingDraft: ListingDraft | null;
  setPendingDraft: (draft: ListingDraft | null) => void;
};

const AppContext = createContext<AppContextValue | null>(null);

const emptyData: AppData = {
  users: [],
  listings: [],
  requests: [],
  areas: [],
  meetingPoints: [],
  meetups: [],
  wishes: [],
  swapWants: [],
};

async function loadEverything(): Promise<AppData> {
  const [users, listings, requests, areas, meetingPoints, meetups, wishes, swapWants] =
    await Promise.all([
      fetchProfiles(),
      fetchListings(),
      fetchRequests(),
      fetchAreas(),
      fetchMeetingPoints(),
      fetchMeetups(),
      fetchWishes(),
      fetchSwapWants(),
    ]);

  return { users, listings, requests, areas, meetingPoints, meetups, wishes, swapWants };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const currentUserId = session?.user.id ?? "";

  const [data, setData] = useState<AppData>(emptyData);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [pendingDraft, setPendingDraft] = useState<ListingDraft | null>(null);

  //one handover changes several rows at once; these refs turn the burst of realtime events into one reload
  const reloading = useRef<Promise<AppData | null> | null>(null);
  const reloadAgain = useRef(false);

  const state: AppState = { ...data, currentUserId, loading, loadError };

  //quiet reloads skip the pull to refresh spinner
  async function refresh(quiet = false): Promise<AppData | null> {
    if (!currentUserId) return null;

    if (reloading.current) {
      reloadAgain.current = true;
      return reloading.current;
    }

    if (!quiet) setLoading(true);

    const run = (async () => {
      try {
        let fresh = await loadEverything();

        while (reloadAgain.current) {
          reloadAgain.current = false;
          fresh = await loadEverything();
        }

        setData(fresh);
        setLoadError("");
        return fresh;
      } catch (error) {
        setLoadError(getErrorMessage(error));
        return null;
      } finally {
        setLoading(false);
        reloading.current = null;
      }
    })();

    reloading.current = run;
    return run;
  }

  //load the data after sign in and clear it after sign out
  useEffect(() => {
    if (!currentUserId) {
      setData(emptyData);
      setPendingDraft(null);
      return;
    }

    refresh();

    //realtime: another phone changed a listing, request, meetup or wish
    const channel = supabase
      .channel("wear-again-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "listings" }, () => refresh(true))
      .on("postgres_changes", { event: "*", schema: "public", table: "requests" }, () => refresh(true))
      .on("postgres_changes", { event: "*", schema: "public", table: "meetups" }, () => refresh(true))
      .on("postgres_changes", { event: "*", schema: "public", table: "wishes" }, () => refresh(true))
      .subscribe();

    //coming back to the app after the connection dropped: show what actually happened meanwhile
    const appStateListener = PhoneAppState.addEventListener("change", (phoneState) => {
      if (phoneState === "active") refresh(true);
    });

    return () => {
      supabase.removeChannel(channel);
      appStateListener.remove();
    };
  }, [currentUserId]);

  //runs one change, reloads the data and gives haptic feedback either way
  async function runAction(change: () => Promise<void>) {
    try {
      await change();
      await refresh(true);
      playSuccess();
      return null;
    } catch (error) {
      playError();
      //the database may have moved on, so show its real state next to the message
      refresh(true);
      return getErrorMessage(error);
    }
  }

  function findListing(listingId: string | undefined) {
    return state.listings.find((item) => item.id === listingId);
  }

  function findRequest(requestId: string) {
    return state.requests.find((item) => item.id === requestId);
  }

  async function updateProfile(input: ProfileInput) {
    if (!input.name.trim() || !input.location.trim()) {
      return "Name and location are required.";
    }

    const user = state.users.find((item) => item.id === currentUserId);

    return runAction(async () => {
      const avatarUrl = input.photo
        ? await uploadPhoto(currentUserId, input.photo, "avatar")
        : (user?.avatarUrl ?? null);

      await updateProfileRow(currentUserId, { ...input, avatarUrl });
    });
  }

  async function addListing(input: NewListing) {
    return runAction(async () => {
      const photoUrl = await uploadPhoto(currentUserId, input.photo, "listing");
      await insertListing(input, photoUrl);
    });
  }

  async function updateListing(listingId: string, input: NewListing) {
    const listing = findListing(listingId);

    if (!listing || !canEditListing(listing, currentUserId, state.requests, input)) {
      return "This listing can no longer be edited.";
    }

    return runAction(async () => {
      const photoUrl = await uploadPhoto(currentUserId, input.photo, "listing");
      await updateListingRow(listingId, input, photoUrl);
    });
  }

  async function deleteListing(listingId: string) {
    const listing = findListing(listingId);

    if (!listing || listing.ownerId !== currentUserId) {
      return "You can only delete your own listings.";
    }

    if (listing.status === "reserved") {
      return "A reserved listing cannot be deleted. Cancel its request or make it available first.";
    }

    //requests for the listing are deleted with it by the database
    return runAction(() => deleteListingRow(listingId));
  }

  async function updateListingStatus(listingId: string, status: ListingStatus) {
    const listing = findListing(listingId);

    if (
      !listing ||
      listing.ownerId !== currentUserId ||
      !canChangeStatus(listing.status, status)
    ) {
      return "This status change is not allowed.";
    }

    return runAction(() => setListingStatus(listingId, status));
  }

  async function sendRequest(listingId: string, offerDescription: string, offeredListingId?: string) {
    const listing = findListing(listingId);
    if (!listing) return "This item no longer exists.";

    const offered = offeredListingId ? findListing(offeredListingId) : undefined;
    if (offeredListingId && !offered) return "The listing you offered no longer exists.";

    const problem = checkCanSendRequest(
      listing,
      currentUserId,
      state.requests,
      offerDescription,
      offered,
    );
    if (problem) return problem;

    //the database checks availability again when the row is inserted
    return runAction(() => insertRequest(listingId, listing.type, offerDescription, offeredListingId));
  }

  //a swap request is a normal exchange request that names one of my own listings
  async function proposeSwap(myListingId: string, theirListingId: string) {
    const mine = findListing(myListingId);
    if (!mine) return "Your listing no longer exists.";

    return sendRequest(theirListingId, `Swap for my ${mine.title}`, myListingId);
  }

  async function acceptRequest(requestId: string) {
    const request = findRequest(requestId);
    const listing = findListing(request?.listingId);
    const offered = findListing(request?.offeredListingId);

    if (!request || !listing || !canAcceptRequest(request, listing, currentUserId, offered)) {
      return "This request can no longer be accepted.";
    }

    //the database reserves every garment in the request in one transaction
    return runAction(() => acceptRequestRow(requestId));
  }

  async function rejectRequest(requestId: string) {
    const request = findRequest(requestId);
    const listing = findListing(request?.listingId);

    if (!request || !listing || listing.ownerId !== currentUserId || request.status !== "pending") {
      return "This request can no longer be rejected.";
    }

    return runAction(() => rejectRequestRow(requestId));
  }

  async function withdrawRequest(requestId: string) {
    const request = findRequest(requestId);

    if (!request || request.requesterId !== currentUserId || request.status !== "pending") {
      return "This request can no longer be withdrawn.";
    }

    return runAction(() => withdrawRequestRow(requestId));
  }

  async function cancelRequest(requestId: string, reason: string) {
    const request = findRequest(requestId);

    if (!request || request.status !== "accepted") {
      return "Only an accepted request can be cancelled.";
    }

    return runAction(() => cancelRequestRow(requestId, reason));
  }

  async function proposeMeetup(requestId: string, meetingPointId: string, meetAt: Date, note: string) {
    if (!meetingPointId) return "Choose a meeting point.";

    const problem = validateMeetupTime(meetAt, new Date());
    if (problem) return problem;

    return runAction(() => proposeMeetupRow(requestId, meetingPointId, meetAt, note));
  }

  async function confirmMeetup(meetupId: string) {
    return runAction(() => confirmMeetupRow(meetupId));
  }

  async function cancelMeetup(meetupId: string) {
    return runAction(() => cancelMeetupRow(meetupId));
  }

  async function createHandoverCode(requestId: string) {
    try {
      const code = await createHandoverCodeRow(requestId);
      return { code };
    } catch (error) {
      playError();
      return { error: getErrorMessage(error) };
    }
  }

  //if the connection drops after the scan, the server may already have completed the handover.
  //reloading shows the real outcome, and scanning the same code again is safe.
  async function completeHandover(requestId: string, code: string) {
    try {
      const result = await completeHandoverRow(code);
      await refresh(true);
      playSuccess();
      return { result };
    } catch (error) {
      if (isConnectionError(error)) {
        const fresh = await refresh(true);
        const request = fresh?.requests.find((item) => item.id === requestId);

        if (request?.status === "completed") {
          playSuccess();
          return { result: { requestId, outcome: "completed" as const } };
        }

        playError();
        return {
          error: "The connection dropped before we could confirm the handover. Check your internet and scan again. Scanning twice is safe.",
        };
      }

      playError();
      refresh(true);
      return { error: getErrorMessage(error) };
    }
  }

  async function addWish(wish: NewWish) {
    return runAction(() => insertWish(wish));
  }

  async function updateWish(wishId: string, wish: NewWish) {
    return runAction(() => updateWishRow(wishId, wish));
  }

  async function deleteWish(wishId: string) {
    return runAction(() => deleteWishRow(wishId));
  }

  return (
    <AppContext.Provider
      value={{
        state,
        refresh,
        updateProfile,
        addListing,
        updateListing,
        deleteListing,
        updateListingStatus,
        sendRequest,
        proposeSwap,
        acceptRequest,
        rejectRequest,
        withdrawRequest,
        cancelRequest,
        proposeMeetup,
        confirmMeetup,
        cancelMeetup,
        createHandoverCode,
        completeHandover,
        addWish,
        updateWish,
        deleteWish,
        pendingDraft,
        setPendingDraft,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const value = useContext(AppContext);

  if (!value) {
    throw new Error("useApp must be used inside AppProvider");
  }

  return value;
}
