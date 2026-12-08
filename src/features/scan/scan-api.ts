import { supabase } from "@/lib/supabase";
import type { GarmentReading } from "./draft-rules";

//the photo goes to our describe-garment server function, which holds the Google Cloud Vision key.
//the app never sees the key.
export async function readGarmentPhoto(
  base64: string,
  mode: "garment" | "label",
): Promise<GarmentReading> {
  const { data, error } = await supabase.functions.invoke("describe-garment", {
    body: { image: base64, mode },
  });

  if (error) throw error;
  return data as GarmentReading;
}
