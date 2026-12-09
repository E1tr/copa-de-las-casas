import { NextResponse } from "next/server";
import { requireDirector } from "@/lib/auth";
import { AzkabanEvent } from "@/models/AzkabanEvent";

export async function POST() {
  // RBAC ESTRICTO: Solo el Director puede cerrar la Carta de Azkaban
  const auth = await requireDirector();
  if (auth.error) return auth.error;

  try {
    const res = await AzkabanEvent.updateMany(
      { active: true },
      { $set: { active: false, closedAt: new Date() } }
    );

    return NextResponse.json({
      ok: true,
      closedCount: res.modifiedCount ?? 0,
    });
  } catch (error) {
    console.error("POST /api/azkaban/close error:", error);
    return NextResponse.json(
      { error: "No se pudo cerrar el evento de Azkaban." },
      { status: 500 }
    );
  }
}
