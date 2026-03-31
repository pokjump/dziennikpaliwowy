import { NextResponse } from "next/server";
import { readDbAsync, writeDbAsync } from "@/lib/db";

export async function DELETE(
    _request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const db = await readDbAsync();

        const index = db.reminders.findIndex((r) => r.id === id);
        if (index === -1) {
            return NextResponse.json(
                { error: "Przypomnienie nie zostało znalezione." },
                { status: 404 }
            );
        }

        db.reminders.splice(index, 1);
        await writeDbAsync(db);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("DELETE /api/reminders/[id] error:", error);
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
        const db = await readDbAsync();

        const reminder = db.reminders.find((r) => r.id === id);
        if (!reminder) {
            return NextResponse.json(
                { error: "Przypomnienie nie zostało znalezione." },
                { status: 404 }
            );
        }

        if (body.title !== undefined) reminder.title = body.title.trim();
        if (body.type !== undefined) reminder.type = body.type;
        if (body.dueDate !== undefined) reminder.dueDate = body.dueDate;
        if (body.done !== undefined) reminder.done = body.done;
        if (body.mileageTarget !== undefined) reminder.mileageTarget = body.mileageTarget;
        if (body.triggerType !== undefined) reminder.triggerType = body.triggerType;

        await writeDbAsync(db);
        return NextResponse.json(reminder);
    } catch (error) {
        console.error("PUT /api/reminders/[id] error:", error);
        return NextResponse.json(
            { error: `Błąd serwera: ${error instanceof Error ? error.message : "nieznany"}` },
            { status: 500 }
        );
    }
}
