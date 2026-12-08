import {
  areasInRegion,
  cairoOverview,
  matchAreaFromText,
  placeListing,
  regionForArea,
} from "../src/features/map/area-rules";
import { areas, makeListing, users } from "../test-fixtures/cairo";

describe("matchAreaFromText", () => {
  test.each([
    ["El Shorouk", "el-shorouk"],
    ["el-shorouk city", "el-shorouk"],
    ["الشروق", "el-shorouk"],
    ["Fifth Settlement, New Cairo", "new-cairo"],
    ["Madinaty B2", "madinaty"],
  ])("'%s' is %s", (text, id) => {
    expect(matchAreaFromText(text, areas)?.id).toBe(id);
  });

  test.each(["Cairo", "Egypt", "", "Heliopolis"])("'%s' gets no area, never a guess", (text) => {
    expect(matchAreaFromText(text, areas)).toBeUndefined();
  });
});

describe("placeListing", () => {
  test("a listing's own area wins", () => {
    const listing = makeListing({ ownerId: "george", areaId: "madinaty" });
    expect(placeListing(listing, users[0], areas)).toMatchObject({ area: { id: "madinaty" }, source: "listing" });
  });

  test("an old listing borrows a profile location that names an area", () => {
    const listing = makeListing({ ownerId: "karim" });
    expect(placeListing(listing, users[2], areas)).toMatchObject({ area: { id: "el-shorouk" }, source: "profile" });
  });

  test("an old listing whose owner only wrote Cairo stays off the map", () => {
    const listing = makeListing({ ownerId: "salma" });
    expect(placeListing(listing, users[3], areas)).toBeUndefined();
  });
});

describe("areasInRegion", () => {
  test("the Cairo overview shows all four areas", () => {
    expect(areasInRegion(areas, cairoOverview)).toHaveLength(4);
  });

  test("zoomed on El Shorouk, Nasr City is outside", () => {
    const ids = areasInRegion(areas, regionForArea(areas[0])).map((area) => area.id);
    expect(ids).toContain("el-shorouk");
    expect(ids).not.toContain("nasr-city");
  });
});
