import { CameraView, useCameraPermissions } from "expo-camera";
import { useRef, useState } from "react";
import { Linking, Text, TextInput, View } from "react-native";

import { Button } from "@/components/ui/button";
import { useApp } from "@/state/app-context";
import { readHandoverCode } from "./pickup-rules";

//scans the other phone's QR code, or takes the six characters typed by hand
export function HandoverScanner({ requestId }: { requestId: string }) {
  const { completeHandover } = useApp();
  const [permission, requestPermission] = useCameraPermissions();
  const [typed, setTyped] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  //the camera reports the same code many times a second; only the first one counts
  const handling = useRef(false);

  async function submit(text: string) {
    if (handling.current) return;

    const code = readHandoverCode(text);
    if (!code) {
      setMessage("That is not a Wear Again handover code.");
      return;
    }

    handling.current = true;
    setBusy(true);
    setMessage("Checking the code…");
    const result = await completeHandover(requestId, code);
    setBusy(false);

    if (result.error) {
      setMessage(result.error);
      //let the person try again after reading the message
      setTimeout(() => {
        handling.current = false;
      }, 1500);
    } else {
      setMessage(result.result?.outcome === "already_completed" ? "Already confirmed." : "Handover complete.");
    }
  }

  return (
    <View className="gap-3 rounded-2xl bg-white p-4">
      {!permission ? null : permission.granted ? (
        <View className="overflow-hidden rounded-xl" style={{ height: 280 }}>
          <CameraView
            style={{ flex: 1 }}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
            onBarcodeScanned={busy ? undefined : (scan) => submit(scan.data)}
          />
        </View>
      ) : (
        <View className="gap-2">
          <Text className="font-semibold text-green-900">Camera is off</Text>
          <Text className="text-gray-700">
            Allow the camera to scan the code, or type the six characters shown under it.
          </Text>
          {permission.canAskAgain ? (
            <Button label="Allow camera" variant="secondary" onPress={requestPermission} />
          ) : (
            <Button label="Open settings" variant="secondary" onPress={() => Linking.openSettings()} />
          )}
        </View>
      )}

      <View className="flex-row gap-2">
        <TextInput
          accessibilityLabel="Handover code"
          placeholder="Type code"
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={6}
          value={typed}
          onChangeText={setTyped}
          className="flex-1 rounded-xl border border-green-200 bg-white p-3 text-lg tracking-widest"
        />
        <Button label="Confirm" disabled={busy || typed.trim().length < 6} onPress={() => submit(typed)} />
      </View>

      {message ? (
        <Text accessibilityRole="alert" className="text-center font-semibold text-green-950">
          {message}
        </Text>
      ) : null}
    </View>
  );
}
