import type { Listing } from "@/data/listings";

export type StyleVideo = {
  id: string;
  title: string;
  channel: string;
  thumbnailUrl: string;
};

export type VideoResult =
  | { videos: StyleVideo[]; error?: undefined }
  | { videos?: undefined; error: string };

type SearchResponse = {
  items?: {
    id: { videoId?: string };
    snippet: {
      title: string;
      channelTitle: string;
      thumbnails: { medium?: { url: string }; default?: { url: string } };
    };
  }[];
};

const SEARCH_URL = "https://www.googleapis.com/youtube/v3/search";

export function buildSearchQuery(listing: Pick<Listing, "title" | "category">) {
  return `how to style ${listing.title.trim()} ${listing.category.toLowerCase()}`;
}

export function buildSearchUrl(query: string, apiKey: string, maxResults = 3) {
  const params = new URLSearchParams({
    part: "snippet",
    type: "video",
    safeSearch: "strict",
    maxResults: String(maxResults),
    q: query,
    key: apiKey,
  });

  return `${SEARCH_URL}?${params.toString()}`;
}

export function toStyleVideos(response: SearchResponse): StyleVideo[] {
  return (response.items ?? [])
    .filter((item) => item.id.videoId)
    .map((item) => ({
      id: item.id.videoId as string,
      title: decodeHtml(item.snippet.title),
      channel: item.snippet.channelTitle,
      thumbnailUrl:
        item.snippet.thumbnails.medium?.url ??
        item.snippet.thumbnails.default?.url ??
        "",
    }));
}

//youtube sends titles with html entities such as &amp; and &#39;
function decodeHtml(text: string) {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

export async function searchStyleVideos(
  listing: Pick<Listing, "title" | "category">,
  apiKey = process.env.EXPO_PUBLIC_YOUTUBE_API_KEY,
): Promise<VideoResult> {
  if (!apiKey) {
    return { error: "Styling videos are not set up in this build." };
  }

  try {
    const res = await fetch(buildSearchUrl(buildSearchQuery(listing), apiKey));

    //the server answered with an error, for example 403 when the daily quota is used up
    if (!res.ok) {
      return {
        error:
          res.status === 403
            ? "Styling videos are unavailable right now. Try again later."
            : `Could not load videos (error ${res.status}).`,
      };
    }

    const data: SearchResponse = await res.json();
    return { videos: toStyleVideos(data) };
  } catch {
    //no answer at all
    return { error: "No connection. Videos could not be loaded." };
  }
}

export function videoUrl(videoId: string) {
  return `https://www.youtube.com/watch?v=${videoId}`;
}
