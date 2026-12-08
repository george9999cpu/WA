import type { Listing, NewListing } from "../src/data/listings";
import type { ClothingRequest } from "../src/data/requests";
import {
  canChangeStatus,
  canEditListing,
  parsePrice,
  validateListingForm,
  type ListingFormValues,
} from "../src/features/listings/listing-rules";

const validSale: ListingFormValues = {
  title: "Linen shirt",
  description: "Lightly worn and freshly washed.",
  size: "M",
  category: "Tops",
  condition: "Good",
  type: "Sale",
  price: "250",
  hasPhoto: true,
};

const listing: Listing = {
  id: "listing-1",
  ownerId: "mariam",
  title: "Linen shirt",
  description: "Lightly worn.",
  size: "M",
  category: "Tops",
  condition: "Good",
  type: "Sale",
  price: 250,
  photoUrl: "https://example.com/shirt.jpg",
  status: "available",
  createdAt: "2026-12-01T10:00:00Z",
};

const editInput: NewListing = {
  title: "Linen shirt",
  description: "Lightly worn.",
  size: "M",
  category: "Tops",
  condition: "Good",
  type: "Sale",
  price: 200,
  photo: { uri: "https://example.com/shirt.jpg" },
};

const request: ClothingRequest = {
  id: "request-1",
  listingId: "listing-1",
  requesterId: "omar",
  type: "Sale",
  status: "pending",
};

describe("validateListingForm", () => {
  test("a complete sale listing is valid", () => {
    expect(validateListingForm(validSale)).toBeNull();
  });

  test("a listing without a photo is rejected first", () => {
    const result = validateListingForm({ ...validSale, hasPhoto: false, title: "" });
    expect(result).toEqual({ field: "photo", message: "Add a photo of the item." });
  });

  test("a title of only spaces is rejected", () => {
    const result = validateListingForm({ ...validSale, title: "   " });
    expect(result?.field).toBe("title");
  });

  test("a missing size, category or condition is rejected", () => {
    const result = validateListingForm({ ...validSale, condition: "" });
    expect(result?.field).toBe("choices");
  });

  test.each(["", "abc", "0", "-20"])("a sale with the price '%s' is rejected", (price) => {
    const result = validateListingForm({ ...validSale, price });
    expect(result).toEqual({
      field: "price",
      message: "Sale listings need a price above 0 EGP.",
    });
  });

  test("a donation does not need a price", () => {
    expect(validateListingForm({ ...validSale, type: "Donation", price: "" })).toBeNull();
  });
});

describe("parsePrice", () => {
  test("reads a decimal price", () => {
    expect(parsePrice(" 99.5 ")).toBe(99.5);
  });

  test("gives null for text that is not a positive number", () => {
    expect(parsePrice("free")).toBeNull();
    expect(parsePrice("0")).toBeNull();
  });
});

describe("canChangeStatus", () => {
  test("an available listing can only be reserved", () => {
    expect(canChangeStatus("available", "reserved")).toBe(true);
    expect(canChangeStatus("available", "completed")).toBe(false);
  });

  test("a reserved listing can be released or completed", () => {
    expect(canChangeStatus("reserved", "available")).toBe(true);
    expect(canChangeStatus("reserved", "completed")).toBe(true);
  });

  test("a completed listing never changes again", () => {
    expect(canChangeStatus("completed", "available")).toBe(false);
    expect(canChangeStatus("completed", "reserved")).toBe(false);
  });
});

describe("canEditListing", () => {
  test("the owner can edit their available listing", () => {
    expect(canEditListing(listing, "mariam", [], editInput)).toBe(true);
  });

  test("another user cannot edit the listing", () => {
    expect(canEditListing(listing, "omar", [], editInput)).toBe(false);
  });

  test("a completed listing cannot be edited", () => {
    expect(
      canEditListing({ ...listing, status: "completed" }, "mariam", [], editInput),
    ).toBe(false);
  });

  test("the type is locked once the listing has requests", () => {
    const asDonation: NewListing = { ...editInput, type: "Donation" };

    expect(canEditListing(listing, "mariam", [request], asDonation)).toBe(false);
    expect(canEditListing(listing, "mariam", [request], editInput)).toBe(true);
  });
});
