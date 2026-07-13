import { NextResponse } from "next/server";
import { readDbAsync, writeDbAsync } from "@/lib/db";

export async function DELETE(
    _request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const db = await readDbAsync();

        const index = db.odometerReadings.findIndex((r) => r.id === id);
        if (index === -1) {
            return NextResponse.json(
                { error: "Odczyt przebiegu nie został znaleziony." },
                { status: 404 }
            );
        }

        db.odometerReadings.splice(index, 1);
        await writeDbAsync(db);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("DELETE /api/odometer-readings/[id] error:", error);
        return NextResponse.json(
            { error: `Błąd serwera: ${error instanceof Error ? error.message : "nieznany"}` },
            { status: 500 }
        );
    }
}
