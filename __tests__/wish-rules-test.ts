import type { Wish } from "../src/data/wishes";
import {
  checkWish,
  describeWish,
  findWishMatches,
  validateWish,
  type WishFormValues,
} from "../src/features/wishlist/wish-rules";
import { areas, makeListing, users } from "../test-fixtures/cairo";

const form: WishFormValues = {
  kind: "Sale", category: "Outerwear", size: "M", colour: "Black", areaId: "el-shorouk", keywords: "jacket", maxPrice: "700",
};

const buyWish: Wish = {
  id: "w", ownerId: "george", kind: "Sale", category: "Outerwear", size: "M", colour: "Black", areaId: "el-shorouk", keywords: "jacket", maxPrice: 700,
};

describe("validateWish", () => {
  test("a purchase wish keeps its budget", () => {
    expect(validateWish(form)).toEqual({ wish: expect.objectContaining({ kind: "Sale", maxPrice: 700 }) });
  });

  test("a swap wish drops any budget, so a swap is never priced", () => {
    const result = validateWish({ ...form, kind: "Exchange" });
    expect("wish" in result && result.wish.maxPrice).toBeUndefined();
  });

  test("a wish needs a category or words", () => {
    expect(validateWish({ ...form, category: "", keywords: " " })).toEqual({
      error: "Choose a category or type what you are looking for.",
    });
  });

  test("a budget must be a positive number", () => {
    expect(validateWish({ ...form, maxPrice: "0" })).toEqual({
      error: "Enter a budget above 0 EGP, or leave it empty.",
    });
  });
});

describe("checkWish", () => {
  const coat = makeListing({
    ownerId: "nour", title: "Black wool jacket", category: "Outerwear", size: "M", colour: "Black", type: "Sale", price: 650, areaId: "el-shorouk",
  });

  test("a black jacket in M for EGP 650 in El Shorouk fits", () => {
    const check = checkWish(coat, buyWish, users[1], areas);
    expect(check.passed).toBe(true);
    expect(check.facts).toEqual([
      "Outerwear", "size M", "in El Shorouk", "EGP 650, within your EGP 700", "Black", 'mentions "jacket"',
    ]);
  });

  test("over budget fails and says by how much", () => {
    const check = checkWish({ ...coat, price: 900 }, buyWish, users[1], areas);
    expect(check.misses).toEqual(["EGP 900, over your EGP 700"]);
  });

  test("an exchange-only jacket never meets a purchase wish", () => {
    const check = checkWish({ ...coat, type: "Exchange", price: undefined }, buyWish, users[1], areas);
    expect(check.passed).toBe(false);
    expect(check.wrongType).toBe(true);
  });

  test("a listing with no known area fails an area wish", () => {
    const check = checkWish({ ...coat, areaId: undefined, ownerId: "salma" }, buyWish, users[3], areas);
    expect(check.misses).toEqual(["has no area, and you want El Shorouk"]);
  });

  test("colour only ranks, it never excludes", () => {
    expect(checkWish({ ...coat, colour: "Navy" }, buyWish, users[1], areas).passed).toBe(true);
  });
});

describe("findWishMatches and describeWish", () => {
  test("skips your own and unavailable listings", () => {
    const mine = makeListing({ id: "a", ownerId: "george", category: "Outerwear", type: "Sale", price: 100, areaId: "el-shorouk" });
    const reserved = makeListing({ id: "b", status: "reserved", category: "Outerwear", type: "Sale", price: 100, areaId: "el-shorouk" });
    expect(findWishMatches(buyWish, [mine, reserved], users, areas, "george")).toEqual([]);
  });

  test("reads as one line", () => {
    expect(describeWish(buyWish, areas)).toBe('Buy · Black · Outerwear · M · "jacket" · near El Shorouk · up to EGP 700');
  });
});
