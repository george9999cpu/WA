import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  Text,
  View,
} from "react-native";

import type { Listing } from "@/data/listings";
import { colors } from "@/theme/tokens";
import { searchStyleVideos, videoUrl, type StyleVideo } from "./youtube-api";

type Props = {
  listing: Pick<Listing, "title" | "category">;
};

//youtube videos that show how to style or care for this kind of item
export function StyleVideos({ listing }: Props) {
  const [videos, setVideos] = useState<StyleVideo[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");

  async function load() {
    setStatus("loading");
    const result = await searchStyleVideos(listing);

    if (result.error) {
      setError(result.error);
      setStatus("error");
      return;
    }

    setVideos(result.videos ?? []);
    setStatus("ready");
  }

  useEffect(() => {
    load();
  }, [listing.title, listing.category]);

  async function openVideo(videoId: string) {
    //opens the youtube app when it is installed, otherwise the browser
    try {
      await Linking.openURL(videoUrl(videoId));
    } catch {
      setError("The video could not be opened.");
      setStatus("error");
    }
  }

  return (
    <View testID="style-videos" className="gap-3 rounded-2xl bg-white p-4">
      <Text className="text-lg font-semibold text-green-900">
        Styling ideas from YouTube
      </Text>

      {status === "loading" ? (
        <ActivityIndicator color={colors.primary} />
      ) : null}

      {status === "error" ? (
        <View className="gap-2">
          <Text accessibilityRole="alert" className="text-red-700">
            {error}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={load}
            className="self-start rounded-xl border border-green-900 px-4 py-2 active:opacity-70"
          >
            <Text className="font-semibold text-green-900">Try again</Text>
          </Pressable>
        </View>
      ) : null}

      {status === "ready" && videos.length === 0 ? (
        <Text>No videos found for this item.</Text>
      ) : null}

      {status === "ready"
        ? videos.map((video) => (
            <Pressable
              key={video.id}
              accessibilityRole="link"
              accessibilityLabel={`Watch ${video.title} on YouTube`}
              onPress={() => openVideo(video.id)}
              className="flex-row gap-3 active:opacity-70"
            >
              <Image
                source={{ uri: video.thumbnailUrl }}
                resizeMode="cover"
                style={{ width: 120, height: 68 }}
                className="rounded-lg"
              />
              <View className="flex-1 gap-1">
                <Text numberOfLines={2} className="font-semibold text-green-900">
                  {video.title}
                </Text>
                <Text className="text-sm">{video.channel}</Text>
              </View>
            </Pressable>
          ))
        : null}
    </View>
  );
}
