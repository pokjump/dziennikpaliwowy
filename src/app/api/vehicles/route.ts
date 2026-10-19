import { NextResponse } from "next/server";
import { insertVehicle, listVehicles } from "@/lib/db";
import { parseParkingFields } from "@/lib/parking";
import type { Vehicle } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
    try {
        return NextResponse.json(await listVehicles());
    } catch (error) {
        console.error("GET /api/vehicles error:", error);
        return NextResponse.json(
            { error: "Błąd serwera przy pobieraniu pojazdów." },
            { status: 500 }
        );
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { brand, model, fuelType, tankCapacity, secondaryTankCapacity } = body;

        if (!brand || !model) {
            return NextResponse.json(
                { error: "Marka i model są wymagane." },
                { status: 400 }
            );
        }

        const validFuelTypes = ["benzyna", "diesel", "lpg"];
        if (!fuelType || !validFuelTypes.includes(fuelType)) {
            return NextResponse.json(
                { error: "Rodzaj paliwa jest wymagany (benzyna, diesel lub lpg)." },
                { status: 400 }
            );
        }

        const tankCap = Number(tankCapacity);
        if (!tankCapacity || isNaN(tankCap) || tankCap <= 0) {
            return NextResponse.json(
                { error: "Pojemność zbiornika musi być liczbą większą od 0." },
                { status: 400 }
            );
        }

        let secondaryTankCap: number | null = null;
        if (fuelType === "lpg") {
            secondaryTankCap = Number(secondaryTankCapacity);
            if (!secondaryTankCapacity || isNaN(secondaryTankCap) || secondaryTankCap <= 0) {
                return NextResponse.json(
                    { error: "Pojemność zbiornika benzyny musi być liczbą większą od 0." },
                    { status: 400 }
                );
            }
        }

        const parking = parseParkingFields(body);
        if ("error" in parking) {
            return NextResponse.json({ error: parking.error }, { status: 400 });
        }

        const vehicle: Vehicle = {
            id: crypto.randomUUID(),
            brand: brand.trim(),
            model: model.trim(),
            fuelType,
            tankCapacity: tankCap,
            secondaryFuelType: fuelType === "lpg" ? "benzyna" : null,
            secondaryTankCapacity: secondaryTankCap,
            createdAt: new Date().toISOString(),
            unlockedAt: null,
            ...parking,
        };

        await insertVehicle(vehicle);

        return NextResponse.json(vehicle, { status: 201 });
    } catch (error) {
        console.error("POST /api/vehicles error:", error);
        return NextResponse.json(
            { error: `Błąd serwera: ${error instanceof Error ? error.message : "nieznany"}` },
            { status: 500 }
        );
    }
}
