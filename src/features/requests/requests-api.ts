import type { ListingType } from "@/data/listings";
import type { ClothingRequest, RequestStatus } from "@/data/requests";
import { supabase } from "@/lib/supabase";

type RequestRow = {
  id: string;
  listing_id: string;
  requester_id: string;
  type: ListingType;
  offer_description: string | null;
  offered_listing_id: string | null;
  status: RequestStatus;
  closed_reason: string | null;
  created_at: string;
  updated_at: string;
};

function toRequest(row: RequestRow): ClothingRequest {
  return {
    id: row.id,
    listingId: row.listing_id,
    requesterId: row.requester_id,
    type: row.type,
    offerDescription: row.offer_description ?? undefined,
    offeredListingId: row.offered_listing_id ?? undefined,
    status: row.status,
    closedReason: row.closed_reason ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

//row level security only returns requests the user sent or received
export async function fetchRequests() {
  const { data, error } = await supabase
    .from("requests")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data as RequestRow[]).map(toRequest);
}

export async function insertRequest(
  listingId: string,
  type: ListingType,
  offerDescription: string,
  offeredListingId?: string,
) {
  const { error } = await supabase.from("requests").insert({
    listing_id: listingId,
    type,
    offer_description: type === "Exchange" ? offerDescription.trim() : null,
    offered_listing_id: offeredListingId ?? null,
  });

  if (error) throw error;
}

//every decision is a database function that locks the rows, checks who is asking and changes them together
async function callRequestFunction(name: string, args: Record<string, unknown>) {
  const { error } = await supabase.rpc(name, args);
  if (error) throw error;
}

export function acceptRequestRow(requestId: string) {
  return callRequestFunction("accept_request", { p_request_id: requestId });
}

export function rejectRequestRow(requestId: string) {
  return callRequestFunction("reject_request", { p_request_id: requestId });
}

export function withdrawRequestRow(requestId: string) {
  return callRequestFunction("withdraw_request", { p_request_id: requestId });
}

export function cancelRequestRow(requestId: string, reason: string) {
  return callRequestFunction("cancel_request", { p_request_id: requestId, p_reason: reason });
}
