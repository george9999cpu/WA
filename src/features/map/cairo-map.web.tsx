import { Pressable, Text, View } from "react-native";

import type { Area } from "@/data/areas";
import type { MapRegion } from "./area-rules";

export type AreaPin = { area: Area; count: number };

type CairoMapProps = {
  initialRegion: MapRegion;
  focusRegion: MapRegion | null;
  pins: AreaPin[];
  selectedAreaId: string | null;
  showUserLocation: boolean;
  onRegionChange: (region: MapRegion) => void;
  onSelectArea: (areaId: string) => void;
};

//react-native-maps has no web version, so the browser build lists the districts instead
export function CairoMap({ pins, selectedAreaId, onSelectArea }: CairoMapProps) {
  return (
    <View className="flex-1 justify-center gap-2 bg-green-100 p-5">
      <Text className="text-center text-gray-700">The map opens on the phone app. Pick a district:</Text>
      {pins.map(({ area, count }) => (
        <Pressable
          key={area.id}
          onPress={() => onSelectArea(area.id)}
          className={`rounded-xl p-3 ${area.id === selectedAreaId ? "bg-indigo-700" : "bg-white"}`}
        >
          <Text className={area.id === selectedAreaId ? "text-white" : "text-green-950"}>
            {area.name} · {count}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
