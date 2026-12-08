import { useMemo, useState } from "react";
import { FlatList, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { useApp } from "@/state/app-context";
import { FilterPanel } from "./filter-panel";
import { emptyFilters, filterListings, type ListingFilters } from "./listing-filters";
import { ListingCard } from "./listings-card";

export default function SearchScreen() {
  const { state } = useApp();
  const [filters, setFilters] = useState<ListingFilters>(emptyFilters);

  const results = useMemo(
    () =>
      filterListings(
        state.listings.filter((listing) => listing.status === "available"),
        filters,
      ),
    [state.listings, filters],
  );

  return (
    <View className="flex-1 bg-green-50">
      <FlatList
        data={results}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View className="mb-2 gap-4">
            <FilterPanel filters={filters} onChange={setFilters} />
            <Button label="Clear filters" variant="secondary" onPress={() => setFilters(emptyFilters)} />
            <Text className="font-semibold">{results.length} matching listings</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View className="flex-1">
            <ListingCard listing={item} compact />
          </View>
        )}
        ListEmptyComponent={
          <Notice
            title="No matches"
            message="Try another word or clear a filter."
            actionLabel="Clear filters"
            onAction={() => setFilters(emptyFilters)}
          />
        }
      />
    </View>
  );
}
