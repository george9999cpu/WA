import type { Listing } from "@/data/listings";

//the same filters drive Search & filters and the Cairo map
export type ListingFilters = {
  query: string;
  size: string;
  category: string;
  type: string;
  minPrice: string;
  maxPrice: string;
};

export const emptyFilters: ListingFilters = {
  query: "",
  size: "All",
  category: "All",
  type: "All",
  minPrice: "",
  maxPrice: "",
};

type PriceRange = { min: number; max: number; active: boolean; valid: boolean };

//an empty box means no limit on that side
export function readPriceRange(minText: string, maxText: string): PriceRange {
  const hasMin = minText.trim() !== "";
  const hasMax = maxText.trim() !== "";
  const min = hasMin ? Number(minText) : 0;
  const max = hasMax ? Number(maxText) : Infinity;

  const valid =
    Number.isFinite(min) &&
    min >= 0 &&
    (!hasMax || Number.isFinite(max)) &&
    max >= 0 &&
    min <= max;

  return { min, max, active: hasMin || hasMax, valid };
}

export function hasActiveFilters(filters: ListingFilters) {
  return (
    filters.query.trim() !== "" ||
    filters.size !== "All" ||
    filters.category !== "All" ||
    filters.type !== "All" ||
    filters.minPrice.trim() !== "" ||
    filters.maxPrice.trim() !== ""
  );
}

//a price range only makes sense for sales, so it hides swaps and donations
export function filterListings(listings: Listing[], filters: ListingFilters) {
  const range = readPriceRange(filters.minPrice, filters.maxPrice);
  if (!range.valid) return [];

  const query = filters.query.trim().toLowerCase();

  return listings.filter((listing) => {
    const text = `${listing.title} ${listing.description} ${listing.colour ?? ""}`.toLowerCase();

    return (
      text.includes(query) &&
      (filters.size === "All" || listing.size === filters.size) &&
      (filters.category === "All" || listing.category === filters.category) &&
      (filters.type === "All" || listing.type === filters.type) &&
      (!range.active ||
        (listing.type === "Sale" &&
          listing.price !== undefined &&
          listing.price >= range.min &&
          listing.price <= range.max))
    );
  });
}
