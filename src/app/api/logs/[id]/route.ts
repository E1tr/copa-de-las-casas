import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireDirector } from "@/lib/auth";
import { PointLog } from "@/models/PointLog";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  // RBAC ESTRICTO: Solo el Director puede borrar registros de puntos
  const auth = await requireDirector();
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "ID de registro inválido." }, { status: 400 });
    }

    const deleted = await PointLog.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "El registro de puntos no existe." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, id });
  } catch (error) {
    console.error("DELETE /api/logs/[id] error:", error);
    return NextResponse.json(
      { error: "No se pudo eliminar el registro." },
      { status: 500 }
    );
  }
}
