import { Link } from "expo-router";
import { Image, Pressable, Text, View } from "react-native";

import { StatusPill } from "@/components/ui/status-pill";
import type { Listing } from "@/data/listings";
import type { ClothingRequest } from "@/data/requests";
import { describeRequestStatus } from "./request-rules";

type RequestCardProps = {
  request: ClothingRequest;
  listing: Listing | undefined;
  offeredListing?: Listing;
  //the other person in the request: the owner or the requester
  otherPersonLabel: string;
  viewerIsOwner: boolean;
  onHold: boolean;
  //a pickup plan waiting for this viewer's answer
  pickupTurn?: boolean;
};

export function requestTypeLabel(request: Pick<ClothingRequest, "type" | "offeredListingId">) {
  if (request.offeredListingId) return "Swap offer";
  if (request.type === "Sale") return "Purchase request";
  if (request.type === "Donation") return "Donation request";
  return "Exchange request";
}

export function RequestCard({
  request,
  listing,
  offeredListing,
  otherPersonLabel,
  viewerIsOwner,
  onHold,
  pickupTurn = false,
}: RequestCardProps) {
  const status = pickupTurn
    ? { label: "Your turn: answer the pickup plan", tone: "action" as const }
    : describeRequestStatus(request, viewerIsOwner, onHold);

  return (
    <Link href={{ pathname: "/requests/[id]", params: { id: request.id } }} asChild>
      <Pressable
        accessibilityLabel={`View request for ${listing?.title ?? "removed listing"}`}
        className="mb-3 flex-row gap-3 rounded-2xl bg-white p-3 active:opacity-70"
      >
        <View className="flex-row">
          {listing ? (
            <Image source={{ uri: listing.photoUrl }} style={{ width: 64, height: 80 }} className="rounded-lg" />
          ) : null}
          {offeredListing ? (
            <Image
              source={{ uri: offeredListing.photoUrl }}
              style={{ width: 48, height: 60, marginLeft: -16, marginTop: 20 }}
              className="rounded-lg border-2 border-white"
            />
          ) : null}
        </View>

        <View className="flex-1 gap-1">
          <Text numberOfLines={1} className="text-lg font-semibold text-green-950">
            {listing?.title ?? "Listing no longer available"}
          </Text>
          <Text className="text-sm text-gray-700">
            {requestTypeLabel(request)} · {otherPersonLabel}
          </Text>
          <StatusPill label={status.label} tone={status.tone} />
        </View>
      </Pressable>
    </Link>
  );
}
