import { NextResponse } from "next/server";
import { readDbAsync, writeDbAsync } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
    try {
        const db = await readDbAsync();
        return NextResponse.json(db.vehicles);
    } catch (error) {
        console.error("GET /api/vehicles error:", error);
        return NextResponse.json(
            { error: "Błąd serwera przy pobieraniu pojazdów." },
            { status: 500 }
        );
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { brand, model } = body;

        if (!brand || !model) {
            return NextResponse.json(
                { error: "Marka i model są wymagane." },
                { status: 400 }
            );
        }

        const db = await readDbAsync();
        const vehicle = {
            id: crypto.randomUUID(),
            brand: brand.trim(),
            model: model.trim(),
            createdAt: new Date().toISOString(),
        };

        db.vehicles.push(vehicle);
        await writeDbAsync(db);

        return NextResponse.json(vehicle, { status: 201 });
    } catch (error) {
        console.error("POST /api/vehicles error:", error);
        return NextResponse.json(
            { error: `Błąd serwera: ${error instanceof Error ? error.message : "nieznany"}` },
            { status: 500 }
        );
    }
}
