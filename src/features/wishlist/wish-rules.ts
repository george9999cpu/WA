import type { Area } from "@/data/areas";
import { getTypeLabel, type Listing, type ListingType } from "@/data/listings";
import type { User } from "@/data/users";
import { wishKindLabels, type NewWish, type Wish } from "@/data/wishes";
import { formatEGP } from "@/lib/format";
import { parsePrice } from "../listings/listing-rules";
import { areAreasNear, placeListing } from "../map/area-rules";

//the parts of a wish the matching needs; a swap want from another user has the same shape with kind Exchange
export type WishLike = Pick<Wish, "kind" | "category" | "size" | "colour" | "areaId" | "keywords" | "maxPrice">;

export type WishCheck = {
  //every required preference holds
  passed: boolean;
  //the listing is a different kind of transaction (a sale for a swap wish, for example)
  wrongType: boolean;
  //facts that matched, in words, used to explain the match
  facts: string[];
  //required preferences that failed, in words
  misses: string[];
  //only orders matches, never excludes them
  score: number;
};

export type WishFormValues = {
  kind: ListingType;
  category: string;
  size: string;
  colour: string;
  areaId: string;
  keywords: string;
  maxPrice: string;
};

//returns a message for the first problem, or the wish ready to save
export function validateWish(values: WishFormValues): { error: string } | { wish: NewWish } {
  const keywords = values.keywords.trim();

  if (!values.category && !keywords) {
    return { error: "Choose a category or type what you are looking for." };
  }

  if (keywords.length > 60) {
    return { error: "Keep the description under 60 characters." };
  }

  let maxPrice: number | undefined;

  //a budget belongs to purchases only, so a swap is never treated as a price of zero
  if (values.kind === "Sale" && values.maxPrice.trim()) {
    const price = parsePrice(values.maxPrice);
    if (price === null) return { error: "Enter a budget above 0 EGP, or leave it empty." };
    maxPrice = price;
  }

  return {
    wish: {
      kind: values.kind,
      category: values.category || undefined,
      size: values.size || undefined,
      colour: values.colour || undefined,
      areaId: values.areaId || undefined,
      keywords,
      maxPrice,
    },
  };
}

function areaName(areaId: string, areas: Area[]) {
  return areas.find((area) => area.id === areaId)?.name ?? "that area";
}

function keywordHits(listing: Listing, keywords: string) {
  const text = `${listing.title} ${listing.description}`.toLowerCase();
  return keywords
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word.length >= 3 && text.includes(word));
}

export function checkWish(
  listing: Listing,
  wish: WishLike,
  owner: User | undefined,
  areas: Area[],
): WishCheck {
  const facts: string[] = [];
  const misses: string[] = [];
  let score = 0;

  const wrongType = listing.type !== wish.kind;

  if (wish.category) {
    if (listing.category === wish.category) facts.push(listing.category);
    else misses.push(`${listing.category}, not ${wish.category}`);
  }

  if (wish.size) {
    if (listing.size === wish.size) facts.push(`size ${listing.size}`);
    else misses.push(`size ${listing.size}, not ${wish.size}`);
  }

  if (wish.areaId) {
    const place = placeListing(listing, owner, areas);
    const wanted = areaName(wish.areaId, areas);

    if (!place) {
      misses.push(`has no area, and you want ${wanted}`);
    } else if (place.area.id === wish.areaId) {
      facts.push(`in ${place.area.name}`);
      score += 2;
    } else if (areAreasNear(place.area.id, wish.areaId, areas)) {
      facts.push(`in ${place.area.name}, next to ${wanted}`);
      score += 1;
    } else {
      misses.push(`in ${place.area.name}, not near ${wanted}`);
    }
  }

  if (wish.kind === "Sale" && wish.maxPrice !== undefined && listing.type === "Sale") {
    if (listing.price !== undefined && listing.price <= wish.maxPrice) {
      facts.push(`${formatEGP(listing.price)}, within your ${formatEGP(wish.maxPrice)}`);
    } else {
      misses.push(`${formatEGP(listing.price ?? 0)}, over your ${formatEGP(wish.maxPrice)}`);
    }
  }

  if (wish.colour && listing.colour === wish.colour) {
    facts.push(listing.colour);
    score += 2;
  }

  const hits = keywordHits(listing, wish.keywords);
  if (hits.length > 0) {
    facts.push(`mentions "${hits.join(" ")}"`);
    score += hits.length;
  }

  return { passed: !wrongType && misses.length === 0, wrongType, facts, misses, score };
}

export type WishMatch = { listing: Listing; check: WishCheck };

//available listings from other people that meet every required preference, best first
export function findWishMatches(
  wish: WishLike,
  listings: Listing[],
  users: User[],
  areas: Area[],
  userId: string,
): WishMatch[] {
  return listings
    .filter((listing) => listing.ownerId !== userId && listing.status === "available")
    .map((listing) => ({
      listing,
      check: checkWish(listing, wish, users.find((user) => user.id === listing.ownerId), areas),
    }))
    .filter((match) => match.check.passed)
    .sort(
      (a, b) =>
        b.check.score - a.check.score ||
        b.listing.createdAt.localeCompare(a.listing.createdAt),
    );
}

//"Swap · Outerwear · M · near El Shorouk · denim jacket"
export function describeWish(wish: WishLike, areas: Area[]) {
  const parts: string[] = [wishKindLabels[wish.kind]];
  if (wish.colour) parts.push(wish.colour);
  if (wish.category) parts.push(wish.category);
  if (wish.size) parts.push(wish.size);
  if (wish.keywords.trim()) parts.push(`"${wish.keywords.trim()}"`);
  if (wish.areaId) parts.push(`near ${areaName(wish.areaId, areas)}`);
  if (wish.kind === "Sale") {
    parts.push(wish.maxPrice !== undefined ? `up to ${formatEGP(wish.maxPrice)}` : "any price");
  }
  return parts.join(" · ");
}

export function explainWishMatch(check: WishCheck) {
  return `Fits your wish: ${check.facts.join(", ")}.`;
}

export function typeMismatchText(listing: Listing, wish: WishLike) {
  return `${getTypeLabel(listing.type)}, but you want to ${wishKindLabels[wish.kind].toLowerCase()}`;
}
