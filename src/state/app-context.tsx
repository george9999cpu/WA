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
import type { SwapWant, Wish } from "@/data/wishes";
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
  fetchAreas,
  fetchMeetingPoints,
  fetchMeetups,
} from "@/features/pickup/pickup-api";
import { fetchProfiles } from "@/features/profile/profile-api";
import {
  fetchRequests,
} from "@/features/requests/requests-api";
import type { ListingDraft } from "@/features/scan/draft-rules";
import {
  fetchSwapWants,
  fetchWishes,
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

//every action returns an error message, or null when it worked
type ActionResult = Promise<string | null>;

type AppContextValue = {
  state: AppState;
  refresh: (quiet?: boolean) => Promise<AppData | null>;
  addListing: (input: NewListing) => ActionResult;
  updateListing: (listingId: string, input: NewListing) => ActionResult;
  deleteListing: (listingId: string) => ActionResult;
  updateListingStatus: (listingId: string, status: ListingStatus) => ActionResult;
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

  return (
    <AppContext.Provider
      value={{
        state,
        refresh,
        addListing,
        updateListing,
        deleteListing,
        updateListingStatus,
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
