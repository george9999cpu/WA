import type { Listing, ListingStatus, NewListing } from "@/data/listings";
import { supabase } from "@/lib/supabase";

type ListingRow = {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  size: string;
  category: string;
  condition: string;
  type: Listing["type"];
  price: number | null;
  photo_url: string;
  status: ListingStatus;
  created_at: string;
  area_id: string | null;
  colour: string | null;
  details_updated_at: string;
};

//the database uses snake_case columns, the app uses camelCase
function toListing(row: ListingRow): Listing {
  return {
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    description: row.description,
    size: row.size,
    category: row.category,
    condition: row.condition,
    type: row.type,
    price: row.price ?? undefined,
    photoUrl: row.photo_url,
    status: row.status,
    createdAt: row.created_at,
    areaId: row.area_id ?? undefined,
    colour: row.colour ?? undefined,
    detailsUpdatedAt: row.details_updated_at,
  };
}

function toRow(input: NewListing, photoUrl: string) {
  return {
    title: input.title.trim(),
    description: input.description.trim(),
    size: input.size,
    category: input.category,
    condition: input.condition,
    type: input.type,
    price: input.type === "Sale" ? input.price : null,
    photo_url: photoUrl,
    area_id: input.areaId ?? null,
    colour: input.colour ?? null,
  };
}

export async function fetchListings() {
  const { data, error } = await supabase
    .from("listings")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data as ListingRow[]).map(toListing);
}

//owner_id is filled in by the database from the signed in user
export async function insertListing(input: NewListing, photoUrl: string) {
  const { error } = await supabase.from("listings").insert(toRow(input, photoUrl));
  if (error) throw error;
}

export async function updateListingRow(
  listingId: string,
  input: NewListing,
  photoUrl: string,
) {
  const { error } = await supabase
    .from("listings")
    .update(toRow(input, photoUrl))
    .eq("id", listingId);

  if (error) throw error;
}

export async function deleteListingRow(listingId: string) {
  const { error } = await supabase.from("listings").delete().eq("id", listingId);
  if (error) throw error;
}

//the database checks the change and refuses it while an accepted request holds the garment
export async function setListingStatus(listingId: string, status: ListingStatus) {
  const { error } = await supabase.rpc("set_listing_status", {
    p_listing_id: listingId,
    p_status: status,
  });

  if (error) throw error;
}
