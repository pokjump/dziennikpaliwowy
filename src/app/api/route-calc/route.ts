import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
    const points = request.nextUrl.searchParams.get("points");

    if (!points) {
        return NextResponse.json(
            { error: "Parametr points jest wymagany (format: lat,lng;lat,lng;...). Minimum 2 punkty." },
            { status: 400 }
        );
    }

    const coords = points.split(";").map((p) => {
        const [lat, lng] = p.split(",").map(Number);
        return { lat, lng };
    });

    if (coords.length < 2 || coords.some((c) => isNaN(c.lat) || isNaN(c.lng))) {
        return NextResponse.json(
            { error: "Nieprawidłowy format współrzędnych. Wymagane minimum 2 punkty." },
            { status: 400 }
        );
    }

    try {
        const osrmCoords = coords.map((c) => `${c.lng},${c.lat}`).join(";");
        const res = await fetch(
            `https://router.project-osrm.org/route/v1/driving/${osrmCoords}?overview=full&geometries=polyline`,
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
