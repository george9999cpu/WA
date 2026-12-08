import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";

import { BottomAction } from "@/components/ui/bottom-action";
import { Button } from "@/components/ui/button";
import { GarmentPair } from "@/components/ui/garment-pair";
import { Notice } from "@/components/ui/notice";
import { StatusPill } from "@/components/ui/status-pill";
import { useApp } from "@/state/app-context";
import { useSwapMatches } from "../matching/use-swap-matches";
import { getPickupStage, pickupHeadline } from "../pickup/pickup-rules";
import { requestTypeLabel } from "./request-card";
import {
  canAcceptRequest,
  describeRequestStatus,
  isOnHold,
  offerChangedSinceSent,
} from "./request-rules";

export default function RequestDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, acceptRequest, rejectRequest, withdrawRequest, cancelRequest } = useApp();
  const { matches } = useSwapMatches();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");

  const request = state.requests.find((item) => item.id === id);
  const listing = state.listings.find((item) => item.id === request?.listingId);
  const offered = state.listings.find((item) => item.id === request?.offeredListingId);

  const isRequester = request?.requesterId === state.currentUserId;
  const isOwner = listing?.ownerId === state.currentUserId;

  if (!request || !listing || (!isRequester && !isOwner)) {
    return (
      <View className="flex-1 bg-green-50 p-5">
        <Notice
          title={state.loading ? "Loading…" : "Request not found"}
          message={state.loading ? undefined : "It may have been removed with its listing."}
        />
      </View>
    );
  }

  const otherId = isOwner ? request.requesterId : listing.ownerId;
  const other = state.users.find((user) => user.id === otherId);
  const otherName = other?.name.split(" ")[0] ?? "the other person";

  const onHold = isOnHold(request, state.listings);
  const status = describeRequestStatus(request, isOwner, onHold);
  const canAccept = canAcceptRequest(request, listing, state.currentUserId, offered);
  const offerChanged = offerChangedSinceSent(request, offered);
  const reasonForMatch = matches.find((match) => match.openRequest?.id === request.id)?.sentence;
  const stage = getPickupStage(request, state.meetups, state.currentUserId);

  const requestId = request.id;

  async function run(action: () => Promise<string | null>) {
    setBusy(true);
    setError("");
    const message = await action();
    setBusy(false);
    if (message) setError(message);
    return message;
  }

  async function confirmCancel() {
    const message = await run(() => cancelRequest(requestId, reason));
    if (!message) setCancelling(false);
  }

  //the owner gives their listing and gets the offered one; the requester sees it the other way round
  const give = isOwner ? listing : offered;
  const get = isOwner ? offered : listing;

  return (
    <View className="flex-1 bg-green-50">
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
        <View className="gap-2">
          <Text className="text-2xl font-bold text-green-950">
            {requestTypeLabel(request)} {isOwner ? `from ${otherName}` : `to ${otherName}`}
          </Text>
          <StatusPill label={status.label} tone={status.tone} />
        </View>

        {request.offeredListingId ? (
          <View className="gap-3 rounded-2xl bg-white p-4">
            <GarmentPair give={give} get={get} />
            {reasonForMatch ? <Text className="text-gray-800">{reasonForMatch}</Text> : null}
          </View>
        ) : (
          <View className="gap-3 rounded-2xl bg-white p-4">
            <GarmentPair
              give={isOwner ? listing : undefined}
              get={isOwner ? undefined : listing}
            />
            {request.offerDescription ? (
              <Text>Offered in exchange: {request.offerDescription}</Text>
            ) : null}
          </View>
        )}

        {request.status === "pending" && onHold ? (
          <Notice
            title="On hold"
            message="One of these garments is reserved in another request. This one can go ahead if that request is cancelled."
          />
        ) : null}

        {isOwner && request.status === "pending" && offerChanged ? (
          <Notice
            tone="error"
            title={`${otherName} edited the offered garment after sending this offer`}
            message="Ask them to send a fresh offer so you both agree on the same item."
          />
        ) : null}

        {request.status === "accepted" ? (
          <Notice
            title={pickupHeadline(stage, otherName).text}
            message="The meeting point and time are only visible to the two of you."
          />
        ) : null}

        {request.status === "completed" ? (
          <Notice title="Handed over" message="Both accounts are updated. You can find it under Completed listings." />
        ) : null}

        {(request.status === "cancelled" || request.status === "closed") && request.closedReason ? (
          <Notice title={request.status === "cancelled" ? "Cancelled" : "Closed"} message={request.closedReason} />
        ) : null}

        {cancelling ? (
          <View accessibilityRole="alert" className="gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
            <Text className="font-semibold text-red-800">
              Cancel this {request.offeredListingId ? "swap" : "request"}? The garments become available again.
            </Text>
            <TextInput
              accessibilityLabel="Reason for cancelling"
              placeholder="Reason (optional), for example: plans changed"
              value={reason}
              onChangeText={setReason}
              maxLength={120}
              className="rounded-xl border border-red-200 bg-white p-3"
            />
            <View className="flex-row gap-2">
              <View className="flex-1">
                <Button label="Yes, cancel" variant="danger" disabled={busy} onPress={confirmCancel} />
              </View>
              <View className="flex-1">
                <Button label="Keep it" variant="secondary" onPress={() => setCancelling(false)} />
              </View>
            </View>
          </View>
        ) : null}

        {error ? (
          <Text accessibilityRole="alert" className="text-red-700">
            {error}
          </Text>
        ) : null}
      </ScrollView>

      {isOwner && request.status === "pending" ? (
        <BottomAction>
          <Pressable
            testID="accept-request"
            accessibilityRole="button"
            accessibilityState={{ disabled: !canAccept || busy }}
            disabled={!canAccept || busy}
            onPress={() => run(() => acceptRequest(requestId))}
            className={`items-center rounded-xl bg-green-900 p-4 ${canAccept && !busy ? "active:opacity-70" : "opacity-40"}`}
          >
            <Text className="text-base font-semibold text-white">
              {request.offeredListingId ? "Accept swap" : "Accept request"}
            </Text>
          </Pressable>
          <Pressable
            testID="reject-request"
            accessibilityRole="button"
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={() => run(() => rejectRequest(requestId))}
            className={`items-center rounded-xl border border-green-900 bg-white p-3 ${busy ? "opacity-40" : "active:opacity-70"}`}
          >
            <Text className="font-semibold text-green-900">Reject</Text>
          </Pressable>
        </BottomAction>
      ) : null}

      {isRequester && request.status === "pending" ? (
        <BottomAction>
          <Button label="Withdraw request" variant="secondary" disabled={busy} onPress={() => run(() => withdrawRequest(requestId))} />
        </BottomAction>
      ) : null}

      {request.status === "accepted" && !cancelling ? (
        <BottomAction>
          <Button
            label={stage.kind === "answer" ? "Answer the pickup plan" : "Open pickup room"}
            onPress={() => router.push({ pathname: "/requests/[id]/pickup", params: { id: requestId } })}
          />
          <Button label="Cancel" variant="secondary" onPress={() => setCancelling(true)} />
        </BottomAction>
      ) : null}
    </View>
  );
}
