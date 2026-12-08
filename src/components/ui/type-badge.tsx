import { Text, View } from "react-native";

import { getTypeLabel, type Listing } from "@/data/listings";
import { formatEGP } from "@/lib/format";
import { typeColors } from "@/theme/tokens";

//sale shows its price, swap and donation never do
export function TypeBadge({ listing }: { listing: Pick<Listing, "type" | "price"> }) {
  const color = typeColors[listing.type];
  const label =
    listing.type === "Sale" && listing.price !== undefined
      ? formatEGP(listing.price)
      : getTypeLabel(listing.type);

  return (
    <View
      style={{ backgroundColor: color.background }}
      className="self-start rounded-full px-3 py-1"
    >
      <Text style={{ color: color.text }} className="text-sm font-bold">
        {label}
      </Text>
    </View>
  );
}
