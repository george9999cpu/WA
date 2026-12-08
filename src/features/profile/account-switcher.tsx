import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

import { DemoAccountButtons } from "@/features/auth/demo-account-buttons";
import { demoAccounts } from "@/lib/demo-accounts";
import { useAuth } from "@/state/auth-context";
import { OutlineButton } from "./outline-button";

export function AccountSwitcher() {
  const { session, savedAccounts, switchAccount, addAccount } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [demoEmail, setDemoEmail] = useState("");

  const others = savedAccounts.filter((item) => item.userId !== session?.user.id);

  async function handleSwitch(userId: string) {
    setBusy(true);
    setError("");
    const message = await switchAccount(userId);
    setBusy(false);
    if (message) setError(message);
  }

  async function handleDemo(demoAddress: string, demoPassword: string) {
    setDemoEmail(demoAddress);
    setError("");
    //a saved session switches without a network sign in, otherwise sign in with the test password
    const saved = savedAccounts.find(
      (item) => item.email.toLowerCase() === demoAddress.toLowerCase(),
    );
    let message = saved ? await switchAccount(saved.userId) : "retry";
    if (message) message = await addAccount(demoAddress, demoPassword);
    setDemoEmail("");
    if (message) setError(message);
  }

  async function handleAdd() {
    if (!email.trim() || !password) {
      setError("Enter the email and password of the account to add.");
      return;
    }

    setBusy(true);
    setError("");
    const message = await addAccount(email, password);
    setBusy(false);

    if (message) {
      setError(message);
    } else {
      setAdding(false);
      setEmail("");
      setPassword("");
    }
  }

  return (
    <View className="gap-3 rounded-2xl bg-white p-4">
      <Text className="text-lg font-semibold text-green-900">Switch account</Text>

      <DemoAccountButtons
        currentEmail={session?.user.email}
        busyEmail={demoEmail}
        onPick={handleDemo}
      />

      {demoAccounts.length > 0 ? null : others.length === 0 ? (
        <Text>Add another account to switch between them without signing out.</Text>
      ) : (
        others.map((account) => (
          <Pressable
            key={account.userId}
            accessibilityRole="button"
            accessibilityLabel={`Switch to ${account.email}`}
            testID={`switch-account-${account.email}`}
            disabled={busy}
            onPress={() => handleSwitch(account.userId)}
            className="flex-row items-center justify-between rounded-xl border border-green-200 p-3 active:opacity-70"
          >
            <Text className="flex-1 text-green-900" numberOfLines={1}>
              {account.email}
            </Text>
            <Text className="font-semibold text-green-900">
              {busy ? "…" : "Switch"}
            </Text>
          </Pressable>
        ))
      )}

      {adding ? (
        <View className="gap-2">
          <TextInput
            accessibilityLabel="Email of the account to add"
            placeholder="Email"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            className="rounded-xl border border-green-200 bg-white p-3"
          />
          <TextInput
            accessibilityLabel="Password of the account to add"
            placeholder="Password"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            className="rounded-xl border border-green-200 bg-white p-3"
          />
          <OutlineButton
            label={busy ? "Adding…" : "Add and switch"}
            onPress={busy ? () => {} : handleAdd}
          />
        </View>
      ) : (
        <OutlineButton label="Add account" onPress={() => setAdding(true)} />
      )}

      {error ? (
        <Text accessibilityRole="alert" className="text-red-700">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
