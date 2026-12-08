import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs } from "expo-router";
import type { ComponentProps } from "react";
import type { ColorValue } from "react-native";

import { useSwapMatches } from "@/features/matching/use-swap-matches";
import { colors } from "@/theme/tokens";

type IconName = ComponentProps<typeof Ionicons>["name"];

function tabIcon(name: IconName) {
  return ({ color, size }: { color: ColorValue; size: number }) => (
    <Ionicons name={name} color={color} size={size} />
  );
}

export default function TabsLayout() {
  const { newMatches } = useSwapMatches();

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.primary,
        tabBarActiveTintColor: colors.primary,
        tabBarStyle: { backgroundColor: colors.surface },
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "Browse", tabBarIcon: tabIcon("shirt-outline") }}
      />

      <Tabs.Screen
        name="create"
        options={{
          title: "Create listing",
          tabBarLabel: "Create",
          tabBarIcon: tabIcon("add-circle-outline"),
        }}
      />

      <Tabs.Screen
        name="my-listings"
        options={{ title: "My listings", tabBarIcon: tabIcon("list-outline") }}
      />

      <Tabs.Screen
        name="requests"
        options={{
          title: "Requests",
          tabBarIcon: tabIcon("swap-horizontal-outline"),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: tabIcon("person-circle-outline"),
          tabBarBadge: newMatches.length > 0 ? newMatches.length : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.primary },
        }}
      />
    </Tabs>
  );
}
