import { NextResponse } from "next/server";
import { readDbAsync, writeDbAsync } from "@/lib/db";

export async function DELETE(
    _request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const db = await readDbAsync();

        const entryIndex = db.fuelEntries.findIndex((e) => e.id === id);
        if (entryIndex === -1) {
            return NextResponse.json(
                { error: "Wpis nie został znaleziony." },
                { status: 404 }
            );
        }

        db.fuelEntries.splice(entryIndex, 1);
        await writeDbAsync(db);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("DELETE /api/fuel-entries/[id] error:", error);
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
        const { date, odometer, liters, pricePerLiter, fullTank, fuelType, lpgRanOut, kmOnBenzynaAfterLpgOut } = body;

        const db = await readDbAsync();
        const entry = db.fuelEntries.find((e) => e.id === id);
        if (!entry) {
            return NextResponse.json(
                { error: "Wpis nie został znaleziony." },
                { status: 404 }
            );
        }

        if (date) entry.date = date;
        if (odometer != null) {
            const odometerNum = Number(odometer);
            if (!isNaN(odometerNum) && odometerNum > 0) {
                entry.odometer = odometerNum;
            }
        }
        if (liters != null) {
            const litersNum = Number(liters);
            if (!isNaN(litersNum) && litersNum > 0) {
                entry.liters = litersNum;
            }
        }
        if (pricePerLiter != null) {
            const priceNum = Number(pricePerLiter);
            if (!isNaN(priceNum) && priceNum > 0) {
                entry.pricePerLiter = priceNum;
            }
        }
        if (fullTank !== undefined) {
            entry.fullTank = fullTank === true;
        }
        if (fuelType) {
            entry.fuelType = fuelType;
        }
        if (lpgRanOut !== undefined) {
            entry.lpgRanOut = entry.fuelType === "lpg" ? lpgRanOut === true : false;
        }
        if (kmOnBenzynaAfterLpgOut !== undefined) {
            entry.kmOnBenzynaAfterLpgOut =
                entry.fuelType === "lpg" && entry.lpgRanOut
                    ? Math.max(0, Number(kmOnBenzynaAfterLpgOut) || 0)
                    : null;
        }

        entry.totalCost = Math.round(entry.liters * entry.pricePerLiter * 100) / 100;

        if (entry.fullTank) {
            const vehicle = db.vehicles.find((v) => v.id === entry.vehicleId);
            if (vehicle) {
                const sameFuelEntries = db.fuelEntries
                    .filter((e) => e.vehicleId === entry.vehicleId && e.fuelType === entry.fuelType)
                    .sort((a, b) => a.odometer - b.odometer);

                const currentIndex = sameFuelEntries.findIndex((e) => e.id === entry.id);
                if (currentIndex > 0) {
                    const prevFullTank = [...sameFuelEntries.slice(0, currentIndex)].reverse().find((e) => e.fullTank);
                    if (prevFullTank) {
                        const entriesBetween = sameFuelEntries.filter(
                            (e) => e.odometer > prevFullTank.odometer && e.odometer < entry.odometer
                        );
                        const totalLiters = entriesBetween.reduce((sum, e) => sum + e.liters, 0) + entry.liters;

                        let distance = entry.odometer - prevFullTank.odometer;
                        if (entry.fuelType === "lpg") {
                            const benzynaKmDeduction =
                                entriesBetween.reduce((sum, e) => sum + (e.kmOnBenzynaAfterLpgOut || 0), 0) +
                                (entry.kmOnBenzynaAfterLpgOut || 0);
                            distance -= benzynaKmDeduction;
                        }

                        if (distance > 0) {
                            entry.consumption = Math.round((totalLiters / distance) * 100 * 100) / 100;
                        }
                    }
                }
            }
        }

        await writeDbAsync(db);
        return NextResponse.json(entry);
    } catch (error) {
        console.error("PUT /api/fuel-entries/[id] error:", error);
        return NextResponse.json(
            { error: `Błąd serwera: ${error instanceof Error ? error.message : "nieznany"}` },
            { status: 500 }
        );
    }
}
