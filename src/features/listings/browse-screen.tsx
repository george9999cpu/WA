import { router } from "expo-router";
import { ActivityIndicator, FlatList, Pressable, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { colors } from "@/theme/tokens";
import { useApp } from "@/state/app-context";
import { useSwapMatches } from "../matching/use-swap-matches";
import { placeListing } from "../map/area-rules";
import { ListingCard } from "./listings-card";

export default function BrowseScreen() {
  const { state, refresh } = useApp();
  const { newMatches } = useSwapMatches();

  //browse shows what you can still get; your own and finished garments live in My listings
  const available = state.listings.filter(
    (listing) => listing.status === "available" && listing.ownerId !== state.currentUserId,
  );

  function areaLabel(listingId: string) {
    const listing = state.listings.find((item) => item.id === listingId);
    if (!listing) return undefined;
    const owner = state.users.find((user) => user.id === listing.ownerId);
    return placeListing(listing, owner, state.areas)?.area.name;
  }

  const firstMatch = newMatches[0];

  return (
    <View className="flex-1 bg-green-50">
      <FlatList
        data={available}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        refreshing={state.loading}
        onRefresh={() => refresh()}
        ListHeaderComponent={
          <View className="mb-2 gap-3">
            <View>
              <Text className="text-3xl font-bold text-green-900">Wear Again</Text>
              <Text className="text-gray-700">Buy, swap or pick up free clothes across Cairo.</Text>
            </View>

            <View className="flex-row gap-3">
              <View className="flex-1">
                <Button label="Map" onPress={() => router.push("/map")} />
              </View>
              <View className="flex-1">
                <Button label="Search & filters" variant="secondary" onPress={() => router.push("/search")} />
              </View>
            </View>

            {firstMatch ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="See your swap match"
                onPress={() => router.push("/wishlist")}
                className="gap-1 rounded-2xl bg-indigo-700 p-4 active:opacity-80"
              >
                <Text className="text-base font-bold text-white">
                  {newMatches.length === 1 ? "New swap match" : `${newMatches.length} swap matches`}
                </Text>
                <Text className="text-indigo-50">
                  {firstMatch.partner?.name.split(" ")[0] ?? "Someone"}'s {firstMatch.theirs.title} for your{" "}
                  {firstMatch.mine.title}. Tap to see why you match.
                </Text>
              </Pressable>
            ) : null}

            {state.loadError ? (
              <Notice
                tone="error"
                title="Could not load listings"
                message={state.loadError}
                actionLabel="Try again"
                onAction={() => refresh()}
              />
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <View className="flex-1">
            <ListingCard listing={item} areaLabel={areaLabel(item.id)} compact />
          </View>
        )}
        ListEmptyComponent={
          state.loading ? (
            <View className="items-center gap-2 p-8">
              <ActivityIndicator color={colors.primary} />
              <Text>Loading listings…</Text>
            </View>
          ) : state.loadError ? null : (
            <Notice
              title="Nothing available right now"
              message="Be the first: list something you no longer wear, or save what you are looking for and we will show matches here."
              actionLabel="List a garment"
              onAction={() => router.push("/create")}
            />
          )
        }
      />
    </View>
  );
}
