import { NextRequest, NextResponse } from "next/server";
import { readDbAsync, writeDbAsync } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
    const vehicleId = request.nextUrl.searchParams.get("vehicleId");

    if (!vehicleId) {
        return NextResponse.json(
            { error: "Parametr vehicleId jest wymagany." },
            { status: 400 }
        );
    }

    try {
        const db = await readDbAsync();
        const reminders = db.reminders
            .filter((r) => r.vehicleId === vehicleId)
            .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
        return NextResponse.json(reminders);
    } catch (error) {
        console.error("GET /api/reminders error:", error);
        return NextResponse.json({ error: "Błąd serwera." }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { vehicleId, type, title, dueDate } = body;

        if (!vehicleId || !type || !title || !dueDate) {
            return NextResponse.json(
                { error: "Wszystkie pola są wymagane." },
                { status: 400 }
            );
        }

        const validTypes = ["przegląd", "wymiana_oleju", "ubezpieczenie", "rejestracja", "inne"];
        if (!validTypes.includes(type)) {
            return NextResponse.json(
                { error: "Nieprawidłowy typ przypomnienia." },
                { status: 400 }
            );
        }

        const db = await readDbAsync();
        const reminder = {
            id: crypto.randomUUID(),
            vehicleId,
            type,
            title: title.trim(),
            dueDate,
            done: false,
            createdAt: new Date().toISOString(),
        };

        db.reminders.push(reminder);
        await writeDbAsync(db);

        return NextResponse.json(reminder, { status: 201 });
    } catch (error) {
        console.error("POST /api/reminders error:", error);
        return NextResponse.json(
            { error: `Błąd serwera: ${error instanceof Error ? error.message : "nieznany"}` },
            { status: 500 }
        );
    }
}
