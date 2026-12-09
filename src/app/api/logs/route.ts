import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireAuth, requireDirector } from "@/lib/auth";
import {
  getCurrentMonthKey,
  isValidHouse,
  isValidMonthKey,
} from "@/lib/houses";
import { PointLog } from "@/models/PointLog";
import { Rule } from "@/models/Rule";
import { User } from "@/models/User";

export async function GET(request: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(request.url);
    const month = searchParams.get("month");
    const house = searchParams.get("house");

    const filter: Record<string, unknown> = {};
    if (month && isValidMonthKey(month)) {
      filter.monthKey = month;
    }
    if (house && isValidHouse(house)) {
      filter.house = house;
    }

    const logs = await PointLog.find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return NextResponse.json({
      logs: logs.map((l) => ({
        id: l._id.toString(),
        userId: l.userId.toString(),
        userName: l.userName,
        house: l.house,
        ruleTitle: l.ruleTitle,
        note: l.note ?? "",
        points: l.points,
        awardedByName: l.awardedByName,
        monthKey: l.monthKey,
        createdAt: new Date(l.createdAt).toISOString(),
      })),
    });
  } catch (error) {
    console.error("GET /api/logs error:", error);
    return NextResponse.json(
      { error: "Error al cargar el historial de puntos." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  // RBAC ESTRICTO: Solo el Director puede sumar o restar puntos
  const auth = await requireDirector();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const userId = typeof body.userId === "string" ? body.userId : "";
    const ruleId = typeof body.ruleId === "string" ? body.ruleId : "";
    const customTitle =
      typeof body.ruleTitle === "string" ? body.ruleTitle.trim() : "";
    const customPoints =
      typeof body.points === "number" ? Math.trunc(body.points) : null;
    const note = typeof body.note === "string" ? body.note.trim() : "";
    const applyAggravating = Boolean(body.applyAggravating);
    const requestedMonth =
      typeof body.monthKey === "string" ? body.monthKey.trim() : "";

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return NextResponse.json(
        { error: "Selecciona un estudiante válido." },
        { status: 400 }
      );
    }

    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return NextResponse.json(
        { error: "El usuario seleccionado no existe." },
        { status: 404 }
      );
    }

    if (!targetUser.house) {
      return NextResponse.json(
        {
          error:
            "Este usuario no pertenece a ninguna casa todavía. Asígnale una casa antes de otorgarle puntos.",
        },
        { status: 400 }
      );
    }

    let resolvedTitle = customTitle;
    let resolvedPoints = customPoints;
    let resolvedRuleId: mongoose.Types.ObjectId | null = null;

    if (ruleId && mongoose.Types.ObjectId.isValid(ruleId)) {
      const rule = await Rule.findById(ruleId);
      if (rule) {
        resolvedRuleId = rule._id;
        const useAggravated =
          applyAggravating &&
          rule.aggravatedPoints !== null &&
          rule.aggravatedPoints !== undefined;

        if (!resolvedTitle) {
          resolvedTitle = useAggravated
            ? rule.aggravatedDescription
              ? `${rule.title} · 🔥 Agravante: ${rule.aggravatedDescription}`
              : `${rule.title} · 🔥 Con agravante`
            : rule.title;
        } else if (
          useAggravated &&
          !resolvedTitle.toLowerCase().includes("agravante")
        ) {
          resolvedTitle = rule.aggravatedDescription
            ? `${resolvedTitle} · 🔥 Agravante: ${rule.aggravatedDescription}`
            : `${resolvedTitle} · 🔥 Con agravante`;
        }

        if (resolvedPoints === null || Number.isNaN(resolvedPoints)) {
          resolvedPoints = useAggravated
            ? (rule.aggravatedPoints as number)
            : rule.points;
        }
      }
    }

    if (!resolvedTitle) {
      return NextResponse.json(
        { error: "Indica un motivo o selecciona un reto/sanción del catálogo." },
        { status: 400 }
      );
    }

    if (
      resolvedPoints === null ||
      Number.isNaN(resolvedPoints) ||
      resolvedPoints === 0
    ) {
      return NextResponse.json(
        { error: "La cantidad de puntos debe ser un número distinto de 0." },
        { status: 400 }
      );
    }

    if (Math.abs(resolvedPoints) > 1000) {
      return NextResponse.json(
        { error: "El límite por registro es de ±1000 puntos." },
        { status: 400 }
      );
    }

    const monthKey =
      requestedMonth && isValidMonthKey(requestedMonth)
        ? requestedMonth
        : getCurrentMonthKey();

    const created = await PointLog.create({
      userId: targetUser._id,
      userName: targetUser.username,
      house: targetUser.house,
      ruleId: resolvedRuleId,
      ruleTitle: resolvedTitle.slice(0, 240),
      note: note.slice(0, 280),
      points: resolvedPoints,
      awardedBy: auth.user._id,
      awardedByName: auth.user.username,
      monthKey,
    });

    return NextResponse.json(
      {
        log: {
          id: created._id.toString(),
          userId: created.userId.toString(),
          userName: created.userName,
          house: created.house,
          ruleTitle: created.ruleTitle,
          note: created.note,
          points: created.points,
          awardedByName: created.awardedByName,
          monthKey: created.monthKey,
          createdAt: created.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/logs error:", error);
    return NextResponse.json(
      { error: "No se pudieron registrar los puntos." },
      { status: 500 }
    );
  }
}
