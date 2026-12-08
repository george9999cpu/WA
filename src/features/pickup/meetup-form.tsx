import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

import { Button } from "@/components/ui/button";
import { useApp } from "@/state/app-context";
import { validateMeetupTime } from "./pickup-rules";

type MeetupFormProps = {
  requestId: string;
  //the areas of the garments, so their meeting points come first
  nearAreaIds: string[];
  submitLabel: string;
  onDone?: () => void;
};

const times = ["10:00", "12:00", "14:00", "16:00", "17:00", "18:00", "19:00", "20:00"];

function nextDays(count: number) {
  const today = new Date();
  return Array.from({ length: count }, (_, index) => {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + index);
    const label =
      index === 0
        ? "Today"
        : index === 1
          ? "Tomorrow"
          : day.toLocaleDateString("en-GB", { weekday: "short", day: "numeric" });
    return { day, label };
  });
}

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      aria-checked={selected}
      onPress={onPress}
      className={`rounded-xl border px-3 py-2 ${selected ? "border-indigo-700 bg-indigo-700" : "border-green-200 bg-white"}`}
    >
      <Text className={selected ? "text-white" : "text-green-950"}>{label}</Text>
    </Pressable>
  );
}

//pick a public meeting point, a day and a time; the server checks the same limits again
export function MeetupForm({ requestId, nearAreaIds, submitLabel, onDone }: MeetupFormProps) {
  const { state, proposeMeetup } = useApp();
  const days = nextDays(7);

  const [pointId, setPointId] = useState("");
  const [dayIndex, setDayIndex] = useState(1);
  const [time, setTime] = useState("17:00");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const points = [...state.meetingPoints].sort(
    (a, b) => Number(nearAreaIds.includes(b.areaId)) - Number(nearAreaIds.includes(a.areaId)),
  );

  function chosenDate() {
    const [hours, minutes] = time.split(":").map(Number);
    const day = days[dayIndex].day;
    return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hours, minutes);
  }

  const timeProblem = validateMeetupTime(chosenDate(), new Date());

  async function submit() {
    if (!pointId) {
      setError("Choose a meeting point.");
      return;
    }

    setSaving(true);
    setError("");
    const message = await proposeMeetup(requestId, pointId, chosenDate(), note);
    setSaving(false);

    if (message) setError(message);
    else onDone?.();
  }

  return (
    <View className="gap-4 rounded-2xl bg-white p-4">
      <Text className="text-lg font-semibold text-green-900">Where?</Text>
      <View className="gap-2">
        {points.map((point) => {
          const area = state.areas.find((item) => item.id === point.areaId);
          const selected = point.id === pointId;
          return (
            <Pressable
              key={point.id}
              accessibilityRole="radio"
              aria-checked={selected}
              onPress={() => setPointId(point.id)}
              className={`rounded-xl border p-3 ${selected ? "border-indigo-700 bg-indigo-50" : "border-green-100"}`}
            >
              <Text className="font-semibold text-green-950">{point.name}</Text>
              <Text className="text-sm text-gray-600">{area?.name}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text className="text-lg font-semibold text-green-900">When?</Text>
      <View className="flex-row flex-wrap gap-2">
        {days.map((entry, index) => (
          <Chip key={entry.label} label={entry.label} selected={index === dayIndex} onPress={() => setDayIndex(index)} />
        ))}
      </View>
      <View className="flex-row flex-wrap gap-2">
        {times.map((entry) => (
          <Chip key={entry} label={entry} selected={entry === time} onPress={() => setTime(entry)} />
        ))}
      </View>

      <TextInput
        accessibilityLabel="Note for the other person"
        placeholder="Note (optional), for example: I'll wear a red cap"
        value={note}
        onChangeText={setNote}
        maxLength={120}
        className="rounded-xl border border-green-200 bg-white p-3"
      />

      {error || timeProblem ? (
        <Text accessibilityRole="alert" className="text-red-700">
          {error || timeProblem}
        </Text>
      ) : null}

      <Button label={saving ? "Sending…" : submitLabel} disabled={saving || Boolean(timeProblem)} onPress={submit} />
    </View>
  );
}
