import {
  emptyFilters,
  filterListings,
  hasActiveFilters,
  readPriceRange,
} from "../src/features/listings/listing-filters";
import { makeListing } from "../test-fixtures/cairo";

const jacket = makeListing({ id: "jacket", title: "Blue denim jacket", category: "Outerwear", size: "M", type: "Exchange" });
const coat = makeListing({ id: "coat", title: "Wool coat", category: "Outerwear", size: "L", type: "Sale", price: 650 });
const shirt = makeListing({ id: "shirt", title: "Linen shirt", category: "Tops", size: "M", type: "Sale", price: 250 });
const scarf = makeListing({ id: "scarf", title: "Scarf", category: "Other", size: "M", type: "Donation" });
const all = [jacket, coat, shirt, scarf];

describe("filterListings", () => {
  test("no filters keeps everything", () => {
    expect(filterListings(all, emptyFilters)).toHaveLength(4);
  });

  test("exchange-only jackets in size M", () => {
    const result = filterListings(all, { ...emptyFilters, type: "Exchange", category: "Outerwear", size: "M" });
    expect(result.map((listing) => listing.id)).toEqual(["jacket"]);
  });

  test("a price range shows sales only, so a swap is never read as EGP 0", () => {
    const result = filterListings(all, { ...emptyFilters, minPrice: "0", maxPrice: "700" });
    expect(result.map((listing) => listing.id)).toEqual(["coat", "shirt"]);
  });

  test("an invalid range shows nothing", () => {
    expect(filterListings(all, { ...emptyFilters, minPrice: "800", maxPrice: "100" })).toEqual([]);
  });

  test("the keyword search ignores case", () => {
    expect(filterListings(all, { ...emptyFilters, query: "DENIM" })[0].id).toBe("jacket");
  });
});

describe("readPriceRange and hasActiveFilters", () => {
  test("an empty maximum means no upper limit", () => {
    expect(readPriceRange("100", "")).toEqual({ min: 100, max: Infinity, active: true, valid: true });
  });

  test("text is not a valid price", () => {
    expect(readPriceRange("abc", "").valid).toBe(false);
  });

  test("detects when filters are set", () => {
    expect(hasActiveFilters(emptyFilters)).toBe(false);
    expect(hasActiveFilters({ ...emptyFilters, size: "M" })).toBe(true);
  });
});
