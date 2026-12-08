import { router } from "expo-router";
import { useRef, useState, type ComponentProps } from "react";
import { ScrollView, Text, TextInput, View } from "react-native";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/state/auth-context";
import { PASSWORD_MIN_LENGTH, validateSignUp, type AuthField } from "./auth-validation";

export default function SignUpScreen() {
  const { signUp } = useAuth();
  const [values, setValues] = useState({
    name: "",
    location: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  //each hook gets its own line so every render calls the same hooks in the same order
  const nameRef = useRef<TextInput>(null);
  const locationRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);
  const refs = {
    name: nameRef,
    location: locationRef,
    email: emailRef,
    password: passwordRef,
    confirm: confirmRef,
  };

  function change(field: AuthField, text: string) {
    setValues((current) => ({ ...current, [field]: text }));
  }

  async function submit() {
    const problem = validateSignUp(values);

    if (problem) {
      setError(problem.message);
      refs[problem.field].current?.focus();
      return;
    }

    setBusy(true);
    setError("");
    const message = await signUp(values);
    setBusy(false);

    //without email confirmation the user is signed in and the layout opens the app
    if (message?.startsWith("Account created")) {
      setNotice(message);
    } else if (message) {
      setError(message);
    }
  }

  function field(
    name: AuthField,
    label: string,
    placeholder: string,
    extra: Partial<ComponentProps<typeof TextInput>> = {},
  ) {
    return (
      <View className="gap-2">
        <Text className="font-semibold text-green-900">{label}</Text>
        <TextInput
          ref={refs[name]}
          testID={`sign-up-${name}`}
          accessibilityLabel={label}
          placeholder={placeholder}
          value={values[name]}
          onChangeText={(text) => change(name, text)}
          className="rounded-xl border border-green-200 bg-white p-3"
          {...extra}
        />
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-green-50"
      contentContainerStyle={{ padding: 24, gap: 16 }}
      keyboardShouldPersistTaps="handled"
    >
      <Text>Your name and city are shown to other users on your listings.</Text>

      {field("name", "Name", "Your name", { autoComplete: "name" })}
      {field("location", "City", "For example: Cairo")}
      {field("email", "Email", "name@example.com", {
        autoCapitalize: "none",
        autoComplete: "email",
        keyboardType: "email-address",
      })}
      {field("password", "Password", `At least ${PASSWORD_MIN_LENGTH} characters`, {
        secureTextEntry: true,
        autoComplete: "new-password",
      })}
      {field("confirm", "Confirm password", "Type the password again", {
        secureTextEntry: true,
      })}

      {error ? (
        <Text testID="sign-up-error" accessibilityRole="alert" className="text-red-700">
          {error}
        </Text>
      ) : null}

      {notice ? <Text className="font-semibold text-green-900">{notice}</Text> : null}

      <Button
        label={busy ? "Creating account…" : "Create account"}
        disabled={busy}
        onPress={submit}
      />

      <Button
        label="I already have an account"
        variant="secondary"
        onPress={() => router.back()}
      />
    </ScrollView>
  );
}
