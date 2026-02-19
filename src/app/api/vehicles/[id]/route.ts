import { NextResponse } from "next/server";
import { readDbAsync, writeDbAsync } from "@/lib/db";

export async function DELETE(
    _request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params;
    const db = await readDbAsync();

    const vehicleIndex = db.vehicles.findIndex((v) => v.id === id);
    if (vehicleIndex === -1) {
        return NextResponse.json(
            { error: "Pojazd nie został znaleziony." },
            { status: 404 }
        );
    }

    db.vehicles.splice(vehicleIndex, 1);
    db.fuelEntries = db.fuelEntries.filter((e) => e.vehicleId !== id);
    db.trips = db.trips.filter((t) => t.vehicleId !== id);
    await writeDbAsync(db);

    return NextResponse.json({ success: true });
}
