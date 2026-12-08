import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { Image, Pressable, ScrollView, Text, TextInput, View } from "react-native";

import { BottomAction } from "@/components/ui/bottom-action";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { StatusPill } from "@/components/ui/status-pill";
import { TypeBadge } from "@/components/ui/type-badge";
import { getTypeLabel, type Listing } from "@/data/listings";
import { useApp } from "@/state/app-context";
import { placeListing } from "../map/area-rules";
import { SwapMatchCard } from "../matching/swap-match-card";
import { useSwapMatches } from "../matching/use-swap-matches";
import { findOpenRequest } from "../requests/request-rules";
import { StyleVideos } from "./style-videos";

export default function ItemDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state } = useApp();
  const { matches } = useSwapMatches();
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
  const match = matches.find((item) => item.theirs.id === listing.id);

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

        {match ? <SwapMatchCard match={match} /> : null}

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
        ) : match ? null : (
          <RequestForm key={`${state.currentUserId}-${listing.id}`} listing={listing} />
        )}
      </View>
    </ScrollView>
  );
}

function RequestForm({ listing }: { listing: Listing }) {
  const { state, sendRequest } = useApp();
  const [offer, setOffer] = useState("");
  const [offeredId, setOfferedId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const offerRef = useRef<TextInput>(null);

  const existing = findOpenRequest(state.requests, listing.id, state.currentUserId);
  const disabled = listing.status !== "available" || Boolean(existing) || sending;

  //for a swap you can offer one of your own swap listings, or describe something you have not listed
  const myOffers = state.listings.filter(
    (item) =>
      item.ownerId === state.currentUserId &&
      item.type === "Exchange" &&
      item.status === "available",
  );

  async function submit() {
    if (disabled) return;

    if (listing.type === "Exchange" && !offeredId && !offer.trim()) {
      setError("Choose one of your listings or describe the clothes you are offering.");
      offerRef.current?.focus();
      return;
    }

    setSending(true);
    setError("");
    const message = await sendRequest(listing.id, offeredId ? "" : offer, offeredId ?? undefined);
    setSending(false);

    if (message) {
      setError(message);
    } else {
      setOffer("");
    }
  }

  const actionLabel = sending
    ? "Sending…"
    : existing
      ? `Request ${existing.status}`
      : listing.type === "Sale"
        ? "Send purchase request"
        : listing.type === "Donation"
          ? "Ask for this item"
          : offeredId
            ? "Propose this swap"
            : "Send exchange request";

  return (
    <View className="gap-3">
      {listing.type === "Exchange" && !existing ? (
        <View className="gap-3">
          <Text className="text-lg font-semibold text-green-900">What will you give?</Text>

          {myOffers.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
              {myOffers.map((item) => {
                const selected = item.id === offeredId;
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="radio"
                    accessibilityLabel={`Offer your ${item.title}`}
                    aria-checked={selected}
                    onPress={() => setOfferedId(selected ? null : item.id)}
                    className={`w-32 overflow-hidden rounded-xl border-2 bg-white ${selected ? "border-indigo-700" : "border-transparent"}`}
                  >
                    <Image source={{ uri: item.photoUrl }} style={{ width: "100%", aspectRatio: 4 / 5 }} resizeMode="cover" />
                    <Text numberOfLines={1} className="p-2 text-sm font-semibold">
                      {item.title}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : (
            <Text className="text-gray-700">
              You have no swap listings yet. Describe what you offer, or list it first so both garments are reserved together.
            </Text>
          )}

          {!offeredId ? (
            <TextInput
              ref={offerRef}
              testID="exchange-offer"
              accessibilityLabel="Clothes offered in exchange"
              placeholder="Or describe clothes you have not listed"
              value={offer}
              onChangeText={setOffer}
              multiline
              className="rounded-xl border border-green-200 bg-white p-3"
            />
          ) : null}
        </View>
      ) : null}

      {error ? (
        <Text testID="request-error" accessibilityRole="alert" className="text-red-700">
          {error}
        </Text>
      ) : null}

      {listing.status !== "available" ? (
        <Text>This listing is currently {listing.status}.</Text>
      ) : null}

      <BottomAction>
        <Pressable
          testID="send-request"
          accessibilityRole="button"
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={submit}
          className={`items-center rounded-xl bg-green-900 p-4 ${disabled ? "opacity-40" : "active:opacity-70"}`}
        >
          <Text className="text-base font-semibold text-white">{actionLabel}</Text>
        </Pressable>
        <Text className="text-center text-xs text-gray-600">
          {getTypeLabel(listing.type)} · you agree the pickup point in the app once the owner accepts
        </Text>
      </BottomAction>
    </View>
  );
}
