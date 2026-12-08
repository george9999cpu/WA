import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import QRCode from "react-native-qrcode-svg";

import { Button } from "@/components/ui/button";
import type { HandoverCode } from "./pickup-api";
import { HANDOVER_PREFIX } from "./pickup-rules";
import { useApp } from "@/state/app-context";
import { colors } from "@/theme/tokens";

function secondsLeft(expiresAt: string) {
  return Math.max(0, Math.round((new Date(expiresAt).getTime() - Date.now()) / 1000));
}

//shows a fresh single-use code. the other phone scans it; this screen updates by itself once it is used.
export function HandoverCodeView({ requestId }: { requestId: string }) {
  const { createHandoverCode } = useApp();
  const [code, setCode] = useState<HandoverCode | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState(Date.now());

  async function makeCode() {
    setLoading(true);
    setError("");
    const result = await createHandoverCode(requestId);
    setLoading(false);
    if (result.error) setError(result.error);
    if (result.code) setCode(result.code);
  }

  useEffect(() => {
    makeCode();
  }, [requestId]);

  //tick once a second for the countdown
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (loading && !code) {
    return (
      <View className="items-center gap-2 rounded-2xl bg-white p-6">
        <ActivityIndicator color={colors.primary} />
        <Text>Making a code…</Text>
      </View>
    );
  }

  const left = code ? secondsLeft(code.expiresAt) : 0;
  const expired = code !== null && left === 0;

  return (
    <View className="items-center gap-3 rounded-2xl bg-white p-6">
      {code && !expired ? (
        <>
          <QRCode value={`${HANDOVER_PREFIX}${code.code}`} size={220} />
          <Text accessibilityLabel={`Code ${code.code.split("").join(" ")}`} className="text-3xl font-bold tracking-widest text-green-950">
            {code.code}
          </Text>
          <Text className="text-gray-700">
            Let the other phone scan this. It works once and expires in {Math.floor(left / 60)}:
            {String(left % 60).padStart(2, "0")}.
          </Text>
        </>
      ) : null}

      {expired ? <Text className="font-semibold text-amber-800">This code expired.</Text> : null}

      {error ? (
        <Text accessibilityRole="alert" className="text-center text-red-700">
          {error}
        </Text>
      ) : null}

      {expired || error ? <Button label="Make a new code" onPress={makeCode} /> : null}
    </View>
  );
}
