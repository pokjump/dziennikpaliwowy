import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

export const dynamic = "force-dynamic";

const MODEL = process.env.OPENAI_OCR_MODEL || "gpt-4o-mini";
const VALID_FUEL_TYPES = new Set(["benzyna", "diesel", "lpg"]);

const ALLOWED_DISCOUNTS_PLN = [0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5];

function snapDiscountPerLiter(rawDiscountPerLiter: number): number {
  return ALLOWED_DISCOUNTS_PLN.reduce((closest, candidate) =>
    Math.abs(candidate - rawDiscountPerLiter) < Math.abs(closest - rawDiscountPerLiter) ? candidate : closest
  );
}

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
        description: "Standardowa (regularna) cena za litr w PLN, przed ewentualnym rabatem — cena z cennika/ceny jednostkowej pozycji.",
      },
      totalDiscountAmount: {
        type: ["number", "null"],
        description:
          "Łączna kwota rabatu/obniżki w PLN widoczna na paragonie (np. pozycja 'Rabat', 'Obniżka', 'Upust' jako kwota od całości zakupu, nie cena za litr). Null, jeśli paragon nie pokazuje żadnego rabatu.",
      },
    },
    required: ["date", "fuelType", "liters", "pricePerLiter", "totalDiscountAmount"],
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
              text: "Odczytaj z tego paragonu: datę zakupu, rodzaj paliwa, ilość litrów, standardową cenę za litr oraz — jeśli występuje — łączną kwotę rabatu/obniżki w PLN (nie cenę za litr po rabacie, tylko kwotę obniżki od całości zakupu, np. z pozycji 'Rabat' lub 'Obniżka').",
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

    const liters = typeof parsed.liters === "number" && parsed.liters > 0 ? parsed.liters : null;
    const pricePerLiter = typeof parsed.pricePerLiter === "number" && parsed.pricePerLiter > 0 ? parsed.pricePerLiter : null;
    const totalDiscountAmount =
      typeof parsed.totalDiscountAmount === "number" && parsed.totalDiscountAmount > 0 ? parsed.totalDiscountAmount : null;

    let discountedPricePerLiter: number | null = null;
    if (totalDiscountAmount && liters && pricePerLiter) {
      const discountPerLiter = snapDiscountPerLiter(totalDiscountAmount / liters);
      discountedPricePerLiter = Math.round((pricePerLiter - discountPerLiter) * 100) / 100;
    }

    return NextResponse.json({
      date: typeof parsed.date === "string" ? parsed.date : null,
      fuelType: VALID_FUEL_TYPES.has(parsed.fuelType) ? parsed.fuelType : null,
      liters,
      pricePerLiter,
      discountedPricePerLiter,
    });
  } catch (error) {
    console.error("POST /api/ocr-receipt error:", error);
    return NextResponse.json({ error: "Nie udało się odczytać paragonu." }, { status: 500 });
  }
}
