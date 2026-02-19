import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
    const diagnostics: Record<string, string> = {};

    diagnostics.hasUrl = process.env.KV_REST_API_URL ? "yes" : "no";
    diagnostics.hasToken = process.env.KV_REST_API_TOKEN ? "yes" : "no";
    diagnostics.nodeVersion = process.version;

    if (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
        try {
            const res = await fetch(`${process.env.KV_REST_API_URL}/ping`, {
                headers: { Authorization: `Bearer ${process.env.KV_REST_API_TOKEN}` },
                cache: "no-store",
            });
            const json = await res.json();
            diagnostics.upstashPing = json.result || "failed";
            diagnostics.upstashStatus = String(res.status);
        } catch (error) {
            diagnostics.upstashPing = "error";
            diagnostics.upstashError = error instanceof Error ? error.message : "unknown";
        }

        try {
            const res = await fetch(`${process.env.KV_REST_API_URL}/set/test_key`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${process.env.KV_REST_API_TOKEN}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ test: true }),
                cache: "no-store",
            });
            diagnostics.upstashSet = String(res.status);
        } catch (error) {
            diagnostics.upstashSet = error instanceof Error ? error.message : "error";
        }
    }

    return NextResponse.json(diagnostics);
}
