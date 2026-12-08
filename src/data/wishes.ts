import type { ListingType } from "./listings";

//kind uses the listing types: Sale = I want to buy, Exchange = I want to swap, Donation = I want it free
export type Wish = {
  id: string;
  ownerId: string;
  kind: ListingType;
  category?: string;
  size?: string;
  colour?: string;
  areaId?: string;
  keywords: string;
  //only purchase wishes have a budget
  maxPrice?: number;
};

export type NewWish = Omit<Wish, "id" | "ownerId">;

//what other people want in a swap, without any budgets
export type SwapWant = Omit<Wish, "kind" | "maxPrice">;

export const wishKindLabels: Record<ListingType, string> = {
  Sale: "Buy",
  Exchange: "Swap",
  Donation: "Free",
};
