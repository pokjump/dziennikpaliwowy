import { NextResponse } from "next/server";
import { deleteVehicle, getVehicle, updateVehicle } from "@/lib/db";
import { parseParkingFields } from "@/lib/parking";

export async function DELETE(
    _request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;

        const removed = await deleteVehicle(id);
        if (!removed) {
            return NextResponse.json(
                { error: "Pojazd nie został znaleziony." },
                { status: 404 }
            );
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("DELETE /api/vehicles/[id] error:", error);
        return NextResponse.json(
            { error: `Błąd serwera: ${error instanceof Error ? error.message : "nieznany"}` },
            { status: 500 }
        );
    }
}

export async function PUT(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const body = await request.json();
        const { brand, model, fuelType, tankCapacity, secondaryTankCapacity } = body;

        const vehicle = await getVehicle(id);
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

        if ("plateNumber" in body || "parkingEmail" in body) {
            const parking = parseParkingFields(body);
            if ("error" in parking) {
                return NextResponse.json({ error: parking.error }, { status: 400 });
            }
            vehicle.plateNumber = parking.plateNumber;
            vehicle.parkingEmail = parking.parkingEmail;
        }

        await updateVehicle(vehicle);
        return NextResponse.json(vehicle);
    } catch (error) {
        console.error("PUT /api/vehicles/[id] error:", error);
        return NextResponse.json(
            { error: `Błąd serwera: ${error instanceof Error ? error.message : "nieznany"}` },
            { status: 500 }
        );
    }
}
