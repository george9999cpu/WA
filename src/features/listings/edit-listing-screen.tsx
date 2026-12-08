import { router, useLocalSearchParams } from "expo-router";
import { ScrollView, Text, View } from "react-native";

import type { NewListing } from "@/data/listings";
import { useApp } from "@/state/app-context";
import { ListingForm } from "./listing-form";

export default function EditListingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, updateListing } = useApp();
  const listing = state.listings.find((item) => item.id === id);

  if (!listing) {
    return (
      <View className="flex-1 bg-green-50 p-5">
        <Text>Listing not found. It may have been deleted.</Text>
      </View>
    );
  }

  if (listing.ownerId !== state.currentUserId) {
    return (
      <View className="flex-1 bg-green-50 p-5">
        <Text>You can only edit your own listings.</Text>
      </View>
    );
  }

  //reserved garments are frozen so both people keep agreeing on the same item
  if (listing.status !== "available") {
    return (
      <View className="flex-1 bg-green-50 p-5">
        <Text>
          {listing.status === "completed"
            ? "Completed listings can no longer be edited."
            : "Reserved listings cannot be edited until the request is cancelled or completed."}
        </Text>
      </View>
    );
  }

  const hasRequests = state.requests.some(
    (request) => request.listingId === listing.id,
  );

  async function handleSave(input: NewListing) {
    const message = await updateListing(id, input);

    if (!message) {
      router.back();
    }

    return message;
  }

  return (
    <ScrollView
      className="flex-1 bg-green-50"
      contentContainerStyle={{ padding: 20, gap: 16 }}
      keyboardShouldPersistTaps="handled"
    >
      <Text className="text-2xl font-bold text-green-900">
        Edit {listing.title}
      </Text>
      <Text className="capitalize">Status: {listing.status}</Text>

      <ListingForm
        initialListing={listing}
        submitLabel="Save changes"
        typeLocked={hasRequests}
        onSubmit={handleSave}
      />
    </ScrollView>
  );
}
