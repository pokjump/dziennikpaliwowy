import { NextRequest, NextResponse } from "next/server";
import { haversineKm } from "@/lib/geo";
import type { FuelStation } from "@/lib/types";

export const dynamic = "force-dynamic";

interface OverpassElement {
    id: number;
    lat?: number;
    lon?: number;
    center?: { lat: number; lon: number };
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
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded",
                    "User-Agent": "DziennikPaliwowy/1.0 (fuel station finder; contact: app)",
                },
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

function deriveServices(tags: Record<string, string>): string[] {
    const services: string[] = [];
    if (tags["fuel:lpg"] === "yes" || tags["fuel:LPG"] === "yes") services.push("lpg");
    if (tags["fuel:diesel"] === "yes") services.push("diesel");
    if (tags["fuel:e85"] === "yes") services.push("e85");
    if (tags["fuel:electricity"] === "yes" || tags["charging"] === "yes") services.push("ev");
    if (tags["compressed_air"] === "yes") services.push("air");
    return services;
}

export async function GET(request: NextRequest) {
    const lat = request.nextUrl.searchParams.get("lat");
    const lon = request.nextUrl.searchParams.get("lon");
    const radius = request.nextUrl.searchParams.get("radius") || "5000";
    const limit = 30;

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
    const radiusKm = safeRadius / 1000;
    const query = `[out:json][timeout:15];(node["amenity"="fuel"](around:${safeRadius},${latNum},${lonNum});way["amenity"="fuel"](around:${safeRadius},${latNum},${lonNum}););out center body;`;

    try {
        const data = await queryOverpass(query);
        const origin = { lat: latNum, lon: lonNum };

        const stations: FuelStation[] = (data.elements || [])
            .map((el) => {
                const elat = el.lat ?? el.center?.lat;
                const elon = el.lon ?? el.center?.lon;
                if (elat == null || elon == null) return null;
                const tags = el.tags || {};
                const address = [tags["addr:street"], tags["addr:housenumber"]]
                    .filter(Boolean)
                    .join(" ");
                return {
                    id: String(el.id),
                    lat: elat,
                    lon: elon,
                    name: tags.name || tags.brand || "Stacja paliw",
                    brand: tags.brand || null,
                    address: address || null,
                    services: deriveServices(tags),
                    is24h: tags["opening_hours"] === "24/7",
                    distanceKm: haversineKm(origin, { lat: elat, lon: elon }),
                } as FuelStation;
            })
            .filter((s): s is FuelStation => s !== null && s.distanceKm <= radiusKm)
            .sort((a, b) => a.distanceKm - b.distanceKm)
            .slice(0, limit);

        return NextResponse.json(stations);
    } catch (error) {
        console.error("GET /api/stations error:", error);
        return NextResponse.json(
            { error: "Nie udało się pobrać listy stacji paliw. Spróbuj ponownie później." },
            { status: 502 }
        );
    }
}
