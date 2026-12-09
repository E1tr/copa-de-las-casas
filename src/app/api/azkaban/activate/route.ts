import { NextResponse } from "next/server";
import { requireDirector } from "@/lib/auth";
import { resolveAzkabanPool } from "@/lib/azkaban-cards";
import { closeActiveAzkabanEvents } from "@/lib/azkaban-close";
import { AzkabanEvent } from "@/models/AzkabanEvent";

export async function POST(request: Request) {
  // RBAC ESTRICTO: Solo el Director puede activar la Carta de Azkaban
  const auth = await requireDirector();
  if (auth.error) return auth.error;

  try {
    let body: Record<string, unknown> = {};
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      body = {};
    }

    const rawTitle = typeof body.title === "string" ? body.title.trim() : "";
    const title =
      rawTitle.length >= 2
        ? rawTitle.slice(0, 120)
        : "Carta de Azkaban - Reto Relámpago";

    const description =
      typeof body.description === "string"
        ? body.description.trim().slice(0, 280)
        : "";

    const pool = resolveAzkabanPool(body.cardIds);

    // Cerrar cualquier evento anterior (aplicando su ajuste proporcional si procede)
    await closeActiveAzkabanEvents(auth.user);

    const created = await AzkabanEvent.create({
      active: true,
      title,
      description,
      pool,
      results: [],
      createdBy: auth.user._id,
      createdByName: auth.user.username,
      closedAt: null,
    });

    return NextResponse.json(
      {
        event: {
          id: created._id.toString(),
          active: created.active,
          title: created.title,
          description: created.description,
          pool: created.pool,
          results: [],
          hasRolled: false,
          myResult: null,
          createdByName: created.createdByName,
          createdAt: created.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/azkaban/activate error:", error);
    return NextResponse.json(
      { error: "No se pudo activar la Carta de Azkaban." },
      { status: 500 }
    );
  }
}
