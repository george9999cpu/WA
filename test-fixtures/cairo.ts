import type { Area } from "../src/data/areas";
import type { Listing } from "../src/data/listings";
import type { User } from "../src/data/users";

export const areas: Area[] = [
  { id: "el-shorouk", name: "El Shorouk", latitude: 30.12, longitude: 31.616, aliases: ["el shorouk", "shorouk", "الشروق"], neighbours: ["madinaty", "new-cairo"] },
  { id: "madinaty", name: "Madinaty", latitude: 30.1, longitude: 31.64, aliases: ["madinaty", "مدينتي"], neighbours: ["el-shorouk", "new-cairo"] },
  { id: "nasr-city", name: "Nasr City", latitude: 30.056, longitude: 31.346, aliases: ["nasr city"], neighbours: ["new-cairo"] },
  { id: "new-cairo", name: "New Cairo", latitude: 30.03, longitude: 31.47, aliases: ["new cairo", "fifth settlement"], neighbours: ["el-shorouk", "madinaty", "nasr-city"] },
];

export const users: User[] = [
  { id: "george", name: "George", location: "El Shorouk", bio: "", avatarUrl: null },
  { id: "nour", name: "Nour Adel", location: "Madinaty", bio: "", avatarUrl: null },
  { id: "karim", name: "Karim", location: "El-Shorouk", bio: "", avatarUrl: null },
  { id: "salma", name: "Salma", location: "Cairo", bio: "", avatarUrl: null },
];

export function makeListing(changes: Partial<Listing>): Listing {
  return {
    id: "listing",
    ownerId: "nour",
    title: "Item",
    description: "Good condition.",
    size: "M",
    category: "Tops",
    condition: "Good",
    type: "Exchange",
    photoUrl: "https://example.com/photo.jpg",
    status: "available",
    createdAt: "2026-12-01T10:00:00Z",
    ...changes,
  };
}
