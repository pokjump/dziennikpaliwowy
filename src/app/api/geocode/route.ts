import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
    const query = request.nextUrl.searchParams.get("q");

    if (!query || query.trim().length < 2) {
        return NextResponse.json([]);
    }

    try {
        const res = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=8&addressdetails=1&countrycodes=pl&dedupe=1`,
            {
                headers: {
                    "User-Agent": "DzienniczekPaliwowy/1.0",
                    "Accept-Language": "pl",
                },
            }
        );

        if (!res.ok) {
            return NextResponse.json(
                { error: "Błąd geocodingu." },
                { status: 502 }
            );
        }

        const data = await res.json();

        const results = data.map((item: { display_name: string; lat: string; lon: string }) => ({
            displayName: item.display_name,
            lat: parseFloat(item.lat),
            lng: parseFloat(item.lon),
        }));

        return NextResponse.json(results);
    } catch {
        return NextResponse.json(
            { error: "Nie udało się wyszukać adresu." },
            { status: 500 }
        );
    }
}
