import {
  buildDraft,
  readGarment,
  rgbToColourName,
  sizeFromText,
} from "../src/features/scan/draft-rules";

describe("readGarment", () => {
  test("a confident jacket label gives Outerwear and the denim material", () => {
    expect(
      readGarment([
        { description: "Jacket", score: 0.93 },
        { description: "Denim", score: 0.88 },
        { description: "Sleeve", score: 0.86 },
      ]),
    ).toEqual({ noun: "jacket", category: "Outerwear", material: "denim" });
  });

  test("weak labels suggest nothing", () => {
    expect(readGarment([{ description: "Jacket", score: 0.4 }])).toEqual({
      noun: undefined, category: undefined, material: undefined,
    });
  });
});

describe("rgbToColourName", () => {
  test.each([
    [70, 110, 170, "Blue"],
    [20, 22, 25, "Black"],
    [135, 135, 140, "Grey"],
    [220, 200, 165, "Beige"],
  ])("rgb(%i, %i, %i) is %s", (r, g, b, name) => {
    expect(rgbToColourName(r, g, b)).toBe(name);
  });
});

describe("sizeFromText", () => {
  test.each([
    ["SIZE: M\n100% COTTON", "M"],
    ["TAILLE L  MADE IN EGYPT", "L"],
    ["XL\nWASH AT 30", "XL"],
    ["2XL", "XXL"],
  ])("reads %j as %s", (text, size) => {
    expect(sizeFromText(text)).toBe(size);
  });

  test.each(["EU 42 / US 32", "S M L XL", ""])("leaves %j blank", (text) => {
    expect(sizeFromText(text)).toBeUndefined();
  });
});

describe("buildDraft", () => {
  const photo = { uri: "file://jacket.jpg" };

  test("the demo jacket becomes a draft with a title, category, colour and size", () => {
    const draft = buildDraft(
      photo,
      {
        labels: [
          { description: "Jacket", score: 0.95 },
          { description: "Denim", score: 0.9 },
        ],
        colours: [
          { red: 66, green: 105, blue: 160, score: 0.4, pixelFraction: 0.5 },
          { red: 240, green: 240, blue: 240, score: 0.2, pixelFraction: 0.2 },
        ],
        text: "",
      },
      "SIZE M",
    );

    expect(draft).toMatchObject({
      title: "Blue denim jacket",
      category: "Outerwear",
      colour: "Blue",
      size: "M",
      suggested: ["category", "colour", "title", "size"],
    });
  });

  test("a failed reading keeps the photo and suggests nothing", () => {
    expect(buildDraft(photo, null, null)).toEqual({ photoUri: "file://jacket.jpg", photoBase64: undefined, suggested: [] });
  });
});
