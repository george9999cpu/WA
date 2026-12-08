import { router } from "expo-router";
import { useState } from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { TypeBadge } from "@/components/ui/type-badge";
import type { NewWish, Wish } from "@/data/wishes";
import { useApp } from "@/state/app-context";
import { SwapMatchCard } from "../matching/swap-match-card";
import { useSwapMatches } from "../matching/use-swap-matches";
import { WishForm } from "./wish-form";
import { describeWish, explainWishMatch, findWishMatches } from "./wish-rules";

export default function WishlistScreen() {
  const { state, addWish } = useApp();
  const { matches, nearMisses } = useSwapMatches();
  const [adding, setAdding] = useState(false);
  const [showNearMisses, setShowNearMisses] = useState(false);

  const hasSwapWish = state.wishes.some((wish) => wish.kind === "Exchange");
  const hasSwapListing = state.listings.some(
    (listing) => listing.ownerId === state.currentUserId && listing.type === "Exchange" && listing.status === "available",
  );

  async function saveNew(wish: NewWish) {
    const message = await addWish(wish);
    if (!message) setAdding(false);
    return message;
  }

  return (
    <ScrollView
      className="flex-1 bg-green-50"
      contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
    >
      <View>
        <Text className="text-2xl font-bold text-green-900">My wishlist</Text>
        <Text className="text-gray-700">Save what you are looking for. Matches update by themselves.</Text>
      </View>

      {matches.length > 0 ? (
        <View>
          <Text className="mb-2 text-lg font-semibold text-indigo-900">Swap matches</Text>
          {matches.map((match) => (
            <SwapMatchCard key={`${match.mine.id}-${match.theirs.id}`} match={match} />
          ))}
        </View>
      ) : hasSwapWish && !hasSwapListing ? (
        <Notice
          title="List something to swap"
          message="A swap match needs one of your own garments listed for exchange. Then we look for people who want it."
          actionLabel="List a garment"
          onAction={() => router.push("/create")}
        />
      ) : hasSwapWish ? (
        <Notice
          title="No swap matches yet"
          message="Nobody nearby has what you want and wants what you have, yet. Widen the size or area of your wish, or list another garment."
        />
      ) : null}

      {nearMisses.length > 0 ? (
        <View className="gap-2">
          <Pressable onPress={() => setShowNearMisses(!showNearMisses)}>
            <Text className="font-semibold text-gray-700">
              {showNearMisses ? "▾" : "▸"} Close, but not a match ({nearMisses.length})
            </Text>
          </Pressable>
          {showNearMisses
            ? nearMisses.map((miss) => (
                <View key={miss.theirs.id} className="flex-row items-center gap-3 rounded-2xl bg-white p-3 opacity-80">
                  <Image source={{ uri: miss.theirs.photoUrl }} style={{ width: 48, height: 60 }} className="rounded-lg" />
                  <Text className="flex-1 text-gray-800">{miss.sentence}</Text>
                </View>
              ))
            : null}
        </View>
      ) : null}

      <Text className="text-lg font-semibold text-green-900">What I'm looking for</Text>

      {state.wishes.length === 0 && !adding ? (
        <Notice
          title="No wishes saved"
          message='Try "black jacket, size M, under EGP 700, near El Shorouk", or a swap for a hoodie.'
        />
      ) : null}

      {state.wishes.map((wish) => (
        <WishRow key={wish.id} wish={wish} />
      ))}

      {adding || state.wishes.length === 0 ? (
        <WishForm onSave={saveNew} onCancel={state.wishes.length > 0 ? () => setAdding(false) : undefined} />
      ) : (
        <Button label="Add a wish" onPress={() => setAdding(true)} />
      )}
    </ScrollView>
  );
}

function WishRow({ wish }: { wish: Wish }) {
  const { state, updateWish, deleteWish } = useApp();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [error, setError] = useState("");

  const results = findWishMatches(wish, state.listings, state.users, state.areas, state.currentUserId);

  async function save(changes: NewWish) {
    const message = await updateWish(wish.id, changes);
    if (!message) setEditing(false);
    return message;
  }

  async function remove() {
    const message = await deleteWish(wish.id);
    if (message) setError(message);
  }

  if (editing) {
    return <WishForm initialWish={wish} onSave={save} onCancel={() => setEditing(false)} />;
  }

  return (
    <View className="gap-3 rounded-2xl bg-white p-4">
      <Pressable accessibilityRole="button" onPress={() => setOpen(!open)} className="gap-1">
        <Text className="text-base font-semibold text-green-950">{describeWish(wish, state.areas)}</Text>
        <Text className="text-indigo-700">
          {results.length === 0 ? "No matches yet" : `${results.length} ${results.length === 1 ? "match" : "matches"}`}
          {results.length > 0 ? (open ? " ▾" : " ▸") : ""}
        </Text>
      </Pressable>

      {open
        ? results.map(({ listing, check }) => (
            <Pressable
              key={listing.id}
              onPress={() => router.push({ pathname: "/items/[id]", params: { id: listing.id } })}
              className="flex-row gap-3 rounded-xl bg-green-50 p-2"
            >
              <Image source={{ uri: listing.photoUrl }} style={{ width: 56, height: 70 }} className="rounded-lg" />
              <View className="flex-1 gap-1">
                <Text className="font-semibold">{listing.title}</Text>
                <TypeBadge listing={listing} />
                <Text className="text-sm text-gray-700">{explainWishMatch(check)}</Text>
              </View>
            </Pressable>
          ))
        : null}

      {results.length === 0 ? (
        <Text className="text-sm text-gray-700">Try a wider size or area, or check back after new listings.</Text>
      ) : null}

      {confirmingDelete ? (
        <View className="flex-row gap-2">
          <View className="flex-1">
            <Button label="Yes, remove" variant="danger" onPress={remove} />
          </View>
          <View className="flex-1">
            <Button label="Keep" variant="secondary" onPress={() => setConfirmingDelete(false)} />
          </View>
        </View>
      ) : (
        <View className="flex-row gap-2">
          <View className="flex-1">
            <Button label="Edit" variant="secondary" onPress={() => setEditing(true)} />
          </View>
          <View className="flex-1">
            <Button label="Remove" variant="secondary" onPress={() => setConfirmingDelete(true)} />
          </View>
        </View>
      )}

      {error ? (
        <Text accessibilityRole="alert" className="text-red-700">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
