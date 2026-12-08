import type { ClothingRequest } from "../src/data/requests";
import type { SwapWant, Wish } from "../src/data/wishes";
import { findMutualMatches, findNearMisses } from "../src/features/matching/match-rules";
import { areas, makeListing, users } from "../test-fixtures/cairo";

//the demo: George has a hoodie and wants a denim jacket in M near El Shorouk
const hoodie = makeListing({ id: "hoodie", ownerId: "george", title: "Grey hoodie", category: "Tops", size: "M", areaId: "el-shorouk" });
const georgeWish: Wish = {
  id: "w1", ownerId: "george", kind: "Exchange", category: "Outerwear", size: "M", areaId: "el-shorouk", keywords: "denim jacket",
};

//Nour wants a hoodie in M and has just published a jacket in M
const nourJacket = makeListing({
  id: "nour-jacket", ownerId: "nour", title: "Blue denim jacket", category: "Outerwear", size: "M", colour: "Blue", areaId: "madinaty",
  createdAt: "2026-12-08T10:00:00Z",
});
const nourWant: SwapWant = { id: "w2", ownerId: "nour", category: "Tops", size: "M", keywords: "hoodie" };

//the near miss: Karim also wants the hoodie, but his jacket is the wrong size
const karimJacket = makeListing({ id: "karim-jacket", ownerId: "karim", title: "Blue denim jacket", category: "Outerwear", size: "L", areaId: "el-shorouk" });
const karimWant: SwapWant = { id: "w3", ownerId: "karim", category: "Tops", size: "M", keywords: "" };

//a jacket for sale is a different transaction, never a swap match
const salmaJacket = makeListing({ id: "salma-jacket", ownerId: "salma", title: "Denim jacket", category: "Outerwear", size: "M", type: "Sale", price: 450, areaId: "el-shorouk" });
const salmaWant: SwapWant = { id: "w4", ownerId: "salma", category: "Tops", size: "M", keywords: "" };

const input = {
  userId: "george",
  listings: [hoodie, nourJacket, karimJacket, salmaJacket],
  requests: [] as ClothingRequest[],
  myWishes: [georgeWish],
  swapWants: [nourWant, karimWant, salmaWant],
  users,
  areas,
};

describe("findMutualMatches", () => {
  test("George's hoodie and Nour's jacket match, explained with the facts that matched", () => {
    const matches = findMutualMatches(input);

    expect(matches).toHaveLength(1);
    expect(matches[0].mine.id).toBe("hoodie");
    expect(matches[0].theirs.id).toBe("nour-jacket");
    expect(matches[0].sentence).toBe(
      'Nour\'s Blue denim jacket fits your wish (Outerwear, size M, in Madinaty, next to El Shorouk, mentions "denim jacket"), ' +
        'and your Grey hoodie fits Nour\'s (Tops, size M, mentions "hoodie").',
    );
  });

  test("Nour sees the same match from her side", () => {
    const nourWish: Wish = { ...nourWant, kind: "Exchange" };
    const georgeWant: SwapWant = { ...georgeWish };
    const matches = findMutualMatches({ ...input, userId: "nour", myWishes: [nourWish], swapWants: [georgeWant] });

    expect(matches.map((match) => [match.mine.id, match.theirs.id])).toEqual([["nour-jacket", "hoodie"]]);
  });

  test("the match disappears once either garment is reserved", () => {
    const reserved = { ...nourJacket, status: "reserved" as const };
    expect(findMutualMatches({ ...input, listings: [hoodie, reserved, karimJacket] })).toEqual([]);
  });

  test("your own listings never match you", () => {
    const myJacket = { ...nourJacket, id: "my-jacket", ownerId: "george" };
    expect(findMutualMatches({ ...input, listings: [hoodie, myJacket] })).toEqual([]);
  });

  test("an open swap request between the pair is attached, so the card shows Offer sent", () => {
    const offer: ClothingRequest = {
      id: "r1", listingId: "nour-jacket", offeredListingId: "hoodie", requesterId: "george", type: "Exchange", status: "pending",
    };
    expect(findMutualMatches({ ...input, requests: [offer] })[0].openRequest?.id).toBe("r1");
  });
});

describe("findNearMisses", () => {
  test("Karim's jacket in the wrong size stays out and says why", () => {
    const misses = findNearMisses(input);

    expect(misses).toHaveLength(1);
    expect(misses[0].theirs.id).toBe("karim-jacket");
    expect(misses[0].sentence).toBe("Karim's Blue denim jacket is size L, not M, so it is not a match.");
  });

  test("a jacket for sale is neither a match nor a near miss", () => {
    const ids = [...findMutualMatches(input), ...findNearMisses(input)].map((pair) => pair.theirs.id);
    expect(ids).not.toContain("salma-jacket");
  });
});
