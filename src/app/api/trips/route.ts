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
        const trips = db.trips
            .filter((t) => t.vehicleId === vehicleId)
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        return NextResponse.json(trips);
    } catch (error) {
        console.error("GET /api/trips error:", error);
        return NextResponse.json({ error: "Błąd serwera." }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const {
            vehicleId,
            date,
            startAddress,
            endAddress,
            startCoords,
            endCoords,
            waypoints,
            distanceKm,
            durationMin,
            routeGeometry,
        } = body;

        if (
            !vehicleId ||
            !date ||
            !startAddress ||
            !endAddress ||
            !startCoords ||
            !endCoords ||
            !distanceKm
        ) {
            return NextResponse.json(
                { error: "Wszystkie pola są wymagane." },
                { status: 400 }
            );
        }

        const db = await readDbAsync();

        const vehicle = db.vehicles.find((v) => v.id === vehicleId);
        if (!vehicle) {
            return NextResponse.json(
                { error: "Pojazd nie został znaleziony." },
                { status: 404 }
            );
        }

        let estimatedFuelCost: number | null = null;
        const vehicleEntries = db.fuelEntries
            .filter((e) => e.vehicleId === vehicleId && e.consumption !== null);

        if (vehicleEntries.length > 0) {
            const avgConsumption =
                vehicleEntries.reduce((sum, e) => sum + (e.consumption || 0), 0) /
                vehicleEntries.length;
            const lastEntry = db.fuelEntries
                .filter((e) => e.vehicleId === vehicleId)
                .sort((a, b) => b.odometer - a.odometer)[0];
            const pricePerLiter = lastEntry?.pricePerLiter || 6.5;
            estimatedFuelCost =
                Math.round(((distanceKm * avgConsumption) / 100) * pricePerLiter * 100) / 100;
        }

        const trip = {
            id: crypto.randomUUID(),
            vehicleId,
            date,
            startAddress,
            endAddress,
            startCoords,
            endCoords,
            waypoints: Array.isArray(waypoints) ? waypoints : [],
            distanceKm: Number(distanceKm),
            durationMin: Number(durationMin) || 0,
            estimatedFuelCost,
            routeGeometry: routeGeometry || "",
            createdAt: new Date().toISOString(),
        };

        db.trips.push(trip);
        await writeDbAsync(db);

        return NextResponse.json(trip, { status: 201 });
    } catch (error) {
        console.error("POST /api/trips error:", error);
        return NextResponse.json(
            { error: `Błąd serwera: ${error instanceof Error ? error.message : "nieznany"}` },
            { status: 500 }
        );
    }
}
