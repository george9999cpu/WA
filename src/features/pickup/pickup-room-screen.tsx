import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choice-group";
import { GarmentPair } from "@/components/ui/garment-pair";
import { Notice } from "@/components/ui/notice";
import type { Meetup } from "@/data/meetups";
import { formatMeetTime } from "@/lib/format";
import { useApp } from "@/state/app-context";
import { placeListing } from "../map/area-rules";
import { HandoverCodeView } from "./handover-code";
import { HandoverScanner } from "./handover-scanner";
import { MeetupForm } from "./meetup-form";
import { getPickupStage, pickupHeadline } from "./pickup-rules";

const SHOW_CODE = "Show my code";
const SCAN_CODE = "Scan their code";

export default function PickupRoomScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, confirmMeetup, cancelMeetup } = useApp();
  const [changingPlan, setChangingPlan] = useState(false);
  const [mode, setMode] = useState(SCAN_CODE);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const request = state.requests.find((item) => item.id === id);
  const listing = state.listings.find((item) => item.id === request?.listingId);
  const offered = state.listings.find((item) => item.id === request?.offeredListingId);

  if (!request || !listing) {
    return (
      <View className="flex-1 bg-green-50 p-5">
        <Notice title={state.loading ? "Loading…" : "Pickup room not found"} />
      </View>
    );
  }

  const isOwner = listing.ownerId === state.currentUserId;
  const otherId = isOwner ? request.requesterId : listing.ownerId;
  const otherName = state.users.find((user) => user.id === otherId)?.name.split(" ")[0] ?? "the other person";

  const stage = getPickupStage(request, state.meetups, state.currentUserId);
  const headline = pickupHeadline(stage, otherName);
  const requestId = request.id;

  //meeting points near either garment are listed first
  const nearAreaIds = [listing, offered]
    .filter((item) => item !== undefined)
    .map((item) => placeListing(item, state.users.find((user) => user.id === item.ownerId), state.areas)?.area.id)
    .filter((areaId): areaId is string => Boolean(areaId));

  async function run(action: () => Promise<string | null>) {
    setBusy(true);
    setError("");
    const message = await action();
    setBusy(false);
    if (message) setError(message);
  }

  function MeetupCard({ meetup }: { meetup: Meetup }) {
    const point = state.meetingPoints.find((item) => item.id === meetup.meetingPointId);
    const area = state.areas.find((item) => item.id === point?.areaId);
    const proposer = meetup.proposedBy === state.currentUserId ? "You" : otherName;

    return (
      <View className="gap-1 rounded-2xl bg-white p-4">
        <Text className="text-xs font-bold uppercase tracking-wide text-gray-600">
          {meetup.status === "confirmed" ? "Confirmed plan" : `Proposed by ${proposer}`}
        </Text>
        <Text className="text-xl font-bold text-green-950">{point?.name}</Text>
        <Text className="text-gray-700">{area?.name}</Text>
        <Text className="text-lg font-semibold text-indigo-900">{formatMeetTime(meetup.meetAt)}</Text>
        {meetup.note ? <Text>"{meetup.note}"</Text> : null}
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-green-50"
      contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
    >
      <View className="rounded-2xl bg-white p-4">
        {offered ? (
          <GarmentPair give={isOwner ? listing : offered} get={isOwner ? offered : listing} />
        ) : (
          <GarmentPair give={isOwner ? listing : undefined} get={isOwner ? undefined : listing} />
        )}
      </View>

      <View
        accessibilityRole="header"
        className={`rounded-2xl p-4 ${headline.yourTurn ? "bg-indigo-700" : "bg-gray-200"}`}
      >
        <Text className={`text-base font-bold ${headline.yourTurn ? "text-white" : "text-gray-900"}`}>
          {headline.text}
        </Text>
      </View>

      {stage.kind === "plan" ? (
        <MeetupForm requestId={requestId} nearAreaIds={nearAreaIds} submitLabel="Send this plan" />
      ) : null}

      {stage.kind === "answer" || stage.kind === "waiting" || stage.kind === "ready" ? (
        <MeetupCard meetup={stage.meetup} />
      ) : null}

      {stage.kind === "answer" && !changingPlan ? (
        <View className="gap-2">
          <Button
            label={busy ? "Confirming…" : "Confirm this plan"}
            disabled={busy}
            onPress={() => run(() => confirmMeetup(stage.meetup.id))}
          />
          <Button label="Suggest another place or time" variant="secondary" onPress={() => setChangingPlan(true)} />
        </View>
      ) : null}

      {stage.kind === "waiting" && !changingPlan ? (
        <Button label="Change my plan" variant="secondary" onPress={() => setChangingPlan(true)} />
      ) : null}

      {changingPlan && (stage.kind === "answer" || stage.kind === "waiting") ? (
        <MeetupForm
          requestId={requestId}
          nearAreaIds={nearAreaIds}
          submitLabel={stage.kind === "answer" ? "Send my counter plan" : "Send the new plan"}
          onDone={() => setChangingPlan(false)}
        />
      ) : null}

      {stage.kind === "ready" ? (
        <View className="gap-3">
          <ChoiceGroup label="At the meeting point" options={[SCAN_CODE, SHOW_CODE]} value={mode} onChange={setMode} />
          {mode === SHOW_CODE ? <HandoverCodeView requestId={requestId} /> : <HandoverScanner requestId={requestId} />}
          <Button
            label="Can't make it? Cancel this plan"
            variant="secondary"
            disabled={busy}
            onPress={() => run(() => cancelMeetup(stage.meetup.id))}
          />
        </View>
      ) : null}

      {stage.kind === "completed" ? (
        <Notice
          title={offered ? "Swap complete" : "Handover complete"}
          message="Both accounts show it as completed. Enjoy your new clothes."
          actionLabel="See completed listings"
          onAction={() => router.push("/completed-listings")}
        />
      ) : null}

      {stage.kind === "ended" ? <Notice title="This pickup has ended" message={stage.reason} /> : null}

      {error ? (
        <Text accessibilityRole="alert" className="text-red-700">
          {error}
        </Text>
      ) : null}

      {stage.kind !== "completed" && stage.kind !== "ended" ? (
        <Text className="text-center text-sm text-gray-600">
          Only you and {otherName} can see this plan. To call off the whole {offered ? "swap" : "request"}, use Cancel on the request page.
        </Text>
      ) : null}
    </ScrollView>
  );
}
