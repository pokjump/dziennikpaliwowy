import { NextResponse } from "next/server";
import { deleteOdometerReading } from "@/lib/db";

export async function DELETE(
    _request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;

        const removed = await deleteOdometerReading(id);
        if (!removed) {
            return NextResponse.json(
                { error: "Odczyt przebiegu nie został znaleziony." },
                { status: 404 }
            );
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("DELETE /api/odometer-readings/[id] error:", error);
        return NextResponse.json(
            { error: `Błąd serwera: ${error instanceof Error ? error.message : "nieznany"}` },
            { status: 500 }
        );
    }
}
