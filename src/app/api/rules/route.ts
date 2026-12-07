import { NextResponse } from "next/server";
import { requireAuth, requireDirector } from "@/lib/auth";
import { Rule } from "@/models/Rule";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const rules = await Rule.find()
      .sort({ type: -1, points: -1, title: 1 })
      .lean();

    return NextResponse.json({
      rules: rules.map((r) => ({
        id: r._id.toString(),
        title: r.title,
        description: r.description ?? "",
        points: r.points,
        type: r.type,
        createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : null,
      })),
    });
  } catch (error) {
    console.error("GET /api/rules error:", error);
    return NextResponse.json(
      { error: "Error al cargar el catálogo de retos y sanciones." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  // RBAC ESTRICTO: Solo el Director puede crear retos o sanciones
  const auth = await requireDirector();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description =
      typeof body.description === "string" ? body.description.trim() : "";
    const type = body.type === "penalty" ? "penalty" : "reward";
    const rawPoints = Number(body.points);

    if (title.length < 2 || title.length > 80) {
      return NextResponse.json(
        { error: "El título debe tener entre 2 y 80 caracteres." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(rawPoints) || Math.trunc(rawPoints) === 0) {
      return NextResponse.json(
        { error: "Indica una puntuación válida distinta de 0." },
        { status: 400 }
      );
    }

    const absPoints = Math.min(500, Math.abs(Math.trunc(rawPoints)));
    const normalizedPoints = type === "penalty" ? -absPoints : absPoints;

    const created = await Rule.create({
      title,
      description: description.slice(0, 240),
      points: normalizedPoints,
      type,
    });

    return NextResponse.json(
      {
        rule: {
          id: created._id.toString(),
          title: created.title,
          description: created.description,
          points: created.points,
          type: created.type,
          createdAt: created.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/rules error:", error);
    return NextResponse.json(
      { error: "Error al crear la regla." },
      { status: 500 }
    );
  }
}
