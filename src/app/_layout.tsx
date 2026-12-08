import "../global.css";

import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, View } from "react-native";

import { AppProvider } from "@/state/app-context";
import { AuthProvider, useAuth } from "@/state/auth-context";
import { colors } from "@/theme/tokens";

export default function RootLayout() {
  return (
    <AuthProvider>
      <AppProvider>
        <StatusBar style="dark" />
        <RootStack />
      </AppProvider>
    </AuthProvider>
  );
}

function RootStack() {
  const { session, loading } = useAuth();

  //wait for the saved session so a signed in user never sees the sign in screen flash
  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-green-50">
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  const signedIn = Boolean(session);

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.primary,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="sign-in" options={{ headerShown: false }} />
        <Stack.Screen name="sign-up" options={{ title: "Create account" }} />
      </Stack.Protected>

      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="search" options={{ title: "Search & filters" }} />
        <Stack.Screen name="items/[id]" options={{ title: "Item details" }} />
        <Stack.Screen name="requests/[id]" options={{ title: "Request details" }} />
        <Stack.Screen
          name="incoming-requests"
          options={{ title: "Incoming requests" }}
        />
        <Stack.Screen name="edit-profile" options={{ title: "Edit profile" }} />
        <Stack.Screen
          name="completed-listings"
          options={{ title: "My completed listings" }}
        />
        <Stack.Screen
          name="listings/[id]/edit"
          options={{ title: "Edit listing" }}
        />
        <Stack.Screen name="map" options={{ title: "Cairo map" }} />
        <Stack.Screen name="wishlist" options={{ title: "My wishlist" }} />
        <Stack.Screen name="scan-listing" options={{ title: "Scan to list" }} />
        <Stack.Screen
          name="requests/[id]/pickup"
          options={{ title: "Pickup room" }}
        />
      </Stack.Protected>
    </Stack>
  );
}
