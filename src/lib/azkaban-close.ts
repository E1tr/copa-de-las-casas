import { HOUSES, getCurrentMonthKey, type HouseName } from "@/lib/houses";
import { AzkabanEvent } from "@/models/AzkabanEvent";
import { PointLog } from "@/models/PointLog";
import { User, type IUser } from "@/models/User";

export interface ProportionalAdjustmentSummary {
  house: HouseName;
  rollersCount: number;
  membersCount: number;
  rawSum: number;
  avgPerRoller: number;
  adjustmentPoints: number;
}

/**
 * Cierra todos los eventos de Azkaban activos de forma atómica y aplica
 * el ajuste proporcional por casa cuando faltaron miembros por tirar,
 * para que la media de cada casa participante refleje exactamente la media
 * de quienes sí tiraron en esa ronda (sin alterar el ranking individual).
 */
export async function closeActiveAzkabanEvents(closedBy: IUser): Promise<{
  closedCount: number;
  adjustments: ProportionalAdjustmentSummary[];
}> {
  let closedCount = 0;
  const adjustments: ProportionalAdjustmentSummary[] = [];

  // Precalcular miembros activos actuales por casa
  const users = await User.find({ house: { $ne: null } })
    .select("house")
    .lean();
  const memberCountByHouse = new Map<HouseName, number>();
  for (const h of HOUSES) memberCountByHouse.set(h, 0);
  for (const u of users) {
    if (u.house) {
      const h = u.house as HouseName;
      memberCountByHouse.set(h, (memberCountByHouse.get(h) ?? 0) + 1);
    }
  }

  // Reclamar y cerrar cada evento activo atómicamente para evitar doble ajuste
  while (true) {
    const claimed = await AzkabanEvent.findOneAndUpdate(
      { active: true },
      {
        $set: {
          active: false,
          closedAt: new Date(),
          proportionalApplied: true,
        },
      },
      { new: true }
    );

    if (!claimed) break;
    closedCount += 1;

    const resultsByHouse = new Map<HouseName, number[]>();
    for (const r of claimed.results ?? []) {
      if (!r.house) continue;
      const list = resultsByHouse.get(r.house) ?? [];
      list.push(r.points);
      resultsByHouse.set(r.house, list);
    }

    const monthKey = getCurrentMonthKey(claimed.createdAt ?? new Date());

    for (const [house, pointsList] of resultsByHouse.entries()) {
      const rollersCount = pointsList.length;
      const membersCount = memberCountByHouse.get(house) ?? 0;

      if (rollersCount === 0 || membersCount <= rollersCount) {
        continue;
      }

      const rawSum = pointsList.reduce((acc, p) => acc + p, 0);
      const avgPerRoller = rawSum / rollersCount;
      const targetHouseTotal = Math.round(avgPerRoller * membersCount);
      const adjustmentPoints = targetHouseTotal - rawSum;

      if (adjustmentPoints === 0) {
        continue;
      }

      const avgLabel =
        avgPerRoller > 0
          ? `+${avgPerRoller.toFixed(1)}`
          : avgPerRoller.toFixed(1);

      await PointLog.create({
        userId: closedBy._id,
        userName: `Casa ${house}`,
        house,
        ruleId: null,
        ruleTitle: `⚖️ Ajuste proporcional Azkaban (${rollersCount}/${membersCount} tiraron)`,
        note: `${claimed.title} · Equilibra la media de ${house} a ${avgLabel} pts/miembro según quienes tiraron en esta ronda.`.slice(
          0,
          280
        ),
        points: adjustmentPoints,
        isHouseAdjustment: true,
        awardedBy: closedBy._id,
        awardedByName: `${closedBy.username} (Azkaban)`,
        monthKey,
      });

      adjustments.push({
        house,
        rollersCount,
        membersCount,
        rawSum,
        avgPerRoller: Number(avgPerRoller.toFixed(2)),
        adjustmentPoints,
      });
    }
  }

  return { closedCount, adjustments };
}
