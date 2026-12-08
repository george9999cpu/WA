import { useEffect, useRef } from "react";
import { Text, View } from "react-native";
import MapView, { Marker } from "react-native-maps";

import type { Area } from "@/data/areas";
import type { MapRegion } from "./area-rules";

export type AreaPin = { area: Area; count: number };

type CairoMapProps = {
  initialRegion: MapRegion;
  //when this changes the map moves there, for example after tapping a district chip
  focusRegion: MapRegion | null;
  pins: AreaPin[];
  selectedAreaId: string | null;
  showUserLocation: boolean;
  onRegionChange: (region: MapRegion) => void;
  onSelectArea: (areaId: string) => void;
};

//one pin per district at its public centre, never at a seller's address
export function CairoMap({
  initialRegion,
  focusRegion,
  pins,
  selectedAreaId,
  showUserLocation,
  onRegionChange,
  onSelectArea,
}: CairoMapProps) {
  const mapRef = useRef<MapView>(null);

  useEffect(() => {
    if (focusRegion) mapRef.current?.animateToRegion(focusRegion, 500);
  }, [focusRegion]);

  return (
    <MapView
      ref={mapRef}
      style={{ flex: 1 }}
      initialRegion={initialRegion}
      showsUserLocation={showUserLocation}
      toolbarEnabled={false}
      onRegionChangeComplete={(region) => onRegionChange(region)}
    >
      {pins.map(({ area, count }) => {
        const selected = area.id === selectedAreaId;
        return (
          <Marker
            key={`${area.id}-${count}-${selected}`}
            coordinate={{ latitude: area.latitude, longitude: area.longitude }}
            onPress={() => onSelectArea(area.id)}
            tracksViewChanges={false}
            accessibilityLabel={`${area.name}, ${count} listings`}
          >
            <View
              className={`items-center rounded-full border-2 border-white px-3 py-1 ${selected ? "bg-indigo-700" : "bg-green-900"}`}
            >
              <Text className="text-xs font-bold text-white">
                {area.name} · {count}
              </Text>
            </View>
          </Marker>
        );
      })}
    </MapView>
  );
}
