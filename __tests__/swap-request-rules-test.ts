import type { ClothingRequest } from "../src/data/requests";
import {
  canAcceptRequest,
  checkCanSendRequest,
  describeRequestStatus,
  isOnHold,
  offerChangedSinceSent,
} from "../src/features/requests/request-rules";
import { makeListing } from "../test-fixtures/cairo";

const hoodie = makeListing({ id: "hoodie", ownerId: "george", title: "Grey hoodie" });
const jacket = makeListing({ id: "jacket", ownerId: "nour", title: "Blue denim jacket", category: "Outerwear" });

const swap: ClothingRequest = {
  id: "swap",
  listingId: "hoodie",
  offeredListingId: "jacket",
  requesterId: "nour",
  type: "Exchange",
  offerDescription: "Swap for my Blue denim jacket",
  status: "pending",
  createdAt: "2026-12-08T10:00:00Z",
};

describe("swap requests", () => {
  test("you can offer your own available swap listing", () => {
    expect(checkCanSendRequest(hoodie, "nour", [], "", jacket)).toBeNull();
  });

  test("you cannot offer someone else's listing", () => {
    expect(checkCanSendRequest(hoodie, "karim", [], "", jacket)).toBe("You can only offer your own listings.");
  });

  test("a reserved offer cannot be sent", () => {
    expect(checkCanSendRequest(hoodie, "nour", [], "", { ...jacket, status: "reserved" })).toBe(
      "Your Blue denim jacket is not available for a swap.",
    );
  });

  test("accepting needs both garments available", () => {
    expect(canAcceptRequest(swap, hoodie, "george", jacket)).toBe(true);
    expect(canAcceptRequest(swap, hoodie, "george", { ...jacket, status: "reserved" })).toBe(false);
  });

  test("a pending request is on hold while either garment is reserved", () => {
    expect(isOnHold(swap, [hoodie, jacket])).toBe(false);
    expect(isOnHold(swap, [hoodie, { ...jacket, status: "reserved" }])).toBe(true);
  });

  test("an offer edited after it was sent is flagged", () => {
    expect(offerChangedSinceSent(swap, { ...jacket, detailsUpdatedAt: "2026-12-08T09:00:00Z" })).toBe(false);
    expect(offerChangedSinceSent(swap, { ...jacket, detailsUpdatedAt: "2026-12-08T11:00:00Z" })).toBe(true);
  });

  test("the status tells each person whose turn it is", () => {
    expect(describeRequestStatus(swap, true, false).label).toBe("Your turn: accept or reject");
    expect(describeRequestStatus(swap, false, false).label).toBe("Waiting for the owner");
    expect(describeRequestStatus(swap, true, true).label).toBe("On hold, item reserved");
  });
});
