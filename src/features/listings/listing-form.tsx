import { useRef, useState } from "react";
import { Image, Text, TextInput, View } from "react-native";

import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choice-group";
import {
  categoryOptions,
  colourOptions,
  conditionOptions,
  sizeOptions,
  typeOptions,
  type Listing,
  type ListingType,
  type NewListing,
} from "@/data/listings";
import { pickPhoto, type PhotoChoice } from "@/lib/photos";
import { useApp } from "@/state/app-context";
import { matchAreaFromText } from "../map/area-rules";
import type { ListingDraft } from "../scan/draft-rules";
import { parsePrice, TITLE_MAX_LENGTH, validateListingForm } from "./listing-rules";

type ListingFormProps = {
  initialListing?: Listing;
  //suggestions from Scan to List; the seller can change every one of them
  draft?: ListingDraft | null;
  submitLabel: string;
  typeLocked?: boolean;
  onSubmit: (input: NewListing) => Promise<string | null>;
};

const NOT_SET = "Not set";

function FromPhoto({ show }: { show: boolean }) {
  if (!show) return null;
  return <Text className="text-xs font-semibold text-indigo-700">From your photo, check it</Text>;
}

export function ListingForm({
  initialListing,
  draft,
  submitLabel,
  typeLocked = false,
  onSubmit,
}: ListingFormProps) {
  const { state } = useApp();
  const me = state.users.find((user) => user.id === state.currentUserId);
  const suggested = draft?.suggested ?? [];

  const [title, setTitle] = useState(initialListing?.title ?? draft?.title ?? "");
  const [description, setDescription] = useState(
    initialListing?.description ?? "",
  );
  const [size, setSize] = useState(initialListing?.size ?? draft?.size ?? "");
  const [category, setCategory] = useState(initialListing?.category ?? draft?.category ?? "");
  const [colour, setColour] = useState(initialListing?.colour ?? draft?.colour ?? "");
  //new listings start in the district named in the seller's profile, if any
  const [areaId, setAreaId] = useState(
    initialListing?.areaId ?? (me ? (matchAreaFromText(me.location, state.areas)?.id ?? "") : ""),
  );
  const [condition, setCondition] = useState(initialListing?.condition ?? "");
  const [type, setType] = useState<ListingType>(
    initialListing?.type ?? "Sale",
  );
  const [price, setPrice] = useState(
    initialListing?.price !== undefined ? String(initialListing.price) : "",
  );
  const [photo, setPhoto] = useState<PhotoChoice | null>(
    initialListing
      ? { uri: initialListing.photoUrl }
      : draft
        ? { uri: draft.photoUri, base64: draft.photoBase64 }
        : null,
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const titleRef = useRef<TextInput>(null);
  const descriptionRef = useRef<TextInput>(null);
  const priceRef = useRef<TextInput>(null);

  function changeType(value: string) {
    if (typeLocked) return;
    setType(value as ListingType);
  }

  async function choosePhoto(source: "camera" | "library") {
    const result = await pickPhoto(source);

    if (result.error) setError(result.error);
    if (result.photo) {
      setPhoto(result.photo);
      setError("");
    }
  }

  async function submit() {
    const problem = validateListingForm({
      title,
      description,
      size,
      category,
      condition,
      type,
      price,
      hasPhoto: photo !== null,
    });

    //the area places the garment on the map; it is a district, never an address
    if (!problem && !areaId) {
      setError("Choose the area where you can hand it over.");
      return;
    }

    if (problem) {
      setError(problem.message);
      if (problem.field === "title") titleRef.current?.focus();
      if (problem.field === "description") descriptionRef.current?.focus();
      if (problem.field === "price") priceRef.current?.focus();
      return;
    }

    setSaving(true);
    setError("");

    const message = await onSubmit({
      title,
      description,
      size,
      category,
      condition,
      type,
      price: type === "Sale" ? (parsePrice(price) ?? undefined) : undefined,
      photo: photo as PhotoChoice,
      areaId,
      colour: colour || undefined,
    });

    setSaving(false);
    if (message) setError(message);
  }

  return (
    <View className="gap-4">
      {photo ? (
        <Image
          testID="listing-photo-preview"
          source={{ uri: photo.uri }}
          accessibilityLabel="Selected photo of the item"
          resizeMode="cover"
          style={{ width: "100%", height: 200 }}
          className="rounded-2xl"
        />
      ) : (
        <View className="h-40 items-center justify-center rounded-2xl border border-dashed border-green-900 bg-white">
          <Text className="text-green-900">No photo yet</Text>
        </View>
      )}

      <View className="gap-2">
        <Text className="font-semibold text-green-900">Photo</Text>
        <Text>Take a clear photo of the item or choose one from your gallery.</Text>

        <View className="flex-row flex-wrap gap-2">
          <Button
            label="Take photo"
            variant="secondary"
            onPress={() => choosePhoto("camera")}
          />
          <Button
            label="Choose from gallery"
            variant="secondary"
            onPress={() => choosePhoto("library")}
          />
        </View>
      </View>

      <Text className="font-semibold text-green-900">Title</Text>
      <FromPhoto show={suggested.includes("title")} />
      <TextInput
        ref={titleRef}
        testID="listing-title"
        accessibilityLabel="Title"
        placeholder="For example: Linen shirt"
        maxLength={TITLE_MAX_LENGTH}
        value={title}
        onChangeText={setTitle}
        className="rounded-xl border border-green-200 bg-white p-3"
      />

      <Text className="font-semibold text-green-900">Description</Text>
      <TextInput
        ref={descriptionRef}
        testID="listing-description"
        accessibilityLabel="Description"
        placeholder="Describe the item, its fit and any wear"
        value={description}
        onChangeText={setDescription}
        multiline
        className="min-h-20 rounded-xl border border-green-200 bg-white p-3"
      />

      <FromPhoto show={suggested.includes("size")} />
      <ChoiceGroup
        label="Size"
        options={sizeOptions}
        value={size}
        onChange={setSize}
      />

      <FromPhoto show={suggested.includes("category")} />
      <ChoiceGroup
        label="Category"
        options={categoryOptions}
        value={category}
        onChange={setCategory}
      />

      <FromPhoto show={suggested.includes("colour")} />
      <ChoiceGroup
        label="Colour (optional)"
        options={[NOT_SET, ...colourOptions]}
        value={colour || NOT_SET}
        onChange={(value) => setColour(value === NOT_SET ? "" : value)}
      />

      <ChoiceGroup
        label="Area for the handover"
        options={state.areas.map((area) => area.name)}
        value={state.areas.find((area) => area.id === areaId)?.name ?? ""}
        onChange={(value) => setAreaId(state.areas.find((area) => area.name === value)?.id ?? "")}
      />
      <Text className="text-sm text-gray-700">
        Only the district is shown on the map. You agree the exact public meeting point later.
      </Text>

      <ChoiceGroup
        label="Condition"
        options={conditionOptions}
        value={condition}
        onChange={setCondition}
      />

      <ChoiceGroup
        label="Listing type"
        options={typeLocked ? [type] : typeOptions}
        value={type}
        onChange={changeType}
      />

      {typeLocked ? (
        <Text>
          The listing type cannot change because this listing already has
          requests.
        </Text>
      ) : null}

      {type === "Sale" ? (
        <>
          <Text className="font-semibold text-green-900">Price (EGP)</Text>
          <TextInput
            ref={priceRef}
            testID="listing-price"
            accessibilityLabel="Price in EGP"
            placeholder="For example: 250"
            keyboardType="decimal-pad"
            value={price}
            onChangeText={setPrice}
            className="rounded-xl border border-green-200 bg-white p-3"
          />
        </>
      ) : null}

      {error ? (
        <Text testID="listing-form-error" accessibilityRole="alert" className="text-red-700">
          {error}
        </Text>
      ) : null}

      <Button
        label={saving ? "Saving…" : submitLabel}
        disabled={saving}
        onPress={submit}
      />
    </View>
  );
}
