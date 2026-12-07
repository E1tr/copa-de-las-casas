import { User, type IUser } from "@/models/User";
import type { HouseName } from "@/lib/houses";

/**
 * Recalcula automáticamente quién es el Prefecto de una casa.
 * Regla: Mayor quizScore entre los miembros actuales de la casa;
 * en caso de empate, menor quizTimeSeconds (y luego quien lo completó antes).
 * Solo los usuarios que han completado el quiz (quizScore !== null) pueden ser Prefectos.
 */
export async function recalculateHousePrefect(
  house: HouseName
): Promise<IUser | null> {
  const candidates = await User.find({
    house,
    quizScore: { $ne: null },
  }).sort({
    quizScore: -1,
    quizTimeSeconds: 1,
    quizCompletedAt: 1,
  });

  // Limpiar bandera de prefecto para todos los miembros de la casa
  await User.updateMany({ house }, { $set: { isPrefect: false } });

  if (candidates.length === 0) {
    return null;
  }

  const winner = candidates[0];
  winner.isPrefect = true;
  await winner.save();
  return winner;
}
