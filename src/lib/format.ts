import type { Listing } from "@/data/listings";

//1250 -> "EGP 1,250", 99.5 -> "EGP 99.50"
export function formatEGP(amount: number) {
  const text = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  const [whole, decimals] = text.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `EGP ${grouped}${decimals ? `.${decimals}` : ""}`;
}

//what a listing costs, in words: a swap or donation never shows a price
export function priceLabel(listing: Pick<Listing, "type" | "price">) {
  if (listing.type === "Sale") {
    return listing.price !== undefined ? formatEGP(listing.price) : "Price missing";
  }
  if (listing.type === "Exchange") return "Swap only";
  return "Free";
}

//"Thu 11 Dec, 5:00 pm" in the phone's time zone, which is Cairo for our users
export function formatMeetTime(iso: string) {
  const date = new Date(iso);
  const day = date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  const time = date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
  return `${day}, ${time.toLowerCase()}`;
}
