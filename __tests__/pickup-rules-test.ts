import type { Meetup } from "../src/data/meetups";
import type { ClothingRequest } from "../src/data/requests";
import {
  getPickupStage,
  pickupHeadline,
  readHandoverCode,
  validateMeetupTime,
} from "../src/features/pickup/pickup-rules";

const request: ClothingRequest = {
  id: "swap",
  listingId: "hoodie",
  offeredListingId: "jacket",
  requesterId: "nour",
  type: "Exchange",
  status: "accepted",
};

function meetup(changes: Partial<Meetup>): Meetup {
  return {
    id: "m1",
    requestId: "swap",
    proposedBy: "nour",
    meetingPointId: "p1",
    meetAt: "2026-12-11T15:00:00Z",
    note: "",
    status: "proposed",
    createdAt: "2026-12-08T10:00:00Z",
    ...changes,
  };
}

describe("getPickupStage", () => {
  test("no plan yet: either person can propose", () => {
    expect(getPickupStage(request, [], "george").kind).toBe("plan");
  });

  test("the person who did not propose has to answer", () => {
    expect(getPickupStage(request, [meetup({})], "george").kind).toBe("answer");
    expect(getPickupStage(request, [meetup({})], "nour").kind).toBe("waiting");
  });

  test("replaced and cancelled plans are ignored", () => {
    const old = [meetup({ status: "replaced" }), meetup({ id: "m2", status: "cancelled" })];
    expect(getPickupStage(request, old, "george").kind).toBe("plan");
  });

  test("a confirmed plan is ready for the scan", () => {
    expect(getPickupStage(request, [meetup({ status: "confirmed" })], "nour").kind).toBe("ready");
  });

  test("a cancelled request shows its reason", () => {
    const stage = getPickupStage({ ...request, status: "cancelled", closedReason: "Plans changed" }, [], "george");
    expect(stage).toEqual({ kind: "ended", reason: "Plans changed" });
  });

  test("the headline names whose turn it is", () => {
    const answer = getPickupStage(request, [meetup({})], "george");
    expect(pickupHeadline(answer, "Nour")).toEqual({
      yourTurn: true,
      text: "Your turn: confirm Nour's plan or suggest another.",
    });
  });
});

describe("validateMeetupTime", () => {
  const now = new Date(2026, 11, 8, 10, 0);

  test("tomorrow at 17:00 is fine", () => {
    expect(validateMeetupTime(new Date(2026, 11, 9, 17, 0), now)).toBeNull();
  });

  test("too soon, too late at night and too far ahead are refused", () => {
    expect(validateMeetupTime(new Date(2026, 11, 8, 10, 5), now)).toMatch("15 minutes");
    expect(validateMeetupTime(new Date(2026, 11, 9, 22, 0), now)).toMatch("9:00 and 21:00");
    expect(validateMeetupTime(new Date(2026, 11, 30, 12, 0), now)).toMatch("14 days");
  });
});

describe("readHandoverCode", () => {
  test("reads the QR text and a typed code", () => {
    expect(readHandoverCode("wearagain:handover:K7M2QX")).toBe("K7M2QX");
    expect(readHandoverCode(" k7m2qx ")).toBe("K7M2QX");
  });

  test("rejects anything else, such as a website QR code", () => {
    expect(readHandoverCode("https://example.com")).toBeNull();
    expect(readHandoverCode("K7M2Q0")).toBeNull();
  });
});
