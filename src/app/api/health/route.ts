import { NextResponse } from "next/server";
import { getD1 } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
    const diagnostics: Record<string, string | number> = {};

    try {
        const db = await getD1();
        diagnostics.d1Binding = "ok";

        const counts = await db.batch<{ n: number }>([
            db.prepare("SELECT COUNT(*) AS n FROM vehicles"),
            db.prepare("SELECT COUNT(*) AS n FROM fuel_entries"),
            db.prepare("SELECT COUNT(*) AS n FROM reminders"),
            db.prepare("SELECT COUNT(*) AS n FROM odometer_readings"),
        ]);

        diagnostics.vehicles = counts[0].results[0]?.n ?? 0;
        diagnostics.fuelEntries = counts[1].results[0]?.n ?? 0;
        diagnostics.reminders = counts[2].results[0]?.n ?? 0;
        diagnostics.odometerReadings = counts[3].results[0]?.n ?? 0;
        diagnostics.status = "ok";
    } catch (error) {
        diagnostics.status = "error";
        diagnostics.error = error instanceof Error ? error.message : "nieznany";
        return NextResponse.json(diagnostics, { status: 500 });
    }

    return NextResponse.json(diagnostics);
}
