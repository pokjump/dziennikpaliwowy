import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface FuelPrices {
    benzyna95: number | null;
    diesel: number | null;
    lpg: number | null;
    lastUpdated: string;
}

let cachedPrices: FuelPrices | null = null;
let cacheTimestamp = 0;
const CACHE_TTL = 3600_000;

async function scrapeFuelPrices(): Promise<FuelPrices> {
    try {
        const res = await fetch("https://www.autocentrum.pl/paliwa/ceny-paliw/", {
            headers: {
                "User-Agent": "DzienniczekPaliwowy/1.0",
                "Accept": "text/html",
            },
        });

        if (res.ok) {
            const html = await res.text();

            const benzyna95Match = html.match(/Benzyna\s*95[\s\S]*?(\d+[.,]\d{2})\s*zł/i)
                || html.match(/Pb\s*95[\s\S]*?(\d+[.,]\d{2})/i);
            const dieselMatch = html.match(/Diesel[\s\S]*?(\d+[.,]\d{2})\s*zł/i)
                || html.match(/ON[\s\S]*?(\d+[.,]\d{2})/i);
            const lpgMatch = html.match(/LPG[\s\S]*?(\d+[.,]\d{2})\s*zł/i)
                || html.match(/LPG[\s\S]*?(\d+[.,]\d{2})/i);

            const parsePrice = (match: RegExpMatchArray | null): number | null => {
                if (!match) return null;
                const val = parseFloat(match[1].replace(",", "."));
                return isNaN(val) || val < 1 || val > 15 ? null : val;
            };

            const prices = {
                benzyna95: parsePrice(benzyna95Match),
                diesel: parsePrice(dieselMatch),
                lpg: parsePrice(lpgMatch),
                lastUpdated: new Date().toISOString(),
            };

            if (prices.benzyna95 || prices.diesel || prices.lpg) {
                return prices;
            }
        }
    } catch (error) {
        console.error("Scrape error:", error);
    }

    return {
        benzyna95: 6.45,
        diesel: 6.30,
        lpg: 2.85,
        lastUpdated: new Date().toISOString(),
    };
}

export async function GET() {
    try {
        const now = Date.now();

        if (cachedPrices && (now - cacheTimestamp) < CACHE_TTL) {
            return NextResponse.json(cachedPrices);
        }

        cachedPrices = await scrapeFuelPrices();
        cacheTimestamp = now;

        return NextResponse.json(cachedPrices);
    } catch (error) {
        console.error("GET /api/fuel-prices error:", error);
        return NextResponse.json({
            benzyna95: 6.45,
            diesel: 6.30,
            lpg: 2.85,
            lastUpdated: new Date().toISOString(),
        });
    }
}
