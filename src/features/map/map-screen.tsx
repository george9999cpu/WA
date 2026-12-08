import * as Location from "expo-location";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { FlatList, Image, Modal, Pressable, ScrollView, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { TypeBadge } from "@/components/ui/type-badge";
import { useApp } from "@/state/app-context";
import { FilterPanel } from "../listings/filter-panel";
import {
  emptyFilters,
  filterListings,
  hasActiveFilters,
  type ListingFilters,
} from "../listings/listing-filters";
import {
  areasInRegion,
  cairoOverview,
  placeListing,
  regionContains,
  regionForArea,
  type MapRegion,
  type PlacedListing,
} from "./area-rules";
import { CairoMap, type AreaPin } from "./cairo-map";

type LocationState = "asking" | "granted" | "denied";

//anywhere in greater Cairo; a phone outside it starts on the overview instead
const greaterCairo: MapRegion = { latitude: 30.05, longitude: 31.4, latitudeDelta: 0.6, longitudeDelta: 0.9 };

export default function MapScreen() {
  const { state } = useApp();
  const [filters, setFilters] = useState<ListingFilters>(emptyFilters);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [locationState, setLocationState] = useState<LocationState>("asking");
  const [startRegion, setStartRegion] = useState<MapRegion>(cairoOverview);
  const [focusRegion, setFocusRegion] = useState<MapRegion | null>(null);
  const [visibleRegion, setVisibleRegion] = useState<MapRegion>(cairoOverview);
  const [searchRegion, setSearchRegion] = useState<MapRegion>(cairoOverview);
  const [selectedAreaId, setSelectedAreaId] = useState<string | null>(null);
  const [showUnplaced, setShowUnplaced] = useState(false);

  //location only centres the map; it is never saved or sent anywhere
  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (!active) return;

        if (!permission.granted) {
          setLocationState("denied");
          return;
        }

        setLocationState("granted");
        const position =
          (await Location.getLastKnownPositionAsync()) ??
          (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));

        const { latitude, longitude } = position.coords;
        if (active && regionContains(greaterCairo, latitude, longitude)) {
          const near = { latitude, longitude, latitudeDelta: 0.12, longitudeDelta: 0.12 };
          setStartRegion(near);
          setFocusRegion(near);
          setSearchRegion(near);
        }
      } catch {
        if (active) setLocationState("denied");
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(
    () => filterListings(state.listings.filter((listing) => listing.status === "available"), filters),
    [state.listings, filters],
  );

  //every result either gets an approximate area or is listed separately; nothing gets invented coordinates
  const { placed, unplaced } = useMemo(() => {
    const placedList: PlacedListing[] = [];
    const unplacedList = [];

    for (const listing of filtered) {
      const owner = state.users.find((user) => user.id === listing.ownerId);
      const place = placeListing(listing, owner, state.areas);
      if (place) placedList.push(place);
      else unplacedList.push(listing);
    }

    return { placed: placedList, unplaced: unplacedList };
  }, [filtered, state.users, state.areas]);

  const areasInSearch = areasInRegion(state.areas, searchRegion).map((area) => area.id);

  const pins: AreaPin[] = state.areas
    .filter((area) => areasInSearch.includes(area.id))
    .map((area) => ({ area, count: placed.filter((item) => item.area.id === area.id).length }))
    .filter((pin) => pin.count > 0);

  const resultsInView = placed.filter((item) => areasInSearch.includes(item.area.id));
  const selectedArea = state.areas.find((area) => area.id === selectedAreaId);
  const strip = selectedAreaId ? resultsInView.filter((item) => item.area.id === selectedAreaId) : resultsInView;

  //the button appears once the map has moved away from the area last searched
  const moved =
    Math.abs(visibleRegion.latitude - searchRegion.latitude) > searchRegion.latitudeDelta / 4 ||
    Math.abs(visibleRegion.longitude - searchRegion.longitude) > searchRegion.longitudeDelta / 4 ||
    Math.abs(visibleRegion.latitudeDelta - searchRegion.latitudeDelta) > searchRegion.latitudeDelta / 2;

  function searchThisArea() {
    setSearchRegion(visibleRegion);
    setSelectedAreaId(null);
  }

  function goToArea(areaId: string) {
    const area = state.areas.find((item) => item.id === areaId);
    if (!area) return;
    const region = regionForArea(area);
    setFocusRegion(region);
    setVisibleRegion(region);
    setSearchRegion(region);
    setSelectedAreaId(areaId);
  }

  function showAllCairo() {
    setFocusRegion(cairoOverview);
    setVisibleRegion(cairoOverview);
    setSearchRegion(cairoOverview);
    setSelectedAreaId(null);
  }

  const filterCount = [filters.type, filters.size, filters.category].filter((value) => value !== "All").length +
    (filters.query.trim() ? 1 : 0) + (filters.minPrice || filters.maxPrice ? 1 : 0);

  return (
    <View className="flex-1 bg-green-50">
      <View className="gap-2 px-4 pb-2 pt-3">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setFiltersOpen(true)}
            className="rounded-full bg-green-900 px-4 py-2"
          >
            <Text className="font-semibold text-white">Filters{filterCount ? ` (${filterCount})` : ""}</Text>
          </Pressable>
          {state.areas.map((area) => (
            <Pressable
              key={area.id}
              accessibilityRole="button"
              accessibilityLabel={`Show ${area.name}`}
              onPress={() => goToArea(area.id)}
              className={`rounded-full border px-4 py-2 ${area.id === selectedAreaId ? "border-indigo-700 bg-indigo-700" : "border-green-200 bg-white"}`}
            >
              <Text className={area.id === selectedAreaId ? "text-white" : "text-green-950"}>{area.name}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {locationState === "denied" ? (
          <Text className="text-sm text-gray-700">Location is off. Pick a district above or move the map.</Text>
        ) : null}
      </View>

      <View className="flex-1">
        <CairoMap
          initialRegion={startRegion}
          focusRegion={focusRegion}
          pins={pins}
          selectedAreaId={selectedAreaId}
          showUserLocation={locationState === "granted"}
          onRegionChange={setVisibleRegion}
          onSelectArea={setSelectedAreaId}
        />

        {moved ? (
          <View className="absolute left-0 right-0 top-3 items-center">
            <Pressable
              accessibilityRole="button"
              onPress={searchThisArea}
              className="rounded-full bg-white px-5 py-3 shadow active:opacity-80"
            >
              <Text className="font-semibold text-green-900">Search this area</Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      <View className="gap-2 bg-green-50 pb-3 pt-3">
        <View className="flex-row items-center justify-between px-4">
          <Text className="text-base font-semibold text-green-950">
            {strip.length} {strip.length === 1 ? "garment" : "garments"}
            {selectedArea ? ` around ${selectedArea.name}` : " in this area"}
          </Text>
          {selectedArea ? (
            <Pressable onPress={() => setSelectedAreaId(null)}>
              <Text className="font-semibold text-indigo-700">All areas</Text>
            </Pressable>
          ) : null}
        </View>

        {strip.length === 0 ? (
          <View className="px-4">
            <Notice
              title="Nothing here with these filters"
              message="Move the map and search again, open all of Cairo, or loosen the filters."
              actionLabel={hasActiveFilters(filters) ? "Clear filters" : "Show all of Cairo"}
              onAction={hasActiveFilters(filters) ? () => setFilters(emptyFilters) : showAllCairo}
            />
          </View>
        ) : (
          <FlatList
            horizontal
            data={strip}
            keyExtractor={(item) => item.listing.id}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
            showsHorizontalScrollIndicator={false}
            renderItem={({ item }) => <MapPreview item={item} />}
          />
        )}

        {unplaced.length > 0 ? (
          <Pressable onPress={() => setShowUnplaced(true)} className="px-4">
            <Text className="text-sm font-semibold text-indigo-700">
              {unplaced.length} matching {unplaced.length === 1 ? "listing has" : "listings have"} no area and are not on the map. See them
            </Text>
          </Pressable>
        ) : null}
      </View>

      <Modal visible={filtersOpen} animationType="slide" onRequestClose={() => setFiltersOpen(false)}>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
          <Text className="text-2xl font-bold text-green-900">Filters</Text>
          <FilterPanel filters={filters} onChange={setFilters} />
          <Button label={`Show ${filtered.length} results`} onPress={() => setFiltersOpen(false)} />
          <Button label="Clear filters" variant="secondary" onPress={() => setFilters(emptyFilters)} />
        </ScrollView>
      </Modal>

      <Modal visible={showUnplaced} animationType="slide" onRequestClose={() => setShowUnplaced(false)}>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 12 }}>
          <Text className="text-2xl font-bold text-green-900">Listings without an area</Text>
          <Text className="text-gray-700">
            These were listed before areas existed, and the owner's profile does not name a district we know. We do not guess where they are.
          </Text>
          {unplaced.map((listing) => (
            <Pressable
              key={listing.id}
              onPress={() => {
                setShowUnplaced(false);
                router.push({ pathname: "/items/[id]", params: { id: listing.id } });
              }}
              className="flex-row items-center gap-3 rounded-2xl bg-white p-3"
            >
              <Image source={{ uri: listing.photoUrl }} style={{ width: 56, height: 70 }} className="rounded-lg" />
              <View className="flex-1 gap-1">
                <Text className="font-semibold">{listing.title}</Text>
                <TypeBadge listing={listing} />
              </View>
            </Pressable>
          ))}
          <Button label="Back to the map" variant="secondary" onPress={() => setShowUnplaced(false)} />
        </ScrollView>
      </Modal>
    </View>
  );
}

//the marker preview: real photo, size, type and price, and a way into Item Details
function MapPreview({ item }: { item: PlacedListing }) {
  const { listing, area, source } = item;

  return (
    <Pressable
      accessibilityLabel={`${listing.title}, size ${listing.size}. View details`}
      onPress={() => router.push({ pathname: "/items/[id]", params: { id: listing.id } })}
      className="w-44 overflow-hidden rounded-2xl bg-white active:opacity-80"
    >
      <Image source={{ uri: listing.photoUrl }} style={{ width: "100%", height: 120 }} resizeMode="cover" />
      <View className="gap-1 p-2">
        <Text numberOfLines={1} className="font-semibold text-green-950">{listing.title}</Text>
        <Text className="text-xs text-gray-600">
          Size {listing.size} · {area.name}
          {source === "profile" ? " (from profile)" : ""}
        </Text>
        <TypeBadge listing={listing} />
        <Text className="text-sm font-semibold text-indigo-700">View details ›</Text>
      </View>
    </Pressable>
  );
}
