import { NextResponse } from "next/server";
import { getVehicle, unlockVehicle } from "@/lib/db";

export async function POST(
    _request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;

        const unlocked = await unlockVehicle(id, new Date().toISOString());
        if (!unlocked) {
            return NextResponse.json(
                { error: "Pojazd nie został znaleziony." },
                { status: 404 }
            );
        }

        return NextResponse.json(await getVehicle(id));
    } catch (error) {
        console.error("POST /api/vehicles/[id]/unlock error:", error);
        return NextResponse.json(
            { error: `Błąd serwera: ${error instanceof Error ? error.message : "nieznany"}` },
            { status: 500 }
        );
    }
}
