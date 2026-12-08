import type { Meetup } from "@/data/meetups";
import type { ClothingRequest } from "@/data/requests";

//where a request is in the pickup room, from the point of view of the person looking
export type PickupStage =
  | { kind: "plan" }
  | { kind: "answer"; meetup: Meetup }
  | { kind: "waiting"; meetup: Meetup }
  | { kind: "ready"; meetup: Meetup }
  | { kind: "completed" }
  | { kind: "ended"; reason: string };

export function findOpenMeetup(meetups: Meetup[], requestId: string) {
  return meetups.find(
    (meetup) =>
      meetup.requestId === requestId &&
      (meetup.status === "proposed" || meetup.status === "confirmed"),
  );
}

export function getPickupStage(
  request: ClothingRequest,
  meetups: Meetup[],
  userId: string,
): PickupStage {
  if (request.status === "completed") return { kind: "completed" };

  if (request.status !== "accepted") {
    return {
      kind: "ended",
      reason: request.closedReason ?? `This request was ${request.status}.`,
    };
  }

  const meetup = findOpenMeetup(meetups, request.id);
  if (!meetup) return { kind: "plan" };
  if (meetup.status === "confirmed") return { kind: "ready", meetup };

  //whoever did not make the proposal has to answer it
  return meetup.proposedBy === userId
    ? { kind: "waiting", meetup }
    : { kind: "answer", meetup };
}

//the banner at the top of the pickup room: whose move it is, in plain words
export function pickupHeadline(stage: PickupStage, otherName: string) {
  switch (stage.kind) {
    case "plan":
      return { yourTurn: true, text: "Suggest a public place and time to meet." };
    case "answer":
      return { yourTurn: true, text: `Your turn: confirm ${otherName}'s plan or suggest another.` };
    case "waiting":
      return { yourTurn: false, text: `Waiting for ${otherName} to confirm your plan.` };
    case "ready":
      return { yourTurn: true, text: "Meetup confirmed. At the meeting point, one phone shows the code and the other scans it." };
    case "completed":
      return { yourTurn: false, text: "Handover complete. Both accounts are updated." };
    case "ended":
      return { yourTurn: false, text: stage.reason };
  }
}

//the same limits the server checks, so most mistakes are caught before sending
export function validateMeetupTime(meetAt: Date, now: Date): string | null {
  const minutesAhead = (meetAt.getTime() - now.getTime()) / 60000;

  if (minutesAhead < 15) return "Choose a time at least 15 minutes from now.";
  if (minutesAhead > 14 * 24 * 60) return "Choose a time within the next 14 days.";

  const minutesOfDay = meetAt.getHours() * 60 + meetAt.getMinutes();
  if (minutesOfDay < 9 * 60 || minutesOfDay > 21 * 60) {
    return "Choose a time between 9:00 and 21:00, when the meeting point is busy.";
  }

  return null;
}

//the QR code carries this text; the scanner also accepts the six characters typed by hand
export const HANDOVER_PREFIX = "wearagain:handover:";

export function readHandoverCode(scanned: string): string | null {
  const text = scanned.trim();
  const code = text.toLowerCase().startsWith(HANDOVER_PREFIX)
    ? text.slice(HANDOVER_PREFIX.length)
    : text;

  const cleaned = code.replace(/\s+/g, "").toUpperCase();
  return /^[A-HJ-NP-Z2-9]{6}$/.test(cleaned) ? cleaned : null;
}
