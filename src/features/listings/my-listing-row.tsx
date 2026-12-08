import { router } from "expo-router";
import { useState } from "react";
import { Image, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { TypeBadge } from "@/components/ui/type-badge";
import {
  getCompletionLabel,
  getStatusLabel,
  type Listing,
  type ListingStatus,
} from "@/data/listings";
import { useApp } from "@/state/app-context";

export function MyListingRow({ listing }: { listing: Listing }) {
  const { state, deleteListing, updateListingStatus } = useApp();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const pendingCount = state.requests.filter(
    (request) =>
      request.listingId === listing.id && request.status === "pending",
  ).length;

  //an accepted request (or swap) holding this garment: its handover happens in the pickup room
  const activeRequest = state.requests.find(
    (request) =>
      request.status === "accepted" &&
      (request.listingId === listing.id || request.offeredListingId === listing.id),
  );

  function openDetails() {
    router.push({ pathname: "/items/[id]", params: { id: listing.id } });
  }

  function openEdit() {
    router.push({
      pathname: "/listings/[id]/edit",
      params: { id: listing.id },
    });
  }

  //runs one action and keeps its error under the row
  async function run(action: () => Promise<string | null>) {
    setBusy(true);
    setError("");
    const message = await action();
    setBusy(false);
    if (message) setError(message);
  }

  function confirmDelete() {
    setConfirmingDelete(false);
    run(() => deleteListing(listing.id));
  }

  function changeStatus(status: ListingStatus) {
    run(() => updateListingStatus(listing.id, status));
  }

  return (
    <View className="mb-4 gap-3 rounded-2xl bg-white p-4">
      <View className="flex-row gap-3">
        <Image
          source={{ uri: listing.photoUrl }}
          accessibilityLabel={listing.title}
          resizeMode="cover"
          style={{ width: 88, height: 88 }}
          className="rounded-xl"
        />

        <View className="flex-1 gap-1">
          <Text className="text-lg font-semibold text-green-900">
            {listing.title}
          </Text>
          <TypeBadge listing={listing} />
          <Text className="font-semibold capitalize">
            Status: {getStatusLabel(listing)}
          </Text>
          <Text>
            {pendingCount} pending{" "}
            {pendingCount === 1 ? "request" : "requests"}
          </Text>
        </View>
      </View>

      <View className="flex-row flex-wrap gap-2">
        <Button label="View" variant="secondary" onPress={openDetails} />
        <Button
          label="Edit"
          variant="secondary"
          disabled={listing.status !== "available"}
          onPress={openEdit}
        />
        <Button
          label="Delete"
          variant="danger"
          disabled={busy || listing.status === "reserved"}
          onPress={() => setConfirmingDelete(true)}
        />
      </View>

      {activeRequest ? (
        <Button
          label="Open pickup room"
          onPress={() =>
            router.push({ pathname: "/requests/[id]/pickup", params: { id: activeRequest.id } })
          }
        />
      ) : null}

      {!activeRequest && listing.status === "available" ? (
        <Button
          label="Mark as reserved"
          variant="secondary"
          disabled={busy}
          onPress={() => changeStatus("reserved")}
        />
      ) : null}

      {!activeRequest && listing.status === "reserved" ? (
        <View className="gap-2">
          <Text className="text-sm text-gray-700">
            Reserved by you. If you handed it over outside the app, mark it as done here.
          </Text>
          <Button
            label={`Mark as ${getCompletionLabel(listing.type)}`}
            disabled={busy}
            onPress={() => changeStatus("completed")}
          />
          <Button
            label="Make available again"
            variant="secondary"
            disabled={busy}
            onPress={() => changeStatus("available")}
          />
        </View>
      ) : null}

      {error ? (
        <Text accessibilityRole="alert" className="text-red-700">
          {error}
        </Text>
      ) : null}

      {confirmingDelete ? (
        <View
          accessibilityRole="alert"
          className="gap-3 rounded-xl border border-red-200 bg-red-50 p-3"
        >
          <Text className="font-semibold text-red-700">
            Delete “{listing.title}”?
          </Text>
          <Text>
            This permanently removes the listing and any requests made for it.
          </Text>
          <View className="flex-row flex-wrap gap-2">
            <Button label="Yes, delete" variant="danger" onPress={confirmDelete} />
            <Button
              label="Cancel"
              variant="secondary"
              onPress={() => setConfirmingDelete(false)}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}
