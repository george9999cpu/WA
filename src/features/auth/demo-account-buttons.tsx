import { Pressable, Text, View } from "react-native";

import { demoAccounts } from "@/lib/demo-accounts";

type DemoAccountButtonsProps = {
  currentEmail?: string;
  busyEmail: string;
  onPick: (email: string, password: string) => void;
};

//only shown when EXPO_PUBLIC_DEMO_ACCOUNTS is set in .env
export function DemoAccountButtons({ currentEmail, busyEmail, onPick }: DemoAccountButtonsProps) {
  if (demoAccounts.length === 0) return null;

  return (
    <View className="gap-2">
      <Text className="font-semibold text-green-900">Test accounts</Text>
      <View className="flex-row flex-wrap gap-2">
        {demoAccounts.map((account) => {
          const current = account.email.toLowerCase() === currentEmail?.toLowerCase();

          return (
            <Pressable
              key={account.email}
              accessibilityRole="button"
              accessibilityLabel={`Use ${account.name}'s account`}
              accessibilityState={{ selected: current, disabled: current || Boolean(busyEmail) }}
              testID={`demo-account-${account.name}`}
              disabled={current || Boolean(busyEmail)}
              onPress={() => onPick(account.email, account.password)}
              className={`rounded-full border px-4 py-2 active:opacity-70 ${
                current ? "border-green-900 bg-green-900" : "border-green-900 bg-white"
              }`}
            >
              <Text className={`font-semibold ${current ? "text-white" : "text-green-900"}`}>
                {busyEmail === account.email ? "…" : account.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
