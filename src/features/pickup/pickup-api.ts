import type { Area, MeetingPoint } from "@/data/areas";
import type { Meetup, MeetupStatus } from "@/data/meetups";
import { supabase } from "@/lib/supabase";

type MeetupRow = {
  id: string;
  request_id: string;
  proposed_by: string;
  meeting_point_id: string;
  meet_at: string;
  note: string;
  status: MeetupStatus;
  created_at: string;
};

type AreaRow = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  aliases: string[];
  neighbours: string[];
};

type MeetingPointRow = { id: string; area_id: string; name: string };

export type HandoverCode = { code: string; expiresAt: string };
export type HandoverResult = { requestId: string; outcome: "completed" | "already_completed" };

export async function fetchAreas(): Promise<Area[]> {
  const { data, error } = await supabase.from("areas").select("*").order("name");
  if (error) throw error;
  return data as AreaRow[];
}

export async function fetchMeetingPoints(): Promise<MeetingPoint[]> {
  const { data, error } = await supabase.from("meeting_points").select("*").order("name");
  if (error) throw error;
  return (data as MeetingPointRow[]).map((row) => ({ id: row.id, areaId: row.area_id, name: row.name }));
}

//row level security only returns meetups for the user's own requests
export async function fetchMeetups(): Promise<Meetup[]> {
  const { data, error } = await supabase
    .from("meetups")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;

  return (data as MeetupRow[]).map((row) => ({
    id: row.id,
    requestId: row.request_id,
    proposedBy: row.proposed_by,
    meetingPointId: row.meeting_point_id,
    meetAt: row.meet_at,
    note: row.note,
    status: row.status,
    createdAt: row.created_at,
  }));
}

export async function proposeMeetupRow(
  requestId: string,
  meetingPointId: string,
  meetAt: Date,
  note: string,
) {
  const { error } = await supabase.rpc("propose_meetup", {
    p_request_id: requestId,
    p_meeting_point_id: meetingPointId,
    p_meet_at: meetAt.toISOString(),
    p_note: note,
  });
  if (error) throw error;
}

export async function confirmMeetupRow(meetupId: string) {
  const { error } = await supabase.rpc("confirm_meetup", { p_meetup_id: meetupId });
  if (error) throw error;
}

export async function cancelMeetupRow(meetupId: string) {
  const { error } = await supabase.rpc("cancel_meetup", { p_meetup_id: meetupId });
  if (error) throw error;
}

export async function createHandoverCodeRow(requestId: string): Promise<HandoverCode> {
  const { data, error } = await supabase.rpc("create_handover_code", { p_request_id: requestId });
  if (error) throw error;
  return data as HandoverCode;
}

export async function completeHandoverRow(code: string): Promise<HandoverResult> {
  const { data, error } = await supabase.rpc("complete_handover", { p_code: code });
  if (error) throw error;
  return data as HandoverResult;
}
