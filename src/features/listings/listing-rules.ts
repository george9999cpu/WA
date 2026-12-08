import type { ClothingRequest } from "@/data/requests";
import type {
  Listing,
  ListingStatus,
  ListingType,
  NewListing,
} from "@/data/listings";

export type ListingFormValues = {
  title: string;
  description: string;
  size: string;
  category: string;
  condition: string;
  type: ListingType;
  price: string;
  hasPhoto: boolean;
};

export type ListingFormError = {
  field: "photo" | "title" | "description" | "choices" | "price";
  message: string;
};

export const TITLE_MAX_LENGTH = 60;

//checks the form in the order the fields appear, so the first problem is shown first
export function validateListingForm(
  values: ListingFormValues,
): ListingFormError | null {
  if (!values.hasPhoto) {
    return { field: "photo", message: "Add a photo of the item." };
  }

  const title = values.title.trim();

  if (!title) {
    return { field: "title", message: "Enter a title." };
  }

  if (title.length > TITLE_MAX_LENGTH) {
    return {
      field: "title",
      message: `Keep the title under ${TITLE_MAX_LENGTH} characters.`,
    };
  }

  if (!values.description.trim()) {
    return { field: "description", message: "Enter a description." };
  }

  if (!values.size || !values.category || !values.condition) {
    return {
      field: "choices",
      message: "Choose a size, category and condition.",
    };
  }

  if (values.type === "Sale" && parsePrice(values.price) === null) {
    return { field: "price", message: "Sale listings need a price above 0 EGP." };
  }

  return null;
}

//returns null when the text is not a positive number
export function parsePrice(text: string): number | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const price = Number(trimmed);
  return Number.isFinite(price) && price > 0 ? price : null;
}

//owners may reserve an available listing, release a reserved one or complete it.
//completed listings stay completed.
export function canChangeStatus(from: ListingStatus, to: ListingStatus) {
  if (from === "available") return to === "reserved";
  if (from === "reserved") return to === "available" || to === "completed";
  return false;
}

export function canEditListing(
  listing: Listing,
  userId: string,
  requests: ClothingRequest[],
  input: NewListing,
) {
  //reserved garments are frozen until their request is cancelled or completed
  if (listing.ownerId !== userId || listing.status !== "available") {
    return false;
  }

  //requests copy the listing type, so the type is locked once requests exist
  const hasRequests = requests.some(
    (request) => request.listingId === listing.id,
  );

  return !(hasRequests && input.type !== listing.type);
}
