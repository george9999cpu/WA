import { findMutualMatches } from "../src/features/matching/match-rules";
import { areas, makeListing, users } from "../test-fixtures/cairo";

//the exact starting data from supabase/seed/demo.sql
const hoodie = makeListing({
  id: "hoodie",
  ownerId: "george",
  title: "Grey hoodie",
  category: "Tops",
  size: "M",
  type: "Exchange",
  areaId: "el-shorouk",
  colour: "Grey",
});

const jacket = makeListing({
  id: "jacket",
  ownerId: "nour",
  title: "Blue denim jacket",
  description: "Classic denim jacket.",
  category: "Outerwear",
  size: "M",
  type: "Exchange",
  areaId: "madinaty",
  colour: "Blue",
});

const georgeWish = {
  id: "w1",
  ownerId: "george",
  kind: "Exchange" as const,
  category: "Outerwear",
  size: "M",
  areaId: "el-shorouk",
  keywords: "denim jacket",
};

const nourWant = { id: "w2", ownerId: "nour", category: "Tops", size: "M", keywords: "hoodie" };

function matchesFor(listings: typeof hoodie[]) {
  return findMutualMatches({
    userId: "george",
    listings,
    requests: [],
    myWishes: [georgeWish],
    swapWants: [nourWant],
    users,
    areas,
  });
}

describe("two-phone demo data", () => {
  it("has no match before the jacket is published", () => {
    expect(matchesFor([hoodie])).toHaveLength(0);
  });

  it("matches the hoodie with the newly published jacket", () => {
    const matches = matchesFor([hoodie, jacket]);

    expect(matches).toHaveLength(1);
    expect(matches[0].mine.id).toBe("hoodie");
    expect(matches[0].theirs.id).toBe("jacket");
    expect(matches[0].sentence).toContain("Nour's Blue denim jacket fits your wish");
  });

  it("does not match a jacket in the wrong size", () => {
    expect(matchesFor([hoodie, { ...jacket, size: "L" }])).toHaveLength(0);
  });
});
