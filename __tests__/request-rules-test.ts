import type { Listing } from "../src/data/listings";
import type { ClothingRequest } from "../src/data/requests";
import {
  canAcceptRequest,
  checkCanSendRequest,
  findOpenRequest,
} from "../src/features/requests/request-rules";

const jacket: Listing = {
  id: "jacket",
  ownerId: "omar",
  title: "Denim jacket",
  description: "Looking to exchange for an overshirt.",
  size: "L",
  category: "Outerwear",
  condition: "Good",
  type: "Exchange",
  photoUrl: "https://example.com/jacket.jpg",
  status: "available",
  createdAt: "2026-12-01T10:00:00Z",
};

function makeRequest(changes: Partial<ClothingRequest>): ClothingRequest {
  return {
    id: "request-1",
    listingId: "jacket",
    requesterId: "nour",
    type: "Exchange",
    offerDescription: "Green overshirt, size L",
    status: "pending",
    ...changes,
  };
}

describe("checkCanSendRequest", () => {
  test("another user can send an exchange request with an offer", () => {
    expect(checkCanSendRequest(jacket, "nour", [], "Green overshirt, size L")).toBeNull();
  });

  test("the owner cannot request their own listing", () => {
    expect(checkCanSendRequest(jacket, "omar", [], "anything")).toBe(
      "You cannot request your own listing.",
    );
  });

  test("an exchange request needs a description of the offer", () => {
    expect(checkCanSendRequest(jacket, "nour", [], "  ")).toBe(
      "Describe the clothes you are offering.",
    );
  });

  test("a reserved listing cannot be requested", () => {
    expect(
      checkCanSendRequest({ ...jacket, status: "reserved" }, "nour", [], "offer"),
    ).toBe("This listing is currently reserved.");
  });

  test("a second open request from the same user is blocked", () => {
    const requests = [makeRequest({ status: "pending" })];

    expect(checkCanSendRequest(jacket, "nour", requests, "offer")).toBe(
      "You already sent a request for this listing.",
    );
  });

  test("a user may ask again after a rejection", () => {
    const requests = [makeRequest({ status: "rejected" })];

    expect(checkCanSendRequest(jacket, "nour", requests, "offer")).toBeNull();
  });
});

describe("findOpenRequest", () => {
  test("ignores requests from other users and rejected ones", () => {
    const requests = [
      makeRequest({ id: "a", requesterId: "mariam" }),
      makeRequest({ id: "b", status: "rejected" }),
      makeRequest({ id: "c", status: "accepted" }),
    ];

    expect(findOpenRequest(requests, "jacket", "nour")?.id).toBe("c");
  });
});

describe("canAcceptRequest", () => {
  test("the owner can accept a pending request for an available listing", () => {
    expect(canAcceptRequest(makeRequest({}), jacket, "omar")).toBe(true);
  });

  test("the requester cannot accept their own request", () => {
    expect(canAcceptRequest(makeRequest({}), jacket, "nour")).toBe(false);
  });

  test("a request cannot be accepted once the listing is reserved", () => {
    expect(
      canAcceptRequest(makeRequest({}), { ...jacket, status: "reserved" }, "omar"),
    ).toBe(false);
  });
});
