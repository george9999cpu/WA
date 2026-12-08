import type { Listing } from "@/data/listings";
import type { ClothingRequest, RequestStatus } from "@/data/requests";

//pending and accepted requests are still open; the others have ended
export function isOpen(status: RequestStatus) {
  return status === "pending" || status === "accepted";
}

//the request this user already has open for a listing, if any
export function findOpenRequest(
  requests: ClothingRequest[],
  listingId: string,
  userId: string,
) {
  return requests.find(
    (request) =>
      request.listingId === listingId &&
      request.requesterId === userId &&
      isOpen(request.status),
  );
}

//returns why a request cannot be sent, or null when it can.
//a swap names one of the requester's own available exchange listings.
export function checkCanSendRequest(
  listing: Listing,
  userId: string,
  requests: ClothingRequest[],
  offerDescription: string,
  offeredListing?: Listing,
): string | null {
  if (listing.ownerId === userId) {
    return "You cannot request your own listing.";
  }

  if (listing.status !== "available") {
    return `This listing is currently ${listing.status}.`;
  }

  if (findOpenRequest(requests, listing.id, userId)) {
    return "You already sent a request for this listing.";
  }

  if (offeredListing) {
    if (listing.type !== "Exchange") {
      return "Only swap listings can be swapped.";
    }
    if (offeredListing.ownerId !== userId) {
      return "You can only offer your own listings.";
    }
    if (offeredListing.type !== "Exchange" || offeredListing.status !== "available") {
      return `Your ${offeredListing.title} is not available for a swap.`;
    }
    return null;
  }

  if (listing.type === "Exchange" && !offerDescription.trim()) {
    return "Describe the clothes you are offering.";
  }

  return null;
}

//the garments a request moves: one, or two for a swap
export function garmentIds(request: ClothingRequest) {
  return request.offeredListingId
    ? [request.listingId, request.offeredListingId]
    : [request.listingId];
}

//only the owner decides, only while the request is pending and every garment in it is still free
export function canAcceptRequest(
  request: ClothingRequest,
  listing: Listing,
  userId: string,
  offeredListing?: Listing,
) {
  if (listing.ownerId !== userId || request.status !== "pending" || listing.status !== "available") {
    return false;
  }

  if (!request.offeredListingId) return true;

  return offeredListing?.status === "available";
}

//a pending request waits while its garment is reserved for someone else
export function isOnHold(request: ClothingRequest, listings: Listing[]) {
  if (request.status !== "pending") return false;

  return garmentIds(request).some(
    (id) => listings.find((listing) => listing.id === id)?.status === "reserved",
  );
}

//the offered garment was edited after the offer, so the owner should not accept it blindly
export function offerChangedSinceSent(request: ClothingRequest, offeredListing?: Listing) {
  if (!offeredListing?.detailsUpdatedAt || !request.createdAt) return false;
  return new Date(offeredListing.detailsUpdatedAt) > new Date(request.createdAt);
}

type StatusText = { label: string; tone: "neutral" | "waiting" | "action" | "success" | "danger" };

//one short status for a request card, from the point of view of the person looking at it
export function describeRequestStatus(
  request: ClothingRequest,
  viewerIsOwner: boolean,
  onHold: boolean,
): StatusText {
  switch (request.status) {
    case "pending":
      if (onHold) return { label: "On hold, item reserved", tone: "neutral" };
      return viewerIsOwner
        ? { label: "Your turn: accept or reject", tone: "action" }
        : { label: "Waiting for the owner", tone: "waiting" };
    case "accepted":
      return { label: "Accepted: plan the pickup", tone: "action" };
    case "completed":
      return { label: "Handed over", tone: "success" };
    case "rejected":
      return { label: "Rejected", tone: "danger" };
    case "withdrawn":
      return { label: "Withdrawn", tone: "neutral" };
    case "cancelled":
      return { label: "Cancelled", tone: "danger" };
    case "closed":
      return { label: "Closed, item has gone", tone: "neutral" };
  }
}
