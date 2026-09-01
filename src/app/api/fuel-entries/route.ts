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
        const entries = db.fuelEntries
            .filter((e) => e.vehicleId === vehicleId)
            .sort((a, b) => b.odometer - a.odometer);
        return NextResponse.json(entries);
    } catch (error) {
        console.error("GET /api/fuel-entries error:", error);
        return NextResponse.json({ error: "Błąd serwera." }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { vehicleId, date, odometer, liters, pricePerLiter, fullTank, fuelType, lpgRanOut, kmOnBenzynaAfterLpgOut } = body;

        if (!vehicleId || !date || odometer == null || !liters || !pricePerLiter) {
            return NextResponse.json(
                { error: "Wszystkie pola formularza są wymagane." },
                { status: 400 }
            );
        }

        const odometerNum = Number(odometer);
        const litersNum = Number(liters);
        const priceNum = Number(pricePerLiter);

        if (isNaN(odometerNum) || odometerNum <= 0) {
            return NextResponse.json(
                { error: "Stan licznika musi być liczbą większą od 0." },
                { status: 400 }
            );
        }

        if (isNaN(litersNum) || litersNum <= 0) {
            return NextResponse.json(
                { error: "Ilość litrów musi być liczbą większą od 0." },
                { status: 400 }
            );
        }

        if (isNaN(priceNum) || priceNum <= 0) {
            return NextResponse.json(
                { error: "Cena za litr musi być liczbą większą od 0." },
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

        const entryFuelType = fuelType || vehicle.fuelType;
        const isLpgRanOut = lpgRanOut === true;
        const kmOnBenzynaAfterLpgOutNum = isLpgRanOut ? Math.max(0, Number(kmOnBenzynaAfterLpgOut) || 0) : 0;

        const sameFuelEntries = db.fuelEntries
            .filter((e) => e.vehicleId === vehicleId && e.fuelType === entryFuelType)
            .sort((a, b) => a.odometer - b.odometer);

        if (sameFuelEntries.length > 0) {
            const lastEntry = sameFuelEntries[sameFuelEntries.length - 1];
            if (odometerNum <= lastEntry.odometer) {
                return NextResponse.json(
                    {
                        error: `Stan licznika (${odometerNum} km) musi być wyższy niż przy ostatnim tankowaniu tego paliwa (${lastEntry.odometer} km).`,
                    },
                    { status: 400 }
                );
            }
        }

        let consumption: number | null = null;
        const isFullTank = fullTank === true;

        if (isFullTank && sameFuelEntries.length > 0) {
            const lastFullTank = [...sameFuelEntries].reverse().find((e) => e.fullTank);

            if (lastFullTank) {
                const entriesBetween = sameFuelEntries.filter(
                    (e) => e.odometer > lastFullTank.odometer && e.odometer < odometerNum
                );
                const totalLiters = entriesBetween.reduce((sum, e) => sum + e.liters, 0) + litersNum;

                let distance = odometerNum - lastFullTank.odometer;
                if (entryFuelType === "lpg") {
                    const benzynaKmDeduction =
                        entriesBetween.reduce((sum, e) => sum + (e.kmOnBenzynaAfterLpgOut || 0), 0) +
                        kmOnBenzynaAfterLpgOutNum;
                    distance -= benzynaKmDeduction;
                }

                if (distance > 0) {
                    consumption = Math.round((totalLiters / distance) * 100 * 100) / 100;
                }
            }
        }

        const totalCost = Math.round(litersNum * priceNum * 100) / 100;

        const entry = {
            id: crypto.randomUUID(),
            vehicleId,
            date,
            odometer: odometerNum,
            liters: litersNum,
            pricePerLiter: priceNum,
            totalCost,
            consumption,
            fullTank: isFullTank,
            fuelType: entryFuelType,
            lpgRanOut: entryFuelType === "lpg" ? isLpgRanOut : false,
            kmOnBenzynaAfterLpgOut: entryFuelType === "lpg" && isLpgRanOut ? kmOnBenzynaAfterLpgOutNum : null,
            createdAt: new Date().toISOString(),
        };

        db.fuelEntries.push(entry);
        await writeDbAsync(db);

        return NextResponse.json(entry, { status: 201 });
    } catch (error) {
        console.error("POST /api/fuel-entries error:", error);
        return NextResponse.json(
            { error: `Błąd serwera: ${error instanceof Error ? error.message : "nieznany"}` },
            { status: 500 }
        );
    }
}
