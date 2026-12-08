import { router } from "expo-router";
import { useRef, useState } from "react";
import { ScrollView, Text, TextInput, View } from "react-native";

import { Button } from "@/components/ui/button";
import { pickPhoto, type PhotoChoice } from "@/lib/photos";
import { useApp } from "@/state/app-context";
import { Avatar } from "./avatar";
import { OutlineButton } from "./outline-button";

const BIO_MAX_LENGTH = 120;

export default function EditProfileScreen() {
  const { state } = useApp();
  const user = state.users.find((item) => item.id === state.currentUserId);

  if (!user) {
    return (
      <View className="flex-1 bg-green-50 p-5">
        <Text>Profile not found.</Text>
      </View>
    );
  }

  return (
    <ProfileForm
      key={user.id}
      initialName={user.name}
      initialLocation={user.location}
      initialBio={user.bio}
      initialAvatarUrl={user.avatarUrl}
    />
  );
}

type ProfileFormProps = {
  initialName: string;
  initialLocation: string;
  initialBio: string;
  initialAvatarUrl: string | null;
};

function ProfileForm({
  initialName,
  initialLocation,
  initialBio,
  initialAvatarUrl,
}: ProfileFormProps) {
  const { updateProfile } = useApp();
  const [name, setName] = useState(initialName);
  const [location, setLocation] = useState(initialLocation);
  const [bio, setBio] = useState(initialBio);
  const [photo, setPhoto] = useState<PhotoChoice | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const nameRef = useRef<TextInput>(null);
  const locationRef = useRef<TextInput>(null);

  async function choosePhoto(source: "camera" | "library") {
    const result = await pickPhoto(source);

    if (result.error) setError(result.error);
    if (result.photo) {
      setPhoto(result.photo);
      setError("");
    }
  }

  async function save() {
    if (!name.trim()) {
      setError("Name is required.");
      nameRef.current?.focus();
      return;
    }

    if (!location.trim()) {
      setError("Location is required.");
      locationRef.current?.focus();
      return;
    }

    setSaving(true);
    setError("");
    const message = await updateProfile({ name, location, bio, photo });
    setSaving(false);

    if (message) {
      setError(message);
      return;
    }

    router.back();
  }

  return (
    <ScrollView
      className="flex-1 bg-green-50"
      contentContainerStyle={{ padding: 20, gap: 16 }}
      keyboardShouldPersistTaps="handled"
    >
      <View className="items-center gap-2 rounded-2xl bg-white p-5">
        <Avatar
          name={name}
          photoUri={photo?.uri ?? initialAvatarUrl}
          size={96}
        />
        <View className="flex-row flex-wrap justify-center gap-2">
          <OutlineButton label="Take photo" onPress={() => choosePhoto("camera")} />
          <OutlineButton
            label="Choose from gallery"
            onPress={() => choosePhoto("library")}
          />
        </View>
      </View>

      <View className="gap-2">
        <Text className="font-semibold text-green-900">Name</Text>
        <TextInput
          ref={nameRef}
          testID="profile-name"
          accessibilityLabel="Name"
          placeholder="Your name"
          value={name}
          onChangeText={setName}
          className="rounded-xl border border-green-200 bg-white p-3"
        />
      </View>

      <View className="gap-2">
        <Text className="font-semibold text-green-900">Location</Text>
        <TextInput
          ref={locationRef}
          testID="profile-location"
          accessibilityLabel="Location"
          placeholder="City"
          value={location}
          onChangeText={setLocation}
          className="rounded-xl border border-green-200 bg-white p-3"
        />
      </View>

      <View className="gap-2">
        <Text className="font-semibold text-green-900">Bio</Text>
        <TextInput
          accessibilityLabel="Bio"
          placeholder="Tell others a little about yourself"
          value={bio}
          onChangeText={setBio}
          multiline
          maxLength={BIO_MAX_LENGTH}
          className="rounded-xl border border-green-200 bg-white p-3"
        />
        <Text className="text-right text-sm">
          {bio.length}/{BIO_MAX_LENGTH}
        </Text>
      </View>

      {error ? (
        <Text testID="profile-error" accessibilityRole="alert" className="text-red-700">
          {error}
        </Text>
      ) : null}

      <Button
        label={saving ? "Saving…" : "Save profile"}
        disabled={saving}
        onPress={save}
      />
      <OutlineButton label="Cancel" onPress={() => router.back()} />
    </ScrollView>
  );
}
