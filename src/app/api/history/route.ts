import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { HOUSES, getCurrentMonthKey, type HouseName } from "@/lib/houses";
import { User } from "@/models/User";
import { PointLog } from "@/models/PointLog";

export async function GET(request: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(request.url);
    const currentYear = String(new Date().getFullYear());
    const selectedYear = searchParams.get("year") || currentYear;
    const currentMonth = getCurrentMonthKey();

    const [users, allLogs] = await Promise.all([
      User.find().select("house").lean(),
      PointLog.find().select("house points monthKey").lean(),
    ]);

    // Conteo actual de miembros por casa para calcular la media mensual
    const memberCountByHouse = new Map<HouseName, number>();
    for (const h of HOUSES) memberCountByHouse.set(h, 0);
    for (const u of users) {
      if (u.house) {
        const h = u.house as HouseName;
        memberCountByHouse.set(h, (memberCountByHouse.get(h) ?? 0) + 1);
      }
    }

    const yearsSet = new Set<string>([currentYear]);
    const monthTotals = new Map<string, Map<HouseName, number>>();
    const monthLogCount = new Map<string, number>();

    for (const log of allLogs) {
      const year = log.monthKey.slice(0, 4);
      yearsSet.add(year);

      if (!monthTotals.has(log.monthKey)) {
        const map = new Map<HouseName, number>();
        for (const h of HOUSES) map.set(h, 0);
        monthTotals.set(log.monthKey, map);
      }
      const map = monthTotals.get(log.monthKey)!;
      const h = log.house as HouseName;
      map.set(h, (map.get(h) ?? 0) + log.points);
      monthLogCount.set(log.monthKey, (monthLogCount.get(log.monthKey) ?? 0) + 1);
    }

    // Asegurar que el mes actual aparece si estamos viendo el año actual
    if (
      (selectedYear === currentYear || selectedYear === "all") &&
      !monthTotals.has(currentMonth)
    ) {
      const map = new Map<HouseName, number>();
      for (const h of HOUSES) map.set(h, 0);
      monthTotals.set(currentMonth, map);
      monthLogCount.set(currentMonth, 0);
    }

    const filteredMonthKeys = Array.from(monthTotals.keys())
      .filter((mk) => selectedYear === "all" || mk.startsWith(`${selectedYear}-`))
      .sort((a, b) => b.localeCompare(a));

    const cupsByHouse: Record<HouseName, number> = {
      Gryffindor: 0,
      Hufflepuff: 0,
      Ravenclaw: 0,
      Slytherin: 0,
    };

    const months = filteredMonthKeys.map((monthKey) => {
      const totalsMap = monthTotals.get(monthKey)!;
      const standings = HOUSES.map((house) => {
        const totalPoints = totalsMap.get(house) ?? 0;
        const memberCount = memberCountByHouse.get(house) ?? 0;
        const averagePoints =
          memberCount > 0 ? Number((totalPoints / memberCount).toFixed(2)) : 0;
        return {
          house,
          totalPoints,
          memberCount,
          averagePoints,
        };
      }).sort(
        (a, b) =>
          b.averagePoints - a.averagePoints ||
          b.totalPoints - a.totalPoints ||
          b.memberCount - a.memberCount
      );

      const logsInMonth = monthLogCount.get(monthKey) ?? 0;
      const activeStandings = standings.filter((s) => s.memberCount > 0);
      const topAverage =
        activeStandings.length > 0 ? activeStandings[0].averagePoints : 0;

      let winners: HouseName[] = [];
      if (logsInMonth > 0 && activeStandings.length > 0) {
        winners = activeStandings
          .filter((s) => s.averagePoints === topAverage)
          .map((s) => s.house);

        // Solo sumamos copa oficial a los meses ya cerrados o con ganador claro; si es empate no suma copa en solitario,
        // pero si hay 1 líder único en meses cerrados (o con actividad), lo contamos en el medallero anual.
        if (monthKey < currentMonth && winners.length === 1) {
          cupsByHouse[winners[0]] += 1;
        }
      }

      return {
        monthKey,
        isCurrentMonth: monthKey === currentMonth,
        logsCount: logsInMonth,
        winners,
        standings,
      };
    });

    const annualRanking = HOUSES.map((house) => ({
      house,
      cups: cupsByHouse[house],
    })).sort((a, b) => b.cups - a.cups);

    return NextResponse.json({
      selectedYear,
      availableYears: Array.from(yearsSet).sort((a, b) => b.localeCompare(a)),
      annualRanking,
      months,
    });
  } catch (error) {
    console.error("GET /api/history error:", error);
    return NextResponse.json(
      { error: "Error al obtener el histórico mensual." },
      { status: 500 }
    );
  }
}
