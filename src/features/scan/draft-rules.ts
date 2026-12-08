import { colourOptions } from "@/data/listings";

//what the describe-garment server function returns from Google Cloud Vision
export type VisionLabel = { description: string; score: number };
export type VisionColour = { red: number; green: number; blue: number; score: number; pixelFraction: number };
export type GarmentReading = { labels: VisionLabel[]; colours: VisionColour[]; text: string };

//suggestions for the listing form. anything we are not sure about stays undefined for the seller.
export type ListingDraft = {
  photoUri: string;
  photoBase64?: string;
  title?: string;
  category?: string;
  colour?: string;
  size?: string;
  //the fields that came from the photo, so the form can tag them
  suggested: ("title" | "category" | "colour" | "size")[];
};

//labels below this score are ignored
export const LABEL_THRESHOLD = 0.7;

//vision label -> the garment word in the title and our category
const garmentWords: { label: string; noun: string; category: string }[] = [
  { label: "jeans", noun: "jeans", category: "Bottoms" },
  { label: "hoodie", noun: "hoodie", category: "Tops" },
  { label: "sweatshirt", noun: "sweatshirt", category: "Tops" },
  { label: "jacket", noun: "jacket", category: "Outerwear" },
  { label: "coat", noun: "coat", category: "Outerwear" },
  { label: "overcoat", noun: "coat", category: "Outerwear" },
  { label: "blazer", noun: "blazer", category: "Outerwear" },
  { label: "parka", noun: "parka", category: "Outerwear" },
  { label: "windbreaker", noun: "jacket", category: "Outerwear" },
  { label: "dress", noun: "dress", category: "Dresses" },
  { label: "day dress", noun: "dress", category: "Dresses" },
  { label: "gown", noun: "dress", category: "Dresses" },
  { label: "skirt", noun: "skirt", category: "Bottoms" },
  { label: "trousers", noun: "trousers", category: "Bottoms" },
  { label: "shorts", noun: "shorts", category: "Bottoms" },
  { label: "sweater", noun: "sweater", category: "Tops" },
  { label: "cardigan", noun: "cardigan", category: "Tops" },
  { label: "blouse", noun: "blouse", category: "Tops" },
  { label: "polo shirt", noun: "polo shirt", category: "Tops" },
  { label: "t-shirt", noun: "T-shirt", category: "Tops" },
  { label: "dress shirt", noun: "shirt", category: "Tops" },
  { label: "shirt", noun: "shirt", category: "Tops" },
  { label: "scarf", noun: "scarf", category: "Other" },
  { label: "hat", noun: "hat", category: "Other" },
];

const materials = ["denim", "leather", "wool", "linen", "corduroy", "knit", "suede"];

//the most specific garment word the photo supports, checked in the order above
export function readGarment(labels: VisionLabel[]) {
  const confident = labels
    .filter((label) => label.score >= LABEL_THRESHOLD)
    .map((label) => label.description.toLowerCase());

  const garment = garmentWords.find((word) => confident.includes(word.label));
  const material = materials.find((word) => confident.includes(word));

  return { noun: garment?.noun, category: garment?.category, material };
}

const referenceColours: Record<string, [number, number, number]> = {
  Black: [25, 25, 25],
  White: [240, 240, 240],
  Grey: [128, 128, 128],
  Navy: [30, 40, 90],
  Blue: [60, 110, 180],
  Green: [60, 130, 70],
  Red: [190, 40, 40],
  Pink: [230, 150, 180],
  Purple: [120, 60, 150],
  Yellow: [230, 210, 60],
  Orange: [230, 130, 40],
  Brown: [110, 70, 40],
  Beige: [215, 195, 160],
};

//the closest of our colour names to an rgb value
export function rgbToColourName(red: number, green: number, blue: number) {
  let bestName = colourOptions[0];
  let bestDistance = Infinity;

  for (const name of colourOptions) {
    const [r, g, b] = referenceColours[name];
    const distance = (red - r) ** 2 + (green - g) ** 2 + (blue - b) ** 2;
    if (distance < bestDistance) {
      bestDistance = distance;
      bestName = name;
    }
  }

  return bestName;
}

//the colour covering most of the photo. the seller confirms it, since a background can win.
export function readMainColour(colours: VisionColour[]) {
  const main = [...colours].sort((a, b) => b.pixelFraction - a.pixelFraction)[0];
  return main ? rgbToColourName(main.red, main.green, main.blue) : undefined;
}

const sizeWords = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "XXXL"];

function toOurSize(word: string) {
  if (word === "2XL" || word === "XXXL") return "XXL";
  if (word === "XXS") return "XS";
  return word;
}

//reads a letter size from a label photo. numbers like 38 or 42 are left for the seller,
//and so is a label that lists several sizes without saying which one.
export function sizeFromText(text: string): string | undefined {
  const upper = text.toUpperCase();
  const afterKeyword = upper.match(/(?:SIZE|TAILLE|TALLA|GR[OÖ]SSE|المقاس)\s*[:.]?\s*(XXS|XS|S|M|L|XL|XXL|2XL|XXXL)\b/);
  if (afterKeyword) return toOurSize(afterKeyword[1]);

  const found = new Set(
    (upper.match(/\b(XXS|XS|S|M|L|XL|XXL|2XL|XXXL)\b/g) ?? []).filter((word) => sizeWords.includes(word)),
  );

  return found.size === 1 ? toOurSize([...found][0]) : undefined;
}

function capitalise(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

//builds the draft from the garment photo and, if taken, the label photo
export function buildDraft(
  photo: { uri: string; base64?: string },
  garment: GarmentReading | null,
  labelText: string | null,
): ListingDraft {
  const draft: ListingDraft = { photoUri: photo.uri, photoBase64: photo.base64, suggested: [] };

  if (garment) {
    const { noun, category, material } = readGarment(garment.labels);
    const colour = readMainColour(garment.colours);

    if (category) {
      draft.category = category;
      draft.suggested.push("category");
    }

    if (colour) {
      draft.colour = colour;
      draft.suggested.push("colour");
    }

    //only name the garment if the photo told us what it is
    if (noun) {
      const words = [colour, noun === "jeans" ? undefined : material, noun].filter(Boolean);
      draft.title = capitalise(words.join(" ").toLowerCase().replace("t-shirt", "T-shirt"));
      draft.suggested.push("title");
    }
  }

  if (labelText) {
    const size = sizeFromText(labelText);
    if (size) {
      draft.size = size;
      draft.suggested.push("size");
    }
  }

  return draft;
}
