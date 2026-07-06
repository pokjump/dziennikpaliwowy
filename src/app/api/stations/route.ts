import { NextRequest, NextResponse } from "next/server";
import type { FuelStation } from "@/lib/types";

export const dynamic = "force-dynamic";

interface OverpassElement {
    id: number;
    lat?: number;
    lon?: number;
    tags?: Record<string, string>;
}

interface OverpassResponse {
    elements: OverpassElement[];
}

const OVERPASS_ENDPOINTS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
];

async function queryOverpass(query: string): Promise<OverpassResponse> {
    let lastError: unknown = null;

    for (const endpoint of OVERPASS_ENDPOINTS) {
        try {
            const res = await fetch(endpoint, {
                method: "POST",
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                body: `data=${encodeURIComponent(query)}`,
                cache: "no-store",
                signal: AbortSignal.timeout(12000),
            });

            if (!res.ok) {
                lastError = new Error(`${endpoint} responded ${res.status}`);
                continue;
            }

            return (await res.json()) as OverpassResponse;
        } catch (error) {
            lastError = error;
        }
    }

    throw lastError instanceof Error ? lastError : new Error("All Overpass endpoints failed");
}

export async function GET(request: NextRequest) {
    const lat = request.nextUrl.searchParams.get("lat");
    const lon = request.nextUrl.searchParams.get("lon");
    const radius = request.nextUrl.searchParams.get("radius") || "5000";

    const latNum = Number(lat);
    const lonNum = Number(lon);
    const radiusNum = Number(radius);

    if (!lat || !lon || isNaN(latNum) || isNaN(lonNum)) {
        return NextResponse.json(
            { error: "Parametry lat i lon są wymagane." },
            { status: 400 }
        );
    }

    const safeRadius = Math.min(isNaN(radiusNum) ? 5000 : radiusNum, 20000);
    const query = `[out:json][timeout:15];node["amenity"="fuel"](around:${safeRadius},${latNum},${lonNum});out body;`;

    try {
        const data = await queryOverpass(query);

        const stations: FuelStation[] = (data.elements || [])
            .filter((el) => el.lat != null && el.lon != null)
            .map((el) => {
                const tags = el.tags || {};
                const address = [tags["addr:street"], tags["addr:housenumber"]]
                    .filter(Boolean)
                    .join(" ");
                return {
                    id: String(el.id),
                    lat: el.lat as number,
                    lon: el.lon as number,
                    name: tags.name || tags.brand || "Stacja paliw",
                    brand: tags.brand || null,
                    address: address || null,
                };
            });

        return NextResponse.json(stations);
    } catch (error) {
        console.error("GET /api/stations error:", error);
        return NextResponse.json(
            { error: "Nie udało się pobrać listy stacji paliw. Spróbuj ponownie później." },
            { status: 502 }
        );
    }
}
