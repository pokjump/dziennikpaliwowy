import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
    const start = request.nextUrl.searchParams.get("start");
    const end = request.nextUrl.searchParams.get("end");

    if (!start || !end) {
        return NextResponse.json(
            { error: "Parametry start i end są wymagane (format: lat,lng)." },
            { status: 400 }
        );
    }

    const [startLat, startLng] = start.split(",").map(Number);
    const [endLat, endLng] = end.split(",").map(Number);

    if ([startLat, startLng, endLat, endLng].some(isNaN)) {
        return NextResponse.json(
            { error: "Nieprawidłowy format współrzędnych." },
            { status: 400 }
        );
    }

    try {
        const res = await fetch(
            `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=polyline`,
            {
                headers: {
                    "User-Agent": "DzienniczekPaliwowy/1.0",
                },
            }
        );

        if (!res.ok) {
            return NextResponse.json(
                { error: "Błąd obliczania trasy." },
                { status: 502 }
            );
        }

        const data = await res.json();

        if (!data.routes || data.routes.length === 0) {
            return NextResponse.json(
                { error: "Nie znaleziono trasy." },
                { status: 404 }
            );
        }

        const route = data.routes[0];

        return NextResponse.json({
            distanceKm: Math.round((route.distance / 1000) * 10) / 10,
            durationMin: Math.round(route.duration / 60),
            geometry: route.geometry,
        });
    } catch {
        return NextResponse.json(
            { error: "Nie udało się obliczyć trasy." },
            { status: 500 }
        );
    }
}
