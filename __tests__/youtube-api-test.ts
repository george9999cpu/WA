import {
  buildSearchQuery,
  buildSearchUrl,
  searchStyleVideos,
  toStyleVideos,
} from "../src/features/listings/youtube-api";

const shirt = { title: "Linen shirt", category: "Tops" };

//a shortened answer in the shape the youtube data api sends
const searchAnswer = {
  items: [
    {
      id: { videoId: "abc123" },
      snippet: {
        title: "3 ways to style a linen shirt &amp; stay cool",
        channelTitle: "Style Lab",
        thumbnails: { medium: { url: "https://i.ytimg.com/vi/abc123/mqdefault.jpg" } },
      },
    },
    {
      id: {},
      snippet: { title: "A channel, not a video", channelTitle: "x", thumbnails: {} },
    },
  ],
};

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("building the request", () => {
  test("the query uses the item title and category", () => {
    expect(buildSearchQuery(shirt)).toBe("how to style Linen shirt tops");
  });

  test("the url asks for safe videos and carries the key", () => {
    const url = new URL(buildSearchUrl("how to style jeans", "test-key", 3));

    expect(url.origin + url.pathname).toBe("https://www.googleapis.com/youtube/v3/search");
    expect(url.searchParams.get("q")).toBe("how to style jeans");
    expect(url.searchParams.get("type")).toBe("video");
    expect(url.searchParams.get("safeSearch")).toBe("strict");
    expect(url.searchParams.get("maxResults")).toBe("3");
    expect(url.searchParams.get("key")).toBe("test-key");
  });
});

describe("toStyleVideos", () => {
  test("keeps only videos and decodes the titles", () => {
    expect(toStyleVideos(searchAnswer)).toEqual([
      {
        id: "abc123",
        title: "3 ways to style a linen shirt & stay cool",
        channel: "Style Lab",
        thumbnailUrl: "https://i.ytimg.com/vi/abc123/mqdefault.jpg",
      },
    ]);
  });
});

describe("searchStyleVideos", () => {
  test("returns the videos when youtube answers", async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => searchAnswer,
    }) as jest.Mock;

    const result = await searchStyleVideos(shirt, "test-key");

    expect(result.videos).toHaveLength(1);
    expect(result.error).toBeUndefined();
  });

  test("explains a 403 answer, for example when the quota is used up", async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({ ok: false, status: 403 }) as jest.Mock;

    const result = await searchStyleVideos(shirt, "test-key");

    expect(result.error).toBe("Styling videos are unavailable right now. Try again later.");
  });

  test("shows the status of other server errors", async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({ ok: false, status: 500 }) as jest.Mock;

    const result = await searchStyleVideos(shirt, "test-key");

    expect(result.error).toBe("Could not load videos (error 500).");
  });

  test("handles no connection at all", async () => {
    globalThis.fetch = jest.fn().mockRejectedValue(new TypeError("Network request failed")) as jest.Mock;

    const result = await searchStyleVideos(shirt, "test-key");

    expect(result.error).toBe("No connection. Videos could not be loaded.");
  });

  test("does not call youtube without an api key", async () => {
    globalThis.fetch = jest.fn() as jest.Mock;

    const result = await searchStyleVideos(shirt, "");

    expect(globalThis.fetch).not.toHaveBeenCalled();
    expect(result.error).toBe("Styling videos are not set up in this build.");
  });
});
