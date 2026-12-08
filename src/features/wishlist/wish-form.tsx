import { useState } from "react";
import { Text, TextInput, View } from "react-native";

import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choice-group";
import { categoryOptions, colourOptions, sizeOptions, type ListingType } from "@/data/listings";
import type { NewWish, Wish } from "@/data/wishes";
import { useApp } from "@/state/app-context";
import { validateWish } from "./wish-rules";

const kindChoices: Record<string, ListingType> = { Buy: "Sale", Swap: "Exchange", Free: "Donation" };
const kindNames = Object.keys(kindChoices);
const ANY = "Any";

type WishFormProps = {
  initialWish?: Wish;
  onSave: (wish: NewWish) => Promise<string | null>;
  onCancel?: () => void;
};

export function WishForm({ initialWish, onSave, onCancel }: WishFormProps) {
  const { state } = useApp();
  const areaNames = state.areas.map((area) => area.name);

  const [kind, setKind] = useState<ListingType>(initialWish?.kind ?? "Exchange");
  const [category, setCategory] = useState(initialWish?.category ?? "");
  const [size, setSize] = useState(initialWish?.size ?? "");
  const [colour, setColour] = useState(initialWish?.colour ?? "");
  const [areaId, setAreaId] = useState(initialWish?.areaId ?? "");
  const [keywords, setKeywords] = useState(initialWish?.keywords ?? "");
  const [maxPrice, setMaxPrice] = useState(initialWish?.maxPrice !== undefined ? String(initialWish.maxPrice) : "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const kindName = kindNames.find((name) => kindChoices[name] === kind) ?? "Swap";
  const areaName = state.areas.find((area) => area.id === areaId)?.name ?? ANY;

  async function save() {
    const result = validateWish({ kind, category, size, colour, areaId, keywords, maxPrice });

    if ("error" in result) {
      setError(result.error);
      return;
    }

    setSaving(true);
    setError("");
    const message = await onSave(result.wish);
    setSaving(false);
    if (message) setError(message);
  }

  return (
    <View className="gap-4 rounded-2xl bg-white p-4">
      <ChoiceGroup
        label="How do you want it?"
        options={kindNames}
        value={kindName}
        onChange={(value) => setKind(kindChoices[value])}
      />

      <Text className="font-semibold text-green-900">What are you looking for?</Text>
      <TextInput
        accessibilityLabel="What you are looking for"
        placeholder="For example: denim jacket"
        value={keywords}
        onChangeText={setKeywords}
        maxLength={60}
        className="rounded-xl border border-green-200 bg-white p-3"
      />

      <ChoiceGroup label="Category" options={[ANY, ...categoryOptions]} value={category || ANY} onChange={(value) => setCategory(value === ANY ? "" : value)} />
      <ChoiceGroup label="Size" options={[ANY, ...sizeOptions]} value={size || ANY} onChange={(value) => setSize(value === ANY ? "" : value)} />
      <ChoiceGroup label="Colour (helps ranking)" options={[ANY, ...colourOptions]} value={colour || ANY} onChange={(value) => setColour(value === ANY ? "" : value)} />
      <ChoiceGroup
        label="Near"
        options={[ANY, ...areaNames]}
        value={areaName}
        onChange={(value) => setAreaId(state.areas.find((area) => area.name === value)?.id ?? "")}
      />

      {kind === "Sale" ? (
        <>
          <Text className="font-semibold text-green-900">Budget in EGP (optional)</Text>
          <TextInput
            accessibilityLabel="Budget in EGP"
            placeholder="For example: 700"
            keyboardType="decimal-pad"
            value={maxPrice}
            onChangeText={setMaxPrice}
            className="rounded-xl border border-green-200 bg-white p-3"
          />
        </>
      ) : (
        <Text className="text-sm text-gray-700">
          {kind === "Exchange"
            ? "Swaps have no price. We match you with people who want something you have listed for swap."
            : "Free items have no price."}
        </Text>
      )}

      {error ? (
        <Text accessibilityRole="alert" className="text-red-700">
          {error}
        </Text>
      ) : null}

      <Button label={saving ? "Saving…" : initialWish ? "Save changes" : "Save wish"} disabled={saving} onPress={save} />
      {onCancel ? <Button label="Cancel" variant="secondary" onPress={onCancel} /> : null}
    </View>
  );
}
