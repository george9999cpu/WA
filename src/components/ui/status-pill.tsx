import { Text, View } from "react-native";

type Tone = "neutral" | "waiting" | "action" | "success" | "danger";

const tones: Record<Tone, string> = {
  neutral: "bg-gray-100 text-gray-800",
  waiting: "bg-amber-100 text-amber-900",
  action: "bg-indigo-100 text-indigo-900",
  success: "bg-green-100 text-green-900",
  danger: "bg-red-100 text-red-800",
};

export function StatusPill({ label, tone = "neutral" }: { label: string; tone?: Tone }) {
  const [background, text] = tones[tone].split(" ");

  return (
    <View className={`self-start rounded-full px-3 py-1 ${background}`}>
      <Text className={`text-sm font-semibold ${text}`}>{label}</Text>
    </View>
  );
}
