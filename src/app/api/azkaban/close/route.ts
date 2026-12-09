import { NextResponse } from "next/server";
import { requireDirector } from "@/lib/auth";
import { closeActiveAzkabanEvents } from "@/lib/azkaban-close";

export async function POST() {
  // RBAC ESTRICTO: Solo el Director puede cerrar la Carta de Azkaban
  const auth = await requireDirector();
  if (auth.error) return auth.error;

  try {
    const { closedCount, adjustments } = await closeActiveAzkabanEvents(
      auth.user
    );

    return NextResponse.json({
      ok: true,
      closedCount,
      adjustments,
    });
  } catch (error) {
    console.error("POST /api/azkaban/close error:", error);
    return NextResponse.json(
      { error: "No se pudo cerrar el evento de Azkaban." },
      { status: 500 }
    );
  }
}
