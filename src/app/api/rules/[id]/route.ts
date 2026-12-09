import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireDirector } from "@/lib/auth";
import { Rule } from "@/models/Rule";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  // RBAC ESTRICTO: Solo el Director puede editar reglas
  const auth = await requireDirector();
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "ID de regla inválido." }, { status: 400 });
    }

    const body = await request.json();
    const existing = await Rule.findById(id);
    if (!existing) {
      return NextResponse.json(
        { error: "La regla no existe." },
        { status: 404 }
      );
    }

    if (typeof body.title === "string") {
      const title = body.title.trim();
      if (title.length < 2 || title.length > 80) {
        return NextResponse.json(
          { error: "El título debe tener entre 2 y 80 caracteres." },
          { status: 400 }
        );
      }
      existing.title = title;
    }

    if (typeof body.description === "string") {
      existing.description = body.description.trim().slice(0, 240);
    }

    if (body.type === "reward" || body.type === "penalty") {
      existing.type = body.type;
    }

    if (body.points !== undefined) {
      const rawPoints = Number(body.points);
      if (!Number.isFinite(rawPoints) || Math.trunc(rawPoints) === 0) {
        return NextResponse.json(
          { error: "La puntuación debe ser un número distinto de 0." },
          { status: 400 }
        );
      }
      const absPoints = Math.min(500, Math.abs(Math.trunc(rawPoints)));
      existing.points =
        existing.type === "penalty" ? -absPoints : absPoints;
    } else {
      // Asegurar que el signo coincide con el tipo si cambió solo el tipo
      const absPoints = Math.abs(existing.points);
      existing.points =
        existing.type === "penalty" ? -absPoints : absPoints;
    }

    if ("aggravatedPoints" in body) {
      if (body.aggravatedPoints === null || body.aggravatedPoints === "") {
        existing.aggravatedPoints = null;
        existing.aggravatedDescription = "";
      } else {
        const rawAggravated = Number(body.aggravatedPoints);
        if (!Number.isFinite(rawAggravated) || Math.trunc(rawAggravated) === 0) {
          return NextResponse.json(
            {
              error:
                "Los puntos del agravante deben ser un número distinto de 0.",
            },
            { status: 400 }
          );
        }
        const absAggravated = Math.min(
          500,
          Math.abs(Math.trunc(rawAggravated))
        );
        existing.aggravatedPoints =
          existing.type === "penalty" ? -absAggravated : absAggravated;
      }
    } else if (existing.aggravatedPoints != null) {
      // Alinear signo con el tipo si solo cambió el tipo
      const absAggravated = Math.abs(existing.aggravatedPoints);
      existing.aggravatedPoints =
        existing.type === "penalty" ? -absAggravated : absAggravated;
    }

    if ("aggravatedDescription" in body) {
      existing.aggravatedDescription =
        existing.aggravatedPoints != null &&
        typeof body.aggravatedDescription === "string"
          ? body.aggravatedDescription.trim().slice(0, 200)
          : "";
    }

    await existing.save();

    return NextResponse.json({
      rule: {
        id: existing._id.toString(),
        title: existing.title,
        description: existing.description,
        points: existing.points,
        type: existing.type,
        aggravatedPoints: existing.aggravatedPoints ?? null,
        aggravatedDescription: existing.aggravatedDescription ?? "",
      },
    });
  } catch (error) {
    console.error("PATCH /api/rules/[id] error:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar la regla." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  // RBAC ESTRICTO: Solo el Director puede eliminar reglas
  const auth = await requireDirector();
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "ID de regla inválido." }, { status: 400 });
    }

    const deleted = await Rule.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "La regla no existe." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, id });
  } catch (error) {
    console.error("DELETE /api/rules/[id] error:", error);
    return NextResponse.json(
      { error: "No se pudo eliminar la regla." },
      { status: 500 }
    );
  }
}
