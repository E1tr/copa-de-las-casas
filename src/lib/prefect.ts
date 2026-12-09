import { User, type IUser } from "@/models/User";
import type { HouseName } from "@/lib/houses";

function hasCompletedQuiz(member: IUser): boolean {
  return (
    (member.quizScore !== null && member.quizScore !== undefined) ||
    (member.quizCompletedAt !== null && member.quizCompletedAt !== undefined)
  );
}

/**
 * Recalcula automáticamente quién es el Prefecto de una casa.
 *
 * Reglas:
 * 1. Si una casa tiene un solo alumno, en cuanto haya completado el quiz de su casa
 *    (independientemente de la nota o de si también tiene role === 'director'),
 *    se convierte automáticamente en Prefecto (isPrefect: true).
 * 2. Si hay varios miembros, gana quien tenga mayor quizScore entre quienes
 *    completaron el quiz (sin excluir a role === 'director'); en caso de empate,
 *    menor quizTimeSeconds y después quien lo completó antes.
 */
export async function recalculateHousePrefect(
  house: HouseName
): Promise<IUser | null> {
  const houseMembers = await User.find({ house });

  // Limpiar bandera de prefecto para todos los miembros de la casa
  await User.updateMany({ house }, { $set: { isPrefect: false } });

  if (houseMembers.length === 0) {
    return null;
  }

  // Regla especial: casa con 1 solo miembro
  if (houseMembers.length === 1) {
    const soleMember = houseMembers[0];
    if (!hasCompletedQuiz(soleMember)) {
      return null;
    }

    const updated = await User.findByIdAndUpdate(
      soleMember._id,
      { $set: { isPrefect: true } },
      { new: true }
    );
    return updated;
  }

  // Regla general para casas con varios miembros
  const completedMembers = houseMembers
    .filter(hasCompletedQuiz)
    .sort((a, b) => {
      const scoreA = a.quizScore ?? -1;
      const scoreB = b.quizScore ?? -1;
      if (scoreB !== scoreA) return scoreB - scoreA;

      const timeA = a.quizTimeSeconds ?? Number.POSITIVE_INFINITY;
      const timeB = b.quizTimeSeconds ?? Number.POSITIVE_INFINITY;
      if (timeA !== timeB) return timeA - timeB;

      const dateA = a.quizCompletedAt
        ? new Date(a.quizCompletedAt).getTime()
        : Number.POSITIVE_INFINITY;
      const dateB = b.quizCompletedAt
        ? new Date(b.quizCompletedAt).getTime()
        : Number.POSITIVE_INFINITY;
      return dateA - dateB;
    });

  if (completedMembers.length === 0) {
    return null;
  }

  const winner = completedMembers[0];
  const updated = await User.findByIdAndUpdate(
    winner._id,
    { $set: { isPrefect: true } },
    { new: true }
  );
  return updated;
}
