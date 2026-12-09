import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireAuth, requireDirector } from "@/lib/auth";
import { HOUSES, isValidHouse, type HouseName } from "@/lib/houses";
import { signQuizStartToken, verifyQuizStartToken } from "@/lib/jwt";
import {
  QUIZ_BANK,
  getPublicQuestionsForHouse,
} from "@/lib/quiz-questions";
import { recalculateHousePrefect } from "@/lib/prefect";
import { User } from "@/models/User";

export async function GET(request: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(request.url);
    const startFlag = searchParams.get("start") === "true";
    const user = auth.user;

    let directorOverview = null;
    if (user.role === "director") {
      const allUsers = await User.find({ house: { $ne: null } })
        .select("username house isPrefect quizScore quizTimeSeconds")
        .sort({ house: 1, quizScore: -1, quizTimeSeconds: 1 })
        .lean();

      directorOverview = HOUSES.map((house) => ({
        house,
        members: allUsers
          .filter((u) => u.house === house)
          .map((u) => ({
            id: u._id.toString(),
            username: u.username,
            isPrefect: Boolean(u.isPrefect),
            quizScore: u.quizScore ?? null,
            quizTimeSeconds: u.quizTimeSeconds ?? null,
          })),
      }));
    }

    if (!user.house) {
      return NextResponse.json({
        house: null,
        canTakeQuiz: false,
        message:
          "Todavía no perteneces a ninguna casa. Espera a que un Prefecto o el Director te reclute para hacer el Quiz de Prefecto.",
        personalBest: null,
        leaderboard: [],
        questions: [],
        quizToken: null,
        directorOverview,
      });
    }

    let houseMembers = await User.find({ house: user.house })
      .select("username isPrefect quizScore quizTimeSeconds quizCompletedAt")
      .lean();

    // Auto-sincronizar si es el único alumno de la casa y ya completó el quiz
    if (
      houseMembers.length === 1 &&
      !houseMembers[0].isPrefect &&
      (houseMembers[0].quizScore != null || houseMembers[0].quizCompletedAt != null)
    ) {
      await recalculateHousePrefect(user.house);
      houseMembers = await User.find({ house: user.house })
        .select("username isPrefect quizScore quizTimeSeconds quizCompletedAt")
        .lean();
      if (houseMembers[0]?._id.toString() === user._id.toString()) {
        user.isPrefect = Boolean(houseMembers[0].isPrefect);
      }
    }

    const leaderboard = houseMembers
      .map((m) => ({
        id: m._id.toString(),
        username: m.username,
        isPrefect: Boolean(m.isPrefect),
        quizScore: m.quizScore ?? null,
        quizTimeSeconds: m.quizTimeSeconds ?? null,
        quizCompletedAt: m.quizCompletedAt
          ? new Date(m.quizCompletedAt).toISOString()
          : null,
      }))
      .sort((a, b) => {
        if (a.quizScore === null && b.quizScore === null) {
          return a.username.localeCompare(b.username);
        }
        if (a.quizScore === null) return 1;
        if (b.quizScore === null) return -1;
        if (b.quizScore !== a.quizScore) return b.quizScore - a.quizScore;
        return (a.quizTimeSeconds ?? 99999) - (b.quizTimeSeconds ?? 99999);
      });

    let questions: ReturnType<typeof getPublicQuestionsForHouse> = [];
    let quizToken: string | null = null;

    if (startFlag) {
      questions = getPublicQuestionsForHouse(user.house);
      quizToken = await signQuizStartToken({
        userId: user._id.toString(),
        house: user.house,
        startedAt: Date.now(),
        questionIds: questions.map((q) => q.id),
      });
    }

    return NextResponse.json({
      house: user.house,
      canTakeQuiz: true,
      personalBest:
        user.quizScore != null
          ? {
              score: user.quizScore,
              timeSeconds: user.quizTimeSeconds,
              isPrefect: Boolean(user.isPrefect),
            }
          : null,
      leaderboard,
      questions,
      quizToken,
      totalQuestions: QUIZ_BANK[user.house].length,
      directorOverview,
    });
  } catch (error) {
    console.error("GET /api/quiz error:", error);
    return NextResponse.json(
      { error: "Error al cargar el Quiz de Prefecto." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const user = auth.user;
    if (!user.house) {
      return NextResponse.json(
        { error: "Necesitas pertenecer a una casa para completar su Quiz." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const quizToken =
      typeof body.quizToken === "string" ? body.quizToken : "";
    const answers =
      body.answers && typeof body.answers === "object"
        ? (body.answers as Record<string, number>)
        : null;

    if (!quizToken || !answers) {
      return NextResponse.json(
        { error: "Faltan los datos del intento de quiz." },
        { status: 400 }
      );
    }

    const tokenPayload = await verifyQuizStartToken(quizToken);
    if (
      !tokenPayload ||
      tokenPayload.userId !== user._id.toString() ||
      tokenPayload.house !== user.house
    ) {
      return NextResponse.json(
        {
          error:
            "El token del quiz no es válido o ha caducado. Empieza un nuevo intento.",
        },
        { status: 400 }
      );
    }

    const durationSeconds = Math.max(
      1,
      Number(((Date.now() - tokenPayload.startedAt) / 1000).toFixed(1))
    );

    const bank = QUIZ_BANK[user.house];
    let score = 0;

    const breakdown = bank.map((q) => {
      const chosen =
        typeof answers[q.id] === "number" ? Math.trunc(answers[q.id]) : -1;
      const isCorrect = chosen === q.correctIndex;
      if (isCorrect) score += 1;
      return {
        id: q.id,
        prompt: q.prompt,
        chosenIndex: chosen,
        correctIndex: q.correctIndex,
        correctOption: q.options[q.correctIndex],
        isCorrect,
      };
    });

    const previousScore = user.quizScore ?? null;
    const previousTime = user.quizTimeSeconds ?? null;

    const isNewPersonalBest =
      previousScore === null ||
      score > previousScore ||
      (score === previousScore &&
        durationSeconds < (previousTime ?? Number.POSITIVE_INFINITY));

    if (isNewPersonalBest) {
      user.quizScore = score;
      user.quizTimeSeconds = durationSeconds;
      user.quizCompletedAt = new Date();
      await user.save();
    } else if (!user.quizCompletedAt) {
      user.quizCompletedAt = new Date();
      await user.save();
    }

    const prefect = await recalculateHousePrefect(user.house);
    const becamePrefect = Boolean(
      prefect && prefect._id.toString() === user._id.toString()
    );

    return NextResponse.json({
      house: user.house,
      score,
      total: bank.length,
      durationSeconds,
      isNewPersonalBest,
      bestScore: isNewPersonalBest ? score : previousScore,
      bestTimeSeconds: isNewPersonalBest ? durationSeconds : previousTime,
      becamePrefect,
      currentPrefect: prefect
        ? {
            id: prefect._id.toString(),
            username: prefect.username,
            quizScore: prefect.quizScore,
            quizTimeSeconds: prefect.quizTimeSeconds,
          }
        : null,
      breakdown,
    });
  } catch (error) {
    console.error("POST /api/quiz error:", error);
    return NextResponse.json(
      { error: "Error al evaluar el quiz." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  // RBAC ESTRICTO: Solo el Director puede resetear intentos del Quiz
  const auth = await requireDirector();
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const houseParam = searchParams.get("house");

    if (userId) {
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        return NextResponse.json(
          { error: "ID de usuario inválido." },
          { status: 400 }
        );
      }

      const target = await User.findById(userId);
      if (!target) {
        return NextResponse.json(
          { error: "Usuario no encontrado." },
          { status: 404 }
        );
      }

      const house = target.house;
      target.quizScore = null;
      target.quizTimeSeconds = null;
      target.quizCompletedAt = null;
      target.isPrefect = false;
      await target.save();

      if (house) {
        await recalculateHousePrefect(house);
      }

      return NextResponse.json({
        ok: true,
        message: `Quiz de ${target.username} reseteado correctamente.`,
      });
    }

    if (houseParam && isValidHouse(houseParam)) {
      const house = houseParam as HouseName;
      await User.updateMany(
        { house },
        {
          $set: {
            quizScore: null,
            quizTimeSeconds: null,
            quizCompletedAt: null,
            isPrefect: false,
          },
        }
      );

      return NextResponse.json({
        ok: true,
        message: `Todos los quizzes de ${house} han sido reseteados.`,
      });
    }

    return NextResponse.json(
      { error: "Especifica userId o house para resetear el quiz." },
      { status: 400 }
    );
  } catch (error) {
    console.error("DELETE /api/quiz error:", error);
    return NextResponse.json(
      { error: "No se pudo resetear el quiz." },
      { status: 500 }
    );
  }
}
