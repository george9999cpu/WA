import type { ListingType } from "./listings";

//pending -> accepted -> completed is the happy path, the others end a request early
export type RequestStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "withdrawn"
  | "cancelled"
  | "completed"
  | "closed";

export type ClothingRequest = {
  id: string;
  listingId: string;
  requesterId: string;
  type: ListingType;
  offerDescription?: string;
  //the requester's own listing in a two-garment swap
  offeredListingId?: string;
  status: RequestStatus;
  closedReason?: string;
  createdAt?: string;
  updatedAt?: string;
};
