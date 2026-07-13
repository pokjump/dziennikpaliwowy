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
        const readings = db.odometerReadings
            .filter((r) => r.vehicleId === vehicleId)
            .sort((a, b) => b.odometer - a.odometer);
        return NextResponse.json(readings);
    } catch (error) {
        console.error("GET /api/odometer-readings error:", error);
        return NextResponse.json({ error: "Błąd serwera." }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { vehicleId, date, odometer } = body;

        if (!vehicleId || !date || odometer == null) {
            return NextResponse.json(
                { error: "Pola vehicleId, date i odometer są wymagane." },
                { status: 400 }
            );
        }

        const odometerNum = Number(odometer);
        if (isNaN(odometerNum) || odometerNum <= 0) {
            return NextResponse.json(
                { error: "Stan licznika musi być większy od 0." },
                { status: 400 }
            );
        }

        const db = await readDbAsync();

        const latestFromEntries = db.fuelEntries
            .filter((e) => e.vehicleId === vehicleId)
            .reduce((max, e) => Math.max(max, e.odometer), 0);
        const latestFromReadings = db.odometerReadings
            .filter((r) => r.vehicleId === vehicleId)
            .reduce((max, r) => Math.max(max, r.odometer), 0);
        const currentLatest = Math.max(latestFromEntries, latestFromReadings);

        if (odometerNum <= currentLatest) {
            return NextResponse.json(
                { error: `Stan licznika musi być wyższy niż ostatnio zarejestrowany (${currentLatest} km).` },
                { status: 400 }
            );
        }

        const reading = {
            id: crypto.randomUUID(),
            vehicleId,
            date,
            odometer: odometerNum,
            createdAt: new Date().toISOString(),
        };

        db.odometerReadings.push(reading);
        await writeDbAsync(db);

        return NextResponse.json(reading, { status: 201 });
    } catch (error) {
        console.error("POST /api/odometer-readings error:", error);
        return NextResponse.json(
            { error: `Błąd serwera: ${error instanceof Error ? error.message : "nieznany"}` },
            { status: 500 }
        );
    }
}
