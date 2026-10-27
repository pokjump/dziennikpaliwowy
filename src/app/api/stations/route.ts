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
    remark?: string;
}

interface NominatimPlace {
    osm_type: string;
    osm_id: number;
    lat: string;
    lon: string;
    name?: string;
    address?: Record<string, string>;
    extratags?: Record<string, string> | null;
}

const USER_AGENT = "DziennikPaliwowy/1.0 (fuel station finder; contact: app)";

const OVERPASS_ENDPOINTS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
];

const HEDGE_DELAY_MS = 2500;
const ENDPOINT_TIMEOUT_MS = 10000;

async function fetchOverpass(endpoint: string, query: string, signal: AbortSignal): Promise<OverpassResponse> {
    const res = await fetch(endpoint, {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            "User-Agent": USER_AGENT,
        },
        body: `data=${encodeURIComponent(query)}`,
        cache: "no-store",
        signal: AbortSignal.any([signal, AbortSignal.timeout(ENDPOINT_TIMEOUT_MS)]),
    });

    if (!res.ok) throw new Error(`${endpoint} responded ${res.status}`);

    const data = (await res.json()) as OverpassResponse;
    if (data.remark && /error/i.test(data.remark)) {
        throw new Error(`${endpoint}: ${data.remark}`);
    }
    return data;
}

async function queryOverpass(query: string): Promise<OverpassResponse> {
    const controller = new AbortController();
    const attempts: Promise<OverpassResponse>[] = [];
    for (const endpoint of OVERPASS_ENDPOINTS) {
        const previous = attempts[attempts.length - 1];
        attempts.push(
            (async () => {
                if (previous) {
                    await Promise.race([
                        new Promise((r) => setTimeout(r, HEDGE_DELAY_MS)),
                        previous.catch(() => undefined),
                    ]);
                }
                if (controller.signal.aborted) throw new Error("cancelled");
                return fetchOverpass(endpoint, query, controller.signal);
            })()
        );
    }

    try {
        return await Promise.any(attempts);
    } catch (error) {
        const errors = error instanceof AggregateError ? error.errors : [error];
        console.error("All Overpass endpoints failed:", errors.map(String));
        throw new Error("All Overpass endpoints failed");
    } finally {
        controller.abort();
    }
}

async function queryNominatim(lat: number, lon: number, radiusKm: number): Promise<OverpassElement[]> {
    const dLat = radiusKm / 111.32;
    const dLon = radiusKm / (111.32 * Math.cos((lat * Math.PI) / 180));
    const params = new URLSearchParams({
        amenity: "fuel",
        format: "jsonv2",
        viewbox: `${lon - dLon},${lat + dLat},${lon + dLon},${lat - dLat}`,
        bounded: "1",
        limit: "40",
        addressdetails: "1",
        extratags: "1",
    });
    const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
        headers: { "User-Agent": USER_AGENT, "Accept-Language": "pl" },
        cache: "no-store",
        signal: AbortSignal.timeout(ENDPOINT_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`Nominatim responded ${res.status}`);

    const places = (await res.json()) as NominatimPlace[];
    return places.map((p) => ({
        id: p.osm_id,
        lat: Number(p.lat),
        lon: Number(p.lon),
        tags: {
            ...(p.extratags ?? {}),
            ...(p.name ? { name: p.name } : {}),
            ...(p.address?.road ? { "addr:street": p.address.road } : {}),
            ...(p.address?.house_number ? { "addr:housenumber": p.address.house_number } : {}),
        },
    }));
}

async function findFuelElements(lat: number, lon: number, radius: number): Promise<OverpassElement[]> {
    const query = `[out:json][timeout:15];(node["amenity"="fuel"](around:${radius},${lat},${lon});way["amenity"="fuel"](around:${radius},${lat},${lon}););out center body;`;
    try {
        return (await queryOverpass(query)).elements || [];
    } catch (overpassError) {
        try {
            return await queryNominatim(lat, lon, radius / 1000);
        } catch (nominatimError) {
            console.error("Nominatim fallback failed:", nominatimError);
            throw overpassError;
        }
    }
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

    try {
        const elements = await findFuelElements(latNum, lonNum, safeRadius);
        const origin = { lat: latNum, lon: lonNum };

        const stations: FuelStation[] = elements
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
