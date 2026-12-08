import type { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

//keeps the main action of a screen at the bottom, where the thumb reaches it
export function BottomAction({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{ paddingBottom: Math.max(insets.bottom, 12) }}
      className="gap-2 border-t border-green-100 bg-white px-5 pt-3"
    >
      {children}
    </View>
  );
}
