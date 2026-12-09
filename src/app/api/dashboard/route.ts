import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import {
  HOUSES,
  getCurrentMonthKey,
  isValidMonthKey,
  type HouseName,
} from "@/lib/houses";
import { User } from "@/models/User";
import { PointLog } from "@/models/PointLog";
import { recalculateHousePrefect } from "@/lib/prefect";

export async function GET(request: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(request.url);
    const requestedMonth = searchParams.get("month");
    const currentMonth = getCurrentMonthKey();
    const monthKey =
      requestedMonth && isValidMonthKey(requestedMonth)
        ? requestedMonth
        : currentMonth;

    const [users, logs, distinctMonths] = await Promise.all([
      User.find().select("-passwordHash").sort({ username: 1 }).lean(),
      PointLog.find({ monthKey }).sort({ createdAt: -1 }).lean(),
      PointLog.distinct("monthKey"),
    ]);

    // Auto-sincronizar regla de prefecto para casas con 1 solo alumno que ya completó el quiz
    for (const h of HOUSES) {
      const membersOfHouse = users.filter((u) => u.house === h);
      if (
        membersOfHouse.length === 1 &&
        !membersOfHouse[0].isPrefect &&
        (membersOfHouse[0].quizScore != null ||
          membersOfHouse[0].quizCompletedAt != null)
      ) {
        const crowned = await recalculateHousePrefect(h);
        if (crowned) {
          membersOfHouse[0].isPrefect = true;
        }
      }
    }

    // Puntos individuales del mes por userId y puntos brutos por casa
    const userPointsMap = new Map<string, number>();
    const housePointsMap = new Map<HouseName, number>();
    for (const h of HOUSES) {
      housePointsMap.set(h, 0);
    }

    for (const log of logs) {
      if (!log.isHouseAdjustment) {
        const uid = log.userId.toString();
        userPointsMap.set(uid, (userPointsMap.get(uid) ?? 0) + log.points);
      }
      housePointsMap.set(
        log.house as HouseName,
        (housePointsMap.get(log.house as HouseName) ?? 0) + log.points
      );
    }

    // Construir resumen por casa usando la REGLA CRÍTICA: Media = Total puntos / Nº miembros activos
    const housesSummary = HOUSES.map((houseName) => {
      const houseMembers = users
        .filter((u) => u.house === houseName)
        .map((u) => ({
          id: u._id.toString(),
          username: u.username,
          role: u.role,
          isPrefect: Boolean(u.isPrefect),
          points: userPointsMap.get(u._id.toString()) ?? 0,
          quizScore: u.quizScore ?? null,
          quizTimeSeconds: u.quizTimeSeconds ?? null,
        }))
        .sort((a, b) => b.points - a.points || a.username.localeCompare(b.username));

      const memberCount = houseMembers.length;
      const totalPoints = housePointsMap.get(houseName) ?? 0;
      const averagePoints =
        memberCount > 0
          ? Number((totalPoints / memberCount).toFixed(2))
          : 0;

      const prefectMember = houseMembers.find((m) => m.isPrefect) ?? null;

      return {
        house: houseName,
        memberCount,
        totalPoints,
        averagePoints,
        prefect: prefectMember
          ? {
              id: prefectMember.id,
              username: prefectMember.username,
              quizScore: prefectMember.quizScore,
              quizTimeSeconds: prefectMember.quizTimeSeconds,
            }
          : null,
        members: houseMembers,
      };
    }).sort(
      (a, b) =>
        b.averagePoints - a.averagePoints ||
        b.totalPoints - a.totalPoints ||
        b.memberCount - a.memberCount
    );

    const individualRanking = users
      .filter((u) => u.house !== null)
      .map((u) => ({
        id: u._id.toString(),
        username: u.username,
        role: u.role,
        house: u.house as HouseName,
        isPrefect: Boolean(u.isPrefect),
        points: userPointsMap.get(u._id.toString()) ?? 0,
      }))
      .sort(
        (a, b) => b.points - a.points || a.username.localeCompare(b.username)
      );

    const recentLogs = logs.slice(0, 40).map((log) => ({
      id: log._id.toString(),
      userId: log.userId.toString(),
      userName: log.userName,
      house: log.house as HouseName,
      ruleTitle: log.ruleTitle,
      note: log.note ?? "",
      points: log.points,
      isHouseAdjustment: Boolean(log.isHouseAdjustment),
      awardedByName: log.awardedByName,
      monthKey: log.monthKey,
      createdAt: new Date(log.createdAt).toISOString(),
    }));

    const monthsSet = new Set<string>([currentMonth, monthKey]);
    for (const m of distinctMonths) {
      if (typeof m === "string" && isValidMonthKey(m)) {
        monthsSet.add(m);
      }
    }
    const availableMonths = Array.from(monthsSet).sort((a, b) =>
      b.localeCompare(a)
    );

    return NextResponse.json({
      monthKey,
      currentMonth,
      availableMonths,
      houses: housesSummary,
      individualRanking,
      recentLogs,
      unassignedCount: users.filter((u) => u.house === null).length,
    });
  } catch (error) {
    console.error("GET /api/dashboard error:", error);
    return NextResponse.json(
      { error: "Error al cargar el ranking del mes." },
      { status: 500 }
    );
  }
}
