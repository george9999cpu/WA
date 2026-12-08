import type { Area } from "@/data/areas";
import type { Listing } from "@/data/listings";
import type { ClothingRequest } from "@/data/requests";
import type { User } from "@/data/users";
import type { SwapWant, Wish } from "@/data/wishes";
import { isOpen } from "../requests/request-rules";
import { checkWish, type WishCheck } from "../wishlist/wish-rules";

//two real listings where each owner's swap wish accepts the other's garment
export type MutualMatch = {
  mine: Listing;
  theirs: Listing;
  partner: User | undefined;
  score: number;
  sentence: string;
  //an open swap request already links these two garments
  openRequest?: ClothingRequest;
};

//a pair that fails exactly one required preference, shown so people see why it stayed out
export type NearMiss = {
  mine: Listing;
  theirs: Listing;
  partner: User | undefined;
  sentence: string;
};

type MatchInput = {
  userId: string;
  listings: Listing[];
  requests: ClothingRequest[];
  myWishes: Wish[];
  swapWants: SwapWant[];
  users: User[];
  areas: Area[];
};

type PairResult = {
  mine: Listing;
  theirs: Listing;
  forMe: WishCheck;
  forThem: WishCheck;
};

function swappable(listing: Listing) {
  return listing.type === "Exchange" && listing.status === "available";
}

function findLink(requests: ClothingRequest[], a: string, b: string) {
  return requests.find(
    (request) =>
      isOpen(request.status) &&
      ((request.listingId === a && request.offeredListingId === b) ||
        (request.listingId === b && request.offeredListingId === a)),
  );
}

//for every pair of my swap listing and someone else's, keep the best-fitting wish on each side
function comparePairs(input: MatchInput): PairResult[] {
  const { userId, listings, myWishes, swapWants, users, areas } = input;
  const me = users.find((user) => user.id === userId);

  const mySwapWishes = myWishes.filter((wish) => wish.kind === "Exchange");
  const myListings = listings.filter((listing) => listing.ownerId === userId && swappable(listing));
  const theirListings = listings.filter((listing) => listing.ownerId !== userId && swappable(listing));

  const results: PairResult[] = [];

  for (const theirs of theirListings) {
    const partner = users.find((user) => user.id === theirs.ownerId);
    const theirWants = swapWants.filter((want) => want.ownerId === theirs.ownerId);
    if (mySwapWishes.length === 0 || theirWants.length === 0) continue;

    for (const mine of myListings) {
      const forMe = best(mySwapWishes.map((wish) => checkWish(theirs, wish, partner, areas)));
      const forThem = best(
        theirWants.map((want) => checkWish(mine, { ...want, kind: "Exchange" }, me, areas)),
      );
      results.push({ mine, theirs, forMe, forThem });
    }
  }

  return results;
}

//passing beats failing, then fewer misses, then a higher score
function best(checks: WishCheck[]) {
  return [...checks].sort(
    (a, b) =>
      Number(b.passed) - Number(a.passed) ||
      a.misses.length - b.misses.length ||
      b.score - a.score,
  )[0];
}

function firstName(user: User | undefined) {
  return user?.name.split(" ")[0] ?? "Someone";
}

export function findMutualMatches(input: MatchInput): MutualMatch[] {
  return comparePairs(input)
    .filter((pair) => pair.forMe.passed && pair.forThem.passed)
    .map((pair) => {
      const partner = input.users.find((user) => user.id === pair.theirs.ownerId);
      const name = firstName(partner);

      return {
        mine: pair.mine,
        theirs: pair.theirs,
        partner,
        score: pair.forMe.score + pair.forThem.score,
        sentence:
          `${name}'s ${pair.theirs.title} fits your wish (${pair.forMe.facts.join(", ")}), ` +
          `and your ${pair.mine.title} fits ${name}'s (${pair.forThem.facts.join(", ")}).`,
        openRequest: findLink(input.requests, pair.mine.id, pair.theirs.id),
      };
    })
    .sort(
      (a, b) =>
        b.score - a.score || b.theirs.createdAt.localeCompare(a.theirs.createdAt),
    );
}

//exactly one required preference failed on one side: worth showing, but never offered as a match
export function findNearMisses(input: MatchInput): NearMiss[] {
  const pairs = comparePairs(input);
  //a garment that already makes a real match with another of your listings is not a near miss
  const seen = new Set(
    pairs.filter((pair) => pair.forMe.passed && pair.forThem.passed).map((pair) => pair.theirs.id),
  );
  const misses: NearMiss[] = [];

  for (const pair of pairs) {
    const total = pair.forMe.misses.length + pair.forThem.misses.length;
    if (total !== 1 || seen.has(pair.theirs.id)) continue;

    const partner = input.users.find((user) => user.id === pair.theirs.ownerId);
    const name = firstName(partner);

    const sentence =
      pair.forMe.misses.length === 1
        ? `${name}'s ${pair.theirs.title} is ${pair.forMe.misses[0]}, so it is not a match.`
        : `Your ${pair.mine.title} is ${pair.forThem.misses[0]} for ${name}'s wish, so it is not a match.`;

    seen.add(pair.theirs.id);
    misses.push({ mine: pair.mine, theirs: pair.theirs, partner, sentence });
  }

  return misses;
}
