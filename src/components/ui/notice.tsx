import { Text, View } from "react-native";

import { Button } from "./button";

type NoticeProps = {
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: "info" | "error";
};

//empty, error and permission states share one look with one next step
export function Notice({ title, message, actionLabel, onAction, tone = "info" }: NoticeProps) {
  return (
    <View
      accessibilityRole={tone === "error" ? "alert" : undefined}
      className={`gap-2 rounded-2xl p-4 ${tone === "error" ? "bg-red-50" : "bg-white"}`}
    >
      <Text className={`text-base font-semibold ${tone === "error" ? "text-red-800" : "text-green-900"}`}>
        {title}
      </Text>
      {message ? <Text className="text-gray-700">{message}</Text> : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} variant="secondary" onPress={onAction} />
      ) : null}
    </View>
  );
}
