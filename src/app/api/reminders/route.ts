import { NextRequest, NextResponse } from "next/server";
import { readDbAsync, writeDbAsync } from "@/lib/db";
import type { ReminderTrigger } from "@/lib/types";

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
        const { vehicleId, type, title, dueDate, triggerType, mileageTarget } = body;

        if (!vehicleId || !type || !title) {
            return NextResponse.json(
                { error: "Pola vehicleId, type i title są wymagane." },
                { status: 400 }
            );
        }

        const resolvedTrigger: ReminderTrigger = triggerType === "mileage" ? "mileage" : "date";

        if (resolvedTrigger === "date" && !dueDate) {
            return NextResponse.json(
                { error: "Dla przypomnienia datowego pole dueDate jest wymagane." },
                { status: 400 }
            );
        }

        if (resolvedTrigger === "mileage" && (!mileageTarget || mileageTarget <= 0)) {
            return NextResponse.json(
                { error: "Dla przypomnienia kilometrażowego pole mileageTarget musi być większe od 0." },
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
            dueDate: resolvedTrigger === "mileage" ? "" : dueDate,
            done: false,
            createdAt: new Date().toISOString(),
            triggerType: resolvedTrigger,
            ...(resolvedTrigger === "mileage" && { mileageTarget: Number(mileageTarget) }),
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
