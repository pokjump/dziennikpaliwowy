import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

export const dynamic = "force-dynamic";

const MODEL = process.env.OPENAI_OCR_MODEL || "gpt-4o-mini";
const VALID_FUEL_TYPES = new Set(["benzyna", "diesel", "lpg"]);

const RECEIPT_SCHEMA = {
  name: "receipt_data",
  strict: true,
  schema: {
    type: "object",
    properties: {
      date: {
        type: ["string", "null"],
        description: "Data zakupu paliwa w formacie YYYY-MM-DD odczytana z paragonu. Null, jeśli nieczytelna.",
      },
      fuelType: {
        type: ["string", "null"],
        enum: ["benzyna", "diesel", "lpg", null],
        description: "Rodzaj zatankowanego paliwa. 'benzyna' dla Pb95/Pb98/E10, 'diesel' dla ON, 'lpg' dla gazu.",
      },
      liters: {
        type: ["number", "null"],
        description: "Ilość zatankowanego paliwa w litrach.",
      },
      pricePerLiter: {
        type: ["number", "null"],
        description: "Standardowa (regularna) cena za litr w PLN, przed ewentualnym rabatem.",
      },
      discountedPricePerLiter: {
        type: ["number", "null"],
        description: "Obniżona cena za litr w PLN, jeśli paragon pokazuje rabat/obniżkę. Null, jeśli brak rabatu.",
      },
    },
    required: ["date", "fuelType", "liters", "pricePerLiter", "discountedPricePerLiter"],
    additionalProperties: false,
  },
} as const;

export async function POST(req: NextRequest) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({ error: "Brak konfiguracji OPENAI_API_KEY na serwerze." }, { status: 500 });
    }

    const formData = await req.formData();
    const file = formData.get("image");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Brak obrazu paragonu." }, { status: 400 });
    }
    if (file.size > 8 * 1024 * 1024) {
      return NextResponse.json({ error: "Obraz jest za duży." }, { status: 400 });
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const base64 = bytes.toString("base64");
    const mimeType = file.type || "image/jpeg";

    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const completion = await client.chat.completions.create({
      model: MODEL,
      messages: [
        {
          role: "system",
          content:
            "Odczytujesz dane z polskich paragonów fiskalnych ze stacji paliw. Zwracaj wyłącznie dane faktycznie widoczne na paragonie. Jeśli jakiejś wartości nie widać wyraźnie, zwróć null zamiast zgadywać.",
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Odczytaj z tego paragonu: datę zakupu, rodzaj paliwa, ilość litrów, cenę za litr oraz obniżoną cenę za litr (jeśli paragon pokazuje rabat/obniżkę względem ceny standardowej).",
            },
            { type: "image_url", image_url: { url: `data:${mimeType};base64,${base64}` } },
          ],
        },
      ],
      response_format: { type: "json_schema", json_schema: RECEIPT_SCHEMA },
      max_tokens: 500,
    });

    const raw = completion.choices[0]?.message?.content;
    if (!raw) throw new Error("Pusta odpowiedź modelu.");

    const parsed = JSON.parse(raw);

    return NextResponse.json({
      date: typeof parsed.date === "string" ? parsed.date : null,
      fuelType: VALID_FUEL_TYPES.has(parsed.fuelType) ? parsed.fuelType : null,
      liters: typeof parsed.liters === "number" && parsed.liters > 0 ? parsed.liters : null,
      pricePerLiter: typeof parsed.pricePerLiter === "number" && parsed.pricePerLiter > 0 ? parsed.pricePerLiter : null,
      discountedPricePerLiter:
        typeof parsed.discountedPricePerLiter === "number" && parsed.discountedPricePerLiter > 0
          ? parsed.discountedPricePerLiter
          : null,
    });
  } catch (error) {
    console.error("POST /api/ocr-receipt error:", error);
    return NextResponse.json({ error: "Nie udało się odczytać paragonu." }, { status: 500 });
  }
}
