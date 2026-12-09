import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { AzkabanEvent } from "@/models/AzkabanEvent";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const activeEvent = await AzkabanEvent.findOne({ active: true })
      .sort({ createdAt: -1 })
      .lean();

    if (!activeEvent) {
      return NextResponse.json(
        { event: null },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const currentUserId = auth.user._id.toString();
    const serializedResults = (activeEvent.results ?? []).map((r) => ({
      userId: r.userId.toString(),
      username: r.username,
      house: r.house ?? null,
      outcomeTitle: r.outcomeTitle,
      outcomeDescription: r.outcomeDescription ?? "",
      outcomeEmoji: r.outcomeEmoji ?? "⚡",
      outcomeKind: r.outcomeKind ?? "special",
      points: r.points,
      rolledAt: r.rolledAt ? new Date(r.rolledAt).toISOString() : new Date().toISOString(),
    }));

    const myResult =
      serializedResults.find((r) => r.userId === currentUserId) ?? null;

    return NextResponse.json(
      {
        event: {
          id: activeEvent._id.toString(),
          active: Boolean(activeEvent.active),
          title: activeEvent.title,
          description: activeEvent.description ?? "",
          pool: activeEvent.pool ?? [],
          results: serializedResults.sort(
            (a, b) => new Date(b.rolledAt).getTime() - new Date(a.rolledAt).getTime()
          ),
          hasRolled: Boolean(myResult),
          myResult,
          createdByName: activeEvent.createdByName,
          createdAt: activeEvent.createdAt
            ? new Date(activeEvent.createdAt).toISOString()
            : new Date().toISOString(),
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("GET /api/azkaban/active error:", error);
    return NextResponse.json(
      { error: "Error al comprobar el evento de Azkaban." },
      { status: 500 }
    );
  }
}
