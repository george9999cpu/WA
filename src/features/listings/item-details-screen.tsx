import { router, useLocalSearchParams } from "expo-router";
import { Image, ScrollView, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { StatusPill } from "@/components/ui/status-pill";
import { TypeBadge } from "@/components/ui/type-badge";
import { useApp } from "@/state/app-context";
import { placeListing } from "../map/area-rules";
import { StyleVideos } from "./style-videos";

export default function ItemDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state } = useApp();
  const listing = state.listings.find((item) => item.id === id);

  if (!listing) {
    return (
      <View className="flex-1 bg-green-50 p-5">
        <Notice
          title={state.loading ? "Loading…" : "Item not found"}
          message={state.loading ? undefined : "It may have been removed by its owner."}
        />
      </View>
    );
  }

  const owner = state.users.find((user) => user.id === listing.ownerId);
  const ownListing = listing.ownerId === state.currentUserId;
  const place = placeListing(listing, owner, state.areas);

  return (
    <ScrollView
      className="flex-1 bg-green-50"
      contentContainerStyle={{ paddingBottom: 32 }}
      keyboardShouldPersistTaps="handled"
    >
      <Image
        source={{ uri: listing.photoUrl }}
        accessibilityLabel={listing.title}
        resizeMode="cover"
        style={{ width: "100%", aspectRatio: 1 }}
      />

      <View className="gap-4 p-5">
        <View className="gap-2">
          <View className="flex-row flex-wrap items-center gap-2">
            <TypeBadge listing={listing} />
            {listing.status !== "available" ? (
              <StatusPill label={listing.status === "reserved" ? "Reserved" : "No longer available"} tone="waiting" />
            ) : null}
          </View>
          <Text className="text-3xl font-bold text-green-950">{listing.title}</Text>
          <Text className="text-gray-700">
            Size {listing.size} · {listing.category} · {listing.condition}
            {listing.colour ? ` · ${listing.colour}` : ""}
          </Text>
        </View>

        <Text className="text-base">{listing.description}</Text>

        <View className="gap-1 rounded-2xl bg-white p-4">
          <Text className="text-lg font-semibold text-green-900">{owner?.name ?? "Unknown owner"}</Text>
          <Text className="text-gray-700">
            {place
              ? place.source === "listing"
                ? `Around ${place.area.name}`
                : `Around ${place.area.name}, from the owner's profile`
              : "Area not given"}
          </Text>
          {owner?.bio ? <Text>{owner.bio}</Text> : null}
        </View>

        <StyleVideos listing={listing} />

        {ownListing ? (
          <View className="gap-3">
            <Text>This is your listing.</Text>
            {listing.status === "available" ? (
              <Button
                label="Edit listing"
                onPress={() => router.push({ pathname: "/listings/[id]/edit", params: { id: listing.id } })}
              />
            ) : (
              <Text className="text-gray-700">
                Reserved and completed listings cannot be edited.
              </Text>
            )}
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}
