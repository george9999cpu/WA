import type { PhotoChoice } from "../lib/photos";

export type ListingType = "Sale" | "Exchange" | "Donation";
export type ListingStatus = "available" | "reserved" | "completed";

export type NewListing = {
  title: string;
  description: string;
  size: string;
  category: string;
  condition: string;
  type: ListingType;
  price?: number;
  photo: PhotoChoice;
  areaId?: string;
  colour?: string;
};

export type Listing = {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  size: string;
  category: string;
  condition: string;
  type: ListingType;
  price?: number;
  photoUrl: string;
  status: ListingStatus;
  createdAt: string;
  //approximate public area, empty for listings made before areas existed
  areaId?: string;
  colour?: string;
  //when the title, size, photo or other details last changed
  detailsUpdatedAt?: string;
};

export const sizeOptions = ["XS", "S", "M", "L", "XL", "XXL"];
export const categoryOptions = [
  "Tops",
  "Bottoms",
  "Outerwear",
  "Dresses",
  "Other",
];
export const conditionOptions = ["New", "Like new", "Good", "Fair"];
export const typeOptions: ListingType[] = ["Sale", "Exchange", "Donation"];
export const colourOptions = [
  "Black",
  "White",
  "Grey",
  "Navy",
  "Blue",
  "Green",
  "Red",
  "Pink",
  "Purple",
  "Yellow",
  "Orange",
  "Brown",
  "Beige",
];

//the words people see for each listing type
export function getTypeLabel(type: ListingType) {
  if (type === "Sale") return "For sale";
  if (type === "Exchange") return "Swap";
  return "Free";
}

export function getCompletionLabel(type: ListingType) {
  if (type === "Sale") return "sold";
  if (type === "Exchange") return "exchanged";
  return "donated";
}

export function getStatusLabel(listing: Listing) {
  return listing.status === "completed"
    ? getCompletionLabel(listing.type)
    : listing.status;
}
