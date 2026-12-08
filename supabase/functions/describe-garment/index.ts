//describe-garment: reads a garment photo or a size label with Google Cloud Vision.
//the Vision key lives only here, as the GOOGLE_VISION_API_KEY secret. the app never sees it.
//supabase checks the caller's sign-in token before this code runs.

const VISION_URL = "https://vision.googleapis.com/v1/images:annotate";
//about 3 MB of photo once decoded
const MAX_BASE64_LENGTH = 4_000_000;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type VisionResponse = {
  responses?: {
    labelAnnotations?: { description: string; score: number }[];
    imagePropertiesAnnotation?: {
      dominantColors?: {
        colors?: { color: { red?: number; green?: number; blue?: number }; score: number; pixelFraction: number }[];
      };
    };
    fullTextAnnotation?: { text: string };
    error?: { message: string };
  }[];
};

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return reply({ error: "Use POST." }, 405);

  const apiKey = Deno.env.get("GOOGLE_VISION_API_KEY");
  if (!apiKey) return reply({ error: "Photo suggestions are not set up on the server." }, 503);

  let image = "";
  let mode = "garment";

  try {
    const body = await request.json();
    image = String(body.image ?? "");
    mode = body.mode === "label" ? "label" : "garment";
  } catch {
    return reply({ error: "Send a JSON body with an image." }, 400);
  }

  if (!image) return reply({ error: "No photo was sent." }, 400);
  if (image.length > MAX_BASE64_LENGTH) return reply({ error: "The photo is too large." }, 413);

  //a garment photo needs labels and colours, a label photo only needs its text
  const features =
    mode === "label"
      ? [{ type: "TEXT_DETECTION" }]
      : [
          { type: "LABEL_DETECTION", maxResults: 15 },
          { type: "IMAGE_PROPERTIES" },
        ];

  const visionResponse = await fetch(`${VISION_URL}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ requests: [{ image: { content: image }, features }] }),
  });

  if (!visionResponse.ok) {
    return reply({ error: `Google Cloud Vision answered ${visionResponse.status}.` }, 502);
  }

  const data = (await visionResponse.json()) as VisionResponse;
  const result = data.responses?.[0];

  if (!result || result.error) {
    return reply({ error: result?.error?.message ?? "Google Cloud Vision sent no result." }, 502);
  }

  //only the fields the app uses go back to the phone
  return reply({
    labels: (result.labelAnnotations ?? []).map((label) => ({
      description: label.description,
      score: label.score,
    })),
    colours: (result.imagePropertiesAnnotation?.dominantColors?.colors ?? []).map((entry) => ({
      red: entry.color.red ?? 0,
      green: entry.color.green ?? 0,
      blue: entry.color.blue ?? 0,
      score: entry.score,
      pixelFraction: entry.pixelFraction,
    })),
    text: result.fullTextAnnotation?.text ?? "",
  });
});
