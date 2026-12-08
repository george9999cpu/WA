import { Text, TextInput, View } from "react-native";

import { ChoiceGroup } from "@/components/ui/choice-group";
import { categoryOptions, sizeOptions } from "@/data/listings";
import { readPriceRange, type ListingFilters } from "./listing-filters";

type FilterPanelProps = {
  filters: ListingFilters;
  onChange: (filters: ListingFilters) => void;
  showKeyword?: boolean;
};

//the same controls on Search & filters and on the Cairo map
export function FilterPanel({ filters, onChange, showKeyword = true }: FilterPanelProps) {
  const range = readPriceRange(filters.minPrice, filters.maxPrice);

  function set<K extends keyof ListingFilters>(key: K, value: ListingFilters[K]) {
    onChange({ ...filters, [key]: value });
  }

  return (
    <View className="gap-4">
      {showKeyword ? (
        <TextInput
          accessibilityLabel="Search clothes"
          placeholder="Search clothes, for example denim jacket"
          value={filters.query}
          onChangeText={(text) => set("query", text)}
          returnKeyType="search"
          className="rounded-xl border border-green-200 bg-white p-3"
        />
      ) : null}

      <ChoiceGroup
        label="Listing type"
        options={["All", "Sale", "Exchange", "Donation"]}
        value={filters.type}
        onChange={(value) => set("type", value)}
      />

      <ChoiceGroup
        label="Size"
        options={["All", ...sizeOptions]}
        value={filters.size}
        onChange={(value) => set("size", value)}
      />

      <ChoiceGroup
        label="Category"
        options={["All", ...categoryOptions]}
        value={filters.category}
        onChange={(value) => set("category", value)}
      />

      <Text className="text-sm text-gray-700">
        A price range shows sale listings only. Prices are in EGP.
      </Text>

      <View className="flex-row gap-3">
        <TextInput
          accessibilityLabel="Minimum price"
          placeholder="Min EGP"
          keyboardType="decimal-pad"
          value={filters.minPrice}
          onChangeText={(text) => set("minPrice", text)}
          className="flex-1 rounded-xl border border-green-200 bg-white p-3"
        />
        <TextInput
          accessibilityLabel="Maximum price"
          placeholder="Max EGP"
          keyboardType="decimal-pad"
          value={filters.maxPrice}
          onChangeText={(text) => set("maxPrice", text)}
          className="flex-1 rounded-xl border border-green-200 bg-white p-3"
        />
      </View>

      {!range.valid ? (
        <Text accessibilityRole="alert" className="text-red-700">
          Enter a valid range with the minimum no higher than the maximum.
        </Text>
      ) : null}
    </View>
  );
}
