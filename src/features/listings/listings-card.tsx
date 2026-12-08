import { Link } from "expo-router";
import { Image, Pressable, Text, View } from "react-native";

import { StatusPill } from "@/components/ui/status-pill";
import { TypeBadge } from "@/components/ui/type-badge";
import type { Listing } from "@/data/listings";

type ListingCardProps = {
  listing: Listing;
  //"Madinaty" or "El Shorouk (from profile)"
  areaLabel?: string;
  compact?: boolean;
};

//photo first: the garment fills the card, the type badge sits on the photo
export function ListingCard({ listing, areaLabel, compact = false }: ListingCardProps) {
  return (
    <Link href={{ pathname: "/items/[id]", params: { id: listing.id } }} asChild>
      <Pressable
        accessibilityLabel={`View ${listing.title}`}
        className={`overflow-hidden rounded-2xl bg-white active:opacity-80 ${compact ? "" : "mb-4"}`}
      >
        <View>
          <Image
            source={{ uri: listing.photoUrl }}
            accessibilityLabel={listing.title}
            resizeMode="cover"
            style={{ width: "100%", aspectRatio: 4 / 5 }}
          />
          <View className="absolute left-2 top-2">
            <TypeBadge listing={listing} />
          </View>
          {listing.status !== "available" ? (
            <View className="absolute bottom-2 left-2">
              <StatusPill label={listing.status === "reserved" ? "Reserved" : "Gone"} tone="waiting" />
            </View>
          ) : null}
        </View>

        <View className="gap-0.5 p-3">
          <Text numberOfLines={1} className="text-base font-semibold text-green-950">
            {listing.title}
          </Text>
          <Text numberOfLines={1} className="text-sm text-gray-600">
            Size {listing.size} · {listing.condition}
            {areaLabel ? ` · ${areaLabel}` : ""}
          </Text>
        </View>
      </Pressable>
    </Link>
  );
}
