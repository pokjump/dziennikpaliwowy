import { NextResponse } from "next/server";
import { readDbAsync, writeDbAsync } from "@/lib/db";

export async function DELETE(
    _request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params;
    const db = await readDbAsync();

    const tripIndex = db.trips.findIndex((t) => t.id === id);
    if (tripIndex === -1) {
        return NextResponse.json(
            { error: "Podróż nie została znaleziona." },
            { status: 404 }
        );
    }

    db.trips.splice(tripIndex, 1);
    await writeDbAsync(db);

    return NextResponse.json({ success: true });
}
