import { decode } from "base64-arraybuffer";
import * as ImagePicker from "expo-image-picker";

import { supabase } from "./supabase";

//a photo is either already online (only uri) or just taken on the phone (uri and base64)
export type PhotoChoice = {
  uri: string;
  base64?: string;
};

type PickResult =
  | { photo: PhotoChoice; error?: undefined }
  | { photo?: undefined; error: string }
  | { photo?: undefined; error?: undefined };

export async function pickPhoto(source: "camera" | "library"): Promise<PickResult> {
  const permission =
    source === "camera"
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (!permission.granted) {
    return {
      error:
        source === "camera"
          ? "Camera access is off. Allow it in your phone settings to take a photo."
          : "Photo access is off. Allow it in your phone settings to choose a photo.",
    };
  }

  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [4, 3],
    //a smaller photo uploads faster on mobile data
    quality: 0.6,
    base64: true,
  };

  try {
    const result =
      source === "camera"
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);

    //the user closed the picker without choosing, which is not an error
    if (result.canceled) return {};

    const asset = result.assets[0];

    if (!asset.base64) {
      return { error: "The photo could not be read. Try another one." };
    }

    return { photo: { uri: asset.uri, base64: asset.base64 } };
  } catch {
    return { error: "The camera could not be opened on this device." };
  }
}

//uploads into the user's own folder, which the storage policies require
export async function uploadPhoto(userId: string, photo: PhotoChoice, name: string) {
  if (!photo.base64) return photo.uri;

  const path = `${userId}/${name}-${Date.now()}.jpg`;

  const { error } = await supabase.storage
    .from("photos")
    .upload(path, decode(photo.base64), { contentType: "image/jpeg" });

  if (error) throw error;

  return supabase.storage.from("photos").getPublicUrl(path).data.publicUrl;
}
