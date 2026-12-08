export type MeetupStatus = "proposed" | "confirmed" | "replaced" | "cancelled";

export type Meetup = {
  id: string;
  requestId: string;
  proposedBy: string;
  meetingPointId: string;
  meetAt: string;
  note: string;
  status: MeetupStatus;
  createdAt: string;
};
