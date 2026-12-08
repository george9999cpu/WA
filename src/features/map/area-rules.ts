import type { Area } from "@/data/areas";
import type { Listing } from "@/data/listings";
import type { User } from "@/data/users";

export type MapRegion = {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
};

//where a listing appears on the map, and how we know
export type PlacedListing = {
  listing: Listing;
  area: Area;
  source: "listing" | "profile";
};

//shows all four districts at once
export const cairoOverview: MapRegion = {
  latitude: 30.075,
  longitude: 31.49,
  latitudeDelta: 0.22,
  longitudeDelta: 0.38,
};

export function normaliseText(text: string) {
  return text
    .toLowerCase()
    .replace(/[-_,./]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

//"El-Shorouk" and "الشروق" both find El Shorouk. "Cairo" alone finds nothing, because
//it could be anywhere and we never guess a place.
export function matchAreaFromText(text: string, areas: Area[]): Area | undefined {
  const words = ` ${normaliseText(text)} `;
  if (!words.trim()) return undefined;

  return areas.find((area) =>
    [area.name, ...area.aliases].some((alias) =>
      words.includes(` ${normaliseText(alias)} `),
    ),
  );
}

//a listing's own area wins. older listings borrow the owner's profile location only if it names a known area.
export function placeListing(
  listing: Listing,
  owner: User | undefined,
  areas: Area[],
): PlacedListing | undefined {
  const own = areas.find((area) => area.id === listing.areaId);
  if (own) return { listing, area: own, source: "listing" };

  const fromProfile = owner ? matchAreaFromText(owner.location, areas) : undefined;
  if (fromProfile) return { listing, area: fromProfile, source: "profile" };

  return undefined;
}

export function regionContains(region: MapRegion, latitude: number, longitude: number) {
  return (
    Math.abs(latitude - region.latitude) <= region.latitudeDelta / 2 &&
    Math.abs(longitude - region.longitude) <= region.longitudeDelta / 2
  );
}

export function areasInRegion(areas: Area[], region: MapRegion) {
  return areas.filter((area) => regionContains(region, area.latitude, area.longitude));
}

//a close-up view of one district
export function regionForArea(area: Area): MapRegion {
  return {
    latitude: area.latitude,
    longitude: area.longitude,
    latitudeDelta: 0.06,
    longitudeDelta: 0.06,
  };
}

export function areAreasNear(a: string, b: string, areas: Area[]) {
  if (a === b) return true;
  return areas.find((area) => area.id === a)?.neighbours.includes(b) ?? false;
}
