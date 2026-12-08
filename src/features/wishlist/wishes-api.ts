import type { ListingType } from "@/data/listings";
import type { NewWish, SwapWant, Wish } from "@/data/wishes";
import { supabase } from "@/lib/supabase";

type WishRow = {
  id: string;
  owner_id: string;
  kind: ListingType;
  category: string | null;
  size: string | null;
  colour: string | null;
  area_id: string | null;
  keywords: string;
  max_price: number | null;
};

type SwapWantRow = Omit<WishRow, "kind" | "max_price">;

function toWish(row: WishRow): Wish {
  return {
    id: row.id,
    ownerId: row.owner_id,
    kind: row.kind,
    category: row.category ?? undefined,
    size: row.size ?? undefined,
    colour: row.colour ?? undefined,
    areaId: row.area_id ?? undefined,
    keywords: row.keywords,
    maxPrice: row.max_price ?? undefined,
  };
}

function toRow(wish: NewWish) {
  return {
    kind: wish.kind,
    category: wish.category ?? null,
    size: wish.size ?? null,
    colour: wish.colour ?? null,
    area_id: wish.areaId ?? null,
    keywords: wish.keywords,
    max_price: wish.kind === "Sale" ? (wish.maxPrice ?? null) : null,
  };
}

//row level security only returns the user's own wishes
export async function fetchWishes() {
  const { data, error } = await supabase
    .from("wishes")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data as WishRow[]).map(toWish);
}

//everyone's swap wishes, without budgets, for mutual matching
export async function fetchSwapWants(): Promise<SwapWant[]> {
  const { data, error } = await supabase.from("swap_wants").select("*");
  if (error) throw error;

  return (data as SwapWantRow[]).map((row) => ({
    id: row.id,
    ownerId: row.owner_id,
    category: row.category ?? undefined,
    size: row.size ?? undefined,
    colour: row.colour ?? undefined,
    areaId: row.area_id ?? undefined,
    keywords: row.keywords,
  }));
}

export async function insertWish(wish: NewWish) {
  const { error } = await supabase.from("wishes").insert(toRow(wish));
  if (error) throw error;
}

export async function updateWishRow(wishId: string, wish: NewWish) {
  const { error } = await supabase
    .from("wishes")
    .update({ ...toRow(wish), updated_at: new Date().toISOString() })
    .eq("id", wishId);
  if (error) throw error;
}

export async function deleteWishRow(wishId: string) {
  const { error } = await supabase.from("wishes").delete().eq("id", wishId);
  if (error) throw error;
}
