import { formatEGP, priceLabel } from "../src/lib/format";

describe("formatEGP and priceLabel", () => {
  test("groups thousands and keeps real decimals", () => {
    expect(formatEGP(1250)).toBe("EGP 1,250");
    expect(formatEGP(99.5)).toBe("EGP 99.50");
  });

  test("a swap or donation never shows a price", () => {
    expect(priceLabel({ type: "Sale", price: 650 })).toBe("EGP 650");
    expect(priceLabel({ type: "Exchange" })).toBe("Swap only");
    expect(priceLabel({ type: "Donation" })).toBe("Free");
  });
});
