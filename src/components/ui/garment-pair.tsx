import { Image, Text, View } from "react-native";

import type { Listing } from "@/data/listings";
import { TypeBadge } from "./type-badge";

type GarmentPairProps = {
  give?: Listing;
  get?: Listing;
  //"You give" / "You get" from the viewer's side
  giveLabel?: string;
  getLabel?: string;
};

function Garment({ listing, label }: { listing?: Listing; label: string }) {
  return (
    <View className="flex-1 gap-1">
      <Text className="text-xs font-bold uppercase tracking-wide text-gray-600">{label}</Text>
      {listing ? (
        <>
          <Image
            source={{ uri: listing.photoUrl }}
            accessibilityLabel={`${label}: ${listing.title}`}
            resizeMode="cover"
            style={{ width: "100%", aspectRatio: 4 / 5 }}
            className="rounded-xl"
          />
          <Text numberOfLines={2} className="font-semibold text-green-950">
            {listing.title}
          </Text>
          <Text className="text-sm text-gray-600">
            Size {listing.size} · {listing.condition}
          </Text>
          <TypeBadge listing={listing} />
        </>
      ) : (
        <View
          style={{ aspectRatio: 4 / 5 }}
          className="items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50 p-2"
        >
          <Text className="text-center text-sm text-gray-600">Nothing in return</Text>
        </View>
      )}
    </View>
  );
}

//the two garments of a swap side by side, so both people see exactly what changes hands
export function GarmentPair({ give, get, giveLabel = "You give", getLabel = "You get" }: GarmentPairProps) {
  return (
    <View className="flex-row items-start gap-3">
      <Garment listing={give} label={giveLabel} />
      <View className="self-center pt-6">
        <Text className="text-2xl text-indigo-700">⇄</Text>
      </View>
      <Garment listing={get} label={getLabel} />
    </View>
  );
}
