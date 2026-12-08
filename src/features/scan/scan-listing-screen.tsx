import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Image, ScrollView, Text, TextInput, View } from "react-native";

import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choice-group";
import { Notice } from "@/components/ui/notice";
import { categoryOptions, colourOptions } from "@/data/listings";
import { getErrorMessage, isConnectionError } from "@/lib/errors";
import { pickPhoto, type PhotoChoice } from "@/lib/photos";
import { useApp } from "@/state/app-context";
import { colors } from "@/theme/tokens";
import { buildDraft, type ListingDraft } from "./draft-rules";
import { readGarmentPhoto } from "./scan-api";

type Step = "photo" | "reading" | "review" | "failed";

const NOT_SURE = "Not sure";

export default function ScanListingScreen() {
  const { setPendingDraft } = useApp();
  const [garment, setGarment] = useState<PhotoChoice | null>(null);
  const [label, setLabel] = useState<PhotoChoice | null>(null);
  const [step, setStep] = useState<Step>("photo");
  const [draft, setDraft] = useState<ListingDraft | null>(null);
  const [message, setMessage] = useState("");

  async function choose(target: "garment" | "label", source: "camera" | "library") {
    const result = await pickPhoto(source);
    if (result.error) setMessage(result.error);
    if (result.photo) {
      setMessage("");
      if (target === "garment") setGarment(result.photo);
      else setLabel(result.photo);
    }
  }

  async function read() {
    if (!garment?.base64) return;
    setStep("reading");
    setMessage("");

    try {
      const garmentReading = await readGarmentPhoto(garment.base64, "garment");
      //the label photo is optional and only used for the size
      const labelReading = label?.base64 ? await readGarmentPhoto(label.base64, "label").catch(() => null) : null;

      setDraft(buildDraft(garment, garmentReading, labelReading?.text ?? null));
      setStep("review");
    } catch (error) {
      setMessage(
        isConnectionError(error)
          ? "No connection, so we could not read the photo."
          : `We could not read the photo (${getErrorMessage(error)}).`,
      );
      setStep("failed");
    }
  }

  //every suggestion goes into the normal Create listing form, where the seller finishes and publishes
  function continueToForm(withDraft: ListingDraft | null) {
    if (!garment) return;
    setPendingDraft(withDraft ?? { photoUri: garment.uri, photoBase64: garment.base64, suggested: [] });
    router.replace("/create");
  }

  function update(changes: Partial<ListingDraft>, field: "title" | "category" | "colour") {
    if (!draft) return;
    //once the seller changes a field it is theirs, not a suggestion
    setDraft({ ...draft, ...changes, suggested: draft.suggested.filter((item) => item !== field) });
  }

  return (
    <ScrollView
      className="flex-1 bg-green-50"
      contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
    >
      <Text className="text-gray-700">
        Take a clear photo of the whole garment on a plain background. A photo of the size label is optional.
      </Text>

      <View className="gap-2 rounded-2xl bg-white p-4">
        <Text className="text-lg font-semibold text-green-900">1. The garment</Text>
        {garment ? (
          <Image source={{ uri: garment.uri }} style={{ width: "100%", aspectRatio: 4 / 3 }} className="rounded-xl" />
        ) : null}
        <View className="flex-row gap-2">
          <View className="flex-1">
            <Button label={garment ? "Retake" : "Take photo"} onPress={() => choose("garment", "camera")} />
          </View>
          <View className="flex-1">
            <Button label="Gallery" variant="secondary" onPress={() => choose("garment", "library")} />
          </View>
        </View>
      </View>

      <View className="gap-2 rounded-2xl bg-white p-4">
        <Text className="text-lg font-semibold text-green-900">2. The size label (optional)</Text>
        {label ? (
          <Image source={{ uri: label.uri }} style={{ width: "100%", aspectRatio: 4 / 3 }} className="rounded-xl" />
        ) : null}
        <Button label={label ? "Retake label" : "Photograph the label"} variant="secondary" onPress={() => choose("label", "camera")} />
      </View>

      {message && step !== "failed" ? (
        <Text accessibilityRole="alert" className="text-red-700">
          {message}
        </Text>
      ) : null}

      {step === "photo" ? (
        <Button label="Suggest the details" disabled={!garment} onPress={read} />
      ) : null}

      {step === "reading" ? (
        <View className="items-center gap-2 p-4">
          <ActivityIndicator color={colors.primary} />
          <Text>Reading the photo…</Text>
        </View>
      ) : null}

      {step === "failed" ? (
        <View className="gap-3">
          <Notice
            tone="error"
            title="No suggestions this time"
            message={`${message} Your photo is kept. You can fill in the details yourself.`}
          />
          <Button label="Continue with this photo" onPress={() => continueToForm(null)} />
          <Button label="Try again" variant="secondary" onPress={read} />
        </View>
      ) : null}

      {step === "review" && draft ? (
        <View className="gap-4 rounded-2xl bg-white p-4">
          <Text className="text-lg font-semibold text-green-900">Check the suggestions</Text>
          <Text className="text-sm text-gray-700">
            We only suggest what the photo shows. Condition, price and listing type are up to you in the next step.
          </Text>

          <Text className="font-semibold text-green-900">Title</Text>
          <TextInput
            accessibilityLabel="Suggested title"
            placeholder="Name the garment"
            value={draft.title ?? ""}
            onChangeText={(text) => update({ title: text }, "title")}
            className="rounded-xl border border-green-200 bg-white p-3"
          />

          <ChoiceGroup
            label="Category"
            options={[NOT_SURE, ...categoryOptions]}
            value={draft.category ?? NOT_SURE}
            onChange={(value) => update({ category: value === NOT_SURE ? undefined : value }, "category")}
          />

          <ChoiceGroup
            label="Colour"
            options={[NOT_SURE, ...colourOptions]}
            value={draft.colour ?? NOT_SURE}
            onChange={(value) => update({ colour: value === NOT_SURE ? undefined : value }, "colour")}
          />

          <Text className="text-gray-800">
            {draft.size
              ? `Size ${draft.size}, read from the label.`
              : label
                ? "The label did not show a clear letter size. Choose it in the form."
                : "No label photo, so choose the size in the form."}
          </Text>

          <Button label="Continue to the listing form" onPress={() => continueToForm(draft)} />
        </View>
      ) : null}
    </ScrollView>
  );
}
