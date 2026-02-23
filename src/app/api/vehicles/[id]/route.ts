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
    db.favoriteRoutes = db.favoriteRoutes.filter((r) => r.vehicleId !== id);
    db.reminders = db.reminders.filter((r) => r.vehicleId !== id);
    await writeDbAsync(db);

    return NextResponse.json({ success: true });
}

export async function PUT(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const body = await request.json();
        const { brand, model, fuelType, tankCapacity, secondaryTankCapacity } = body;

        const db = await readDbAsync();
        const vehicle = db.vehicles.find((v) => v.id === id);
        if (!vehicle) {
            return NextResponse.json(
                { error: "Pojazd nie został znaleziony." },
                { status: 404 }
            );
        }

        if (brand) vehicle.brand = brand.trim();
        if (model) vehicle.model = model.trim();

        const validFuelTypes = ["benzyna", "diesel", "lpg"];
        if (fuelType && validFuelTypes.includes(fuelType)) {
            vehicle.fuelType = fuelType;
            if (fuelType === "lpg") {
                vehicle.secondaryFuelType = "benzyna";
                if (secondaryTankCapacity) {
                    vehicle.secondaryTankCapacity = Number(secondaryTankCapacity);
                }
            } else {
                vehicle.secondaryFuelType = null;
                vehicle.secondaryTankCapacity = null;
            }
        }

        if (tankCapacity) {
            const tankCap = Number(tankCapacity);
            if (!isNaN(tankCap) && tankCap > 0) {
                vehicle.tankCapacity = tankCap;
            }
        }

        await writeDbAsync(db);
        return NextResponse.json(vehicle);
    } catch (error) {
        console.error("PUT /api/vehicles/[id] error:", error);
        return NextResponse.json(
            { error: `Błąd serwera: ${error instanceof Error ? error.message : "nieznany"}` },
            { status: 500 }
        );
    }
}
