import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { GarmentPair } from "@/components/ui/garment-pair";
import { StatusPill } from "@/components/ui/status-pill";
import { useApp } from "@/state/app-context";
import type { MutualMatch } from "./match-rules";

//the side-by-side offer: both photos, why they match, and one tap to propose
export function SwapMatchCard({ match }: { match: MutualMatch }) {
  const { proposeSwap } = useApp();
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const partnerName = match.partner?.name.split(" ")[0] ?? "them";
  const offer = match.openRequest;
  const sentByMe = offer?.listingId === match.theirs.id;

  async function propose() {
    setSending(true);
    setError("");
    //the provider and the database both check again that the two garments are still free
    const message = await proposeSwap(match.mine.id, match.theirs.id);
    setSending(false);
    if (message) setError(message);
  }

  return (
    <View className="mb-4 gap-3 rounded-2xl border border-indigo-200 bg-white p-4">
      <View className="flex-row items-center justify-between">
        <Text className="text-lg font-bold text-indigo-900">Swap match with {partnerName}</Text>
        {offer ? <StatusPill label={sentByMe ? "Offer sent" : "Offer received"} tone="action" /> : null}
      </View>

      <GarmentPair give={match.mine} get={match.theirs} />

      <Text className="text-gray-800">{match.sentence}</Text>

      {error ? (
        <Text accessibilityRole="alert" className="text-red-700">
          {error}
        </Text>
      ) : null}

      {offer ? (
        <Button
          label={sentByMe ? "View your offer" : `Review ${partnerName}'s offer`}
          variant="secondary"
          onPress={() => router.push({ pathname: "/requests/[id]", params: { id: offer.id } })}
        />
      ) : (
        <Button
          label={sending ? "Sending…" : "Propose this swap"}
          disabled={sending}
          onPress={propose}
        />
      )}
    </View>
  );
}
