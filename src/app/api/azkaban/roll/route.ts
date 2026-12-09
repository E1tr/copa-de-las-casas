import { randomInt } from "crypto";
import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { AZKABAN_CARDS } from "@/lib/azkaban-cards";
import { getCurrentMonthKey } from "@/lib/houses";
import { AzkabanEvent } from "@/models/AzkabanEvent";
import { PointLog } from "@/models/PointLog";

export async function POST() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const user = auth.user;
    const activeEvent = await AzkabanEvent.findOne({ active: true }).sort({
      createdAt: -1,
    });

    if (!activeEvent) {
      return NextResponse.json(
        { error: "No hay ninguna Carta de Azkaban activa en este momento." },
        { status: 404 }
      );
    }

    const existingResult = activeEvent.results.find(
      (r) => r.userId.toString() === user._id.toString()
    );
    if (existingResult) {
      return NextResponse.json(
        {
          error: "Ya has tirado tu carta en este evento.",
          result: {
            userId: existingResult.userId.toString(),
            username: existingResult.username,
            house: existingResult.house ?? null,
            outcomeTitle: existingResult.outcomeTitle,
            outcomeDescription: existingResult.outcomeDescription ?? "",
            outcomeEmoji: existingResult.outcomeEmoji ?? "⚡",
            outcomeKind: existingResult.outcomeKind ?? "special",
            points: existingResult.points,
            rolledAt: existingResult.rolledAt.toISOString(),
          },
        },
        { status: 409 }
      );
    }

    const pool =
      activeEvent.pool && activeEvent.pool.length > 0
        ? activeEvent.pool
        : AZKABAN_CARDS;
    const chosenCard = pool[randomInt(0, pool.length)];

    const rolledAt = new Date();
    const newResult = {
      userId: user._id,
      username: user.username,
      house: user.house ?? null,
      outcomeTitle: chosenCard.title,
      outcomeDescription: chosenCard.description ?? "",
      outcomeEmoji: chosenCard.emoji ?? "⚡",
      outcomeKind: chosenCard.kind ?? "special",
      points: chosenCard.points,
      rolledAt,
    };

    // Actualización atómica para garantizar máximo 1 tirada por usuario y evento
    const updated = await AzkabanEvent.findOneAndUpdate(
      {
        _id: activeEvent._id,
        active: true,
        "results.userId": { $ne: user._id },
      },
      {
        $push: { results: newResult },
      },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json(
        {
          error:
            "Ya habías tirado tu carta o el Director acaba de cerrar el evento.",
        },
        { status: 409 }
      );
    }

    let pointLogCreated = false;
    if (user.house) {
      const logTitle = `⚡ Azkaban: ${chosenCard.title}`.slice(0, 240);
      const logNote = [
        activeEvent.title,
        chosenCard.description ? chosenCard.description : "",
      ]
        .filter(Boolean)
        .join(" — ")
        .slice(0, 280);

      await PointLog.create({
        userId: user._id,
        userName: user.username,
        house: user.house,
        ruleId: null,
        ruleTitle: logTitle,
        note: logNote,
        points: chosenCard.points,
        awardedBy: activeEvent.createdBy ?? user._id,
        awardedByName: `${activeEvent.createdByName || "Director"} (Azkaban)`,
        monthKey: getCurrentMonthKey(),
      });
      pointLogCreated = true;
    }

    return NextResponse.json({
      result: {
        userId: newResult.userId.toString(),
        username: newResult.username,
        house: newResult.house,
        outcomeTitle: newResult.outcomeTitle,
        outcomeDescription: newResult.outcomeDescription,
        outcomeEmoji: newResult.outcomeEmoji,
        outcomeKind: newResult.outcomeKind,
        points: newResult.points,
        rolledAt: newResult.rolledAt.toISOString(),
      },
      pointLogCreated,
    });
  } catch (error) {
    console.error("POST /api/azkaban/roll error:", error);
    return NextResponse.json(
      { error: "Error al sortear la Carta de Azkaban." },
      { status: 500 }
    );
  }
}
