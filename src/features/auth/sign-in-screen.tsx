import { Link } from "expo-router";
import { useRef, useState } from "react";
import { ScrollView, Text, TextInput, View } from "react-native";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/state/auth-context";
import { validateSignIn } from "./auth-validation";
import { DemoAccountButtons } from "./demo-account-buttons";

export default function SignInScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [demoEmail, setDemoEmail] = useState("");
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);

  async function submit() {
    const problem = validateSignIn(email, password);

    if (problem) {
      setError(problem.message);
      (problem.field === "email" ? emailRef : passwordRef).current?.focus();
      return;
    }

    setBusy(true);
    setError("");
    const message = await signIn(email, password);
    setBusy(false);

    //on success the layout switches to the app by itself
    if (message) setError(message);
  }

  async function pickDemoAccount(demoAddress: string, demoPassword: string) {
    setDemoEmail(demoAddress);
    setError("");
    const message = await signIn(demoAddress, demoPassword);
    setDemoEmail("");
    if (message) setError(message);
  }

  return (
    <ScrollView
      className="flex-1 bg-green-50"
      contentContainerStyle={{ padding: 24, gap: 16, flexGrow: 1, justifyContent: "center" }}
      keyboardShouldPersistTaps="handled"
    >
      <View className="gap-2">
        <Text className="text-4xl font-bold text-green-900">Wear Again</Text>
        <Text>Sign in to buy, exchange and donate clothes.</Text>
      </View>

      <View className="gap-2">
        <Text className="font-semibold text-green-900">Email</Text>
        <TextInput
          ref={emailRef}
          testID="sign-in-email"
          accessibilityLabel="Email"
          placeholder="name@example.com"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          onSubmitEditing={() => passwordRef.current?.focus()}
          className="rounded-xl border border-green-200 bg-white p-3"
        />
      </View>

      <View className="gap-2">
        <Text className="font-semibold text-green-900">Password</Text>
        <TextInput
          ref={passwordRef}
          testID="sign-in-password"
          accessibilityLabel="Password"
          placeholder="Your password"
          secureTextEntry
          autoComplete="password"
          value={password}
          onChangeText={setPassword}
          onSubmitEditing={submit}
          className="rounded-xl border border-green-200 bg-white p-3"
        />
      </View>

      {error ? (
        <Text testID="sign-in-error" accessibilityRole="alert" className="text-red-700">
          {error}
        </Text>
      ) : null}

      <Button
        label={busy ? "Signing in…" : "Sign in"}
        disabled={busy}
        onPress={submit}
      />

      <DemoAccountButtons busyEmail={demoEmail} onPick={pickDemoAccount} />

      <View className="flex-row justify-center gap-1">
        <Text>New to Wear Again?</Text>
        <Link href="/sign-up" className="font-semibold text-green-900">
          Create an account
        </Link>
      </View>
    </ScrollView>
  );
}
