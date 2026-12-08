import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text } from "react-native";

import type { NewListing } from "@/data/listings";
import { useApp } from "@/state/app-context";
import { ListingForm } from "./listing-form";

export default function CreateListingScreen() {
  const { state, addListing, pendingDraft, setPendingDraft } = useApp();
  const [formKey, setFormKey] = useState(0);
  const currentUser = state.users.find(
    (user) => user.id === state.currentUserId,
  );

  async function handleCreate(input: NewListing) {
    const message = await addListing(input);

    //a new key empties the form for the next listing
    if (!message) {
      setPendingDraft(null);
      setFormKey((key) => key + 1);
      router.push("/my-listings");
    }

    return message;
  }

  return (
    <ScrollView
      className="flex-1 bg-green-50"
      contentContainerStyle={{ padding: 20, gap: 16 }}
      keyboardShouldPersistTaps="handled"
    >
      <Text className="text-2xl font-bold text-green-900">Create listing</Text>
      <Text>
        Listing as {currentUser?.name}. New listings start as available.
      </Text>

      {pendingDraft ? (
        <Pressable onPress={() => setPendingDraft(null)}>
          <Text className="text-indigo-700">
            Details suggested from your photo are filled in below. Tap here to start empty instead.
          </Text>
        </Pressable>
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/scan-listing")}
          className="gap-1 rounded-2xl bg-indigo-700 p-4 active:opacity-80"
        >
          <Text className="text-base font-bold text-white">Scan to list</Text>
          <Text className="text-indigo-50">
            Photograph the garment and its size label. We suggest the title, category, colour and size.
          </Text>
        </Pressable>
      )}

      <ListingForm
        key={`${state.currentUserId}-${formKey}-${pendingDraft?.photoUri ?? "empty"}`}
        draft={pendingDraft}
        submitLabel="Publish listing"
        onSubmit={handleCreate}
      />
    </ScrollView>
  );
}
