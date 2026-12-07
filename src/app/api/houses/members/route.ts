import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { requirePrefectOrDirector } from "@/lib/auth";
import { HOUSES, isValidHouse, type HouseName } from "@/lib/houses";
import { recalculateHousePrefect } from "@/lib/prefect";
import { DEFAULT_SEED_PASSWORD } from "@/lib/seed-data";
import { User } from "@/models/User";

export async function GET() {
  // RBAC: Solo Prefecto actual o Director
  const auth = await requirePrefectOrDirector();
  if (auth.error) return auth.error;

  try {
    const actor = auth.user;
    const isDirector = actor.role === "director";

    if (!isDirector && !actor.house) {
      return NextResponse.json(
        { error: "No tienes una casa asignada que gestionar." },
        { status: 403 }
      );
    }

    const manageableHouses: HouseName[] = isDirector
      ? [...HOUSES]
      : [actor.house as HouseName];

    const users = await User.find()
      .select("-passwordHash")
      .sort({ username: 1 })
      .lean();

    const serialize = (u: (typeof users)[number]) => ({
      id: u._id.toString(),
      username: u.username,
      role: u.role,
      house: (u.house ?? null) as HouseName | null,
      isPrefect: Boolean(u.isPrefect),
      quizScore: u.quizScore ?? null,
      quizTimeSeconds: u.quizTimeSeconds ?? null,
    });

    const membersByHouse: Record<string, ReturnType<typeof serialize>[]> = {};
    for (const h of manageableHouses) {
      membersByHouse[h] = users
        .filter((u) => u.house === h)
        .map(serialize)
        .sort((a, b) => Number(b.isPrefect) - Number(a.isPrefect) || a.username.localeCompare(b.username));
    }

    const unassignedUsers = users
      .filter((u) => u.house === null)
      .map(serialize);

    return NextResponse.json({
      isDirector,
      manageableHouses,
      membersByHouse,
      unassignedUsers,
      allUsers: isDirector ? users.map(serialize) : undefined,
    });
  } catch (error) {
    console.error("GET /api/houses/members error:", error);
    return NextResponse.json(
      { error: "Error al cargar la gestión de miembros." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  // RBAC: Solo Prefecto actual (para su casa) o Director (cualquier casa)
  const auth = await requirePrefectOrDirector();
  if (auth.error) return auth.error;

  try {
    const actor = auth.user;
    const isDirector = actor.role === "director";
    const body = await request.json();
    const action = typeof body.action === "string" ? body.action : "";

    // 1. Invitar / crear un nuevo colega directamente en una casa
    if (action === "invite") {
      const username =
        typeof body.username === "string" ? body.username.trim() : "";
      const password =
        typeof body.password === "string" && body.password.length > 0
          ? body.password
          : DEFAULT_SEED_PASSWORD;
      const requestedHouse = body.targetHouse;

      const targetHouse: HouseName | null = isDirector
        ? isValidHouse(requestedHouse)
          ? requestedHouse
          : null
        : actor.house;

      if (!targetHouse) {
        return NextResponse.json(
          { error: "Selecciona una casa válida para el nuevo miembro." },
          { status: 400 }
        );
      }

      if (!isDirector && requestedHouse && requestedHouse !== actor.house) {
        return NextResponse.json(
          { error: "Como Prefecto solo puedes añadir miembros a tu propia casa." },
          { status: 403 }
        );
      }

      if (username.length < 2 || username.length > 32) {
        return NextResponse.json(
          { error: "El nombre de usuario debe tener entre 2 y 32 caracteres." },
          { status: 400 }
        );
      }

      if (password.length < 4) {
        return NextResponse.json(
          { error: "La contraseña inicial debe tener al menos 4 caracteres." },
          { status: 400 }
        );
      }

      const existing = await User.findOne({
        usernameLower: username.toLowerCase(),
      });
      if (existing) {
        return NextResponse.json(
          { error: "Ya existe un usuario con ese nombre." },
          { status: 409 }
        );
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const created = await User.create({
        username,
        usernameLower: username.toLowerCase(),
        passwordHash,
        role: "student",
        house: targetHouse,
        isPrefect: false,
        quizScore: null,
        quizTimeSeconds: null,
        quizCompletedAt: null,
      });

      return NextResponse.json(
        {
          ok: true,
          message: `${created.username} ha sido reclutado en ${targetHouse}.`,
          user: {
            id: created._id.toString(),
            username: created.username,
            house: created.house,
          },
        },
        { status: 201 }
      );
    }

    // Acciones sobre un usuario existente: add | remove | move
    const userId = typeof body.userId === "string" ? body.userId : "";
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return NextResponse.json(
        { error: "Usuario no válido." },
        { status: 400 }
      );
    }

    const target = await User.findById(userId);
    if (!target) {
      return NextResponse.json(
        { error: "El usuario no existe." },
        { status: 404 }
      );
    }

    if (action === "add") {
      const targetHouse = isDirector
        ? body.targetHouse
        : actor.house;

      if (!isValidHouse(targetHouse)) {
        return NextResponse.json(
          { error: "Casa de destino no válida." },
          { status: 400 }
        );
      }

      if (!isDirector) {
        if (body.targetHouse && body.targetHouse !== actor.house) {
          return NextResponse.json(
            { error: "Solo puedes añadir usuarios a tu propia casa." },
            { status: 403 }
          );
        }
        if (target.house !== null) {
          return NextResponse.json(
            {
              error:
                "Solo puedes reclutar usuarios que actualmente estén sin casa.",
            },
            { status: 403 }
          );
        }
      }

      const previousHouse = target.house;
      target.house = targetHouse;
      if (previousHouse !== targetHouse) {
        target.isPrefect = false;
        target.quizScore = null;
        target.quizTimeSeconds = null;
        target.quizCompletedAt = null;
      }
      await target.save();

      if (previousHouse && previousHouse !== targetHouse) {
        await recalculateHousePrefect(previousHouse);
      }

      return NextResponse.json({
        ok: true,
        message: `${target.username} ahora pertenece a ${targetHouse}.`,
      });
    }

    if (action === "remove") {
      if (!target.house) {
        return NextResponse.json(
          { error: "Este usuario ya está sin casa." },
          { status: 400 }
        );
      }

      if (!isDirector) {
        if (target.house !== actor.house) {
          return NextResponse.json(
            { error: "Solo puedes expulsar miembros de tu propia casa." },
            { status: 403 }
          );
        }
        if (target.role === "director") {
          return NextResponse.json(
            { error: "No puedes expulsar al Director de su casa." },
            { status: 403 }
          );
        }
        if (target._id.toString() === actor._id.toString()) {
          return NextResponse.json(
            { error: "No puedes expulsarte a ti mismo desde el panel de Prefecto." },
            { status: 400 }
          );
        }
      }

      const oldHouse = target.house;
      target.house = null;
      target.isPrefect = false;
      target.quizScore = null;
      target.quizTimeSeconds = null;
      target.quizCompletedAt = null;
      await target.save();

      await recalculateHousePrefect(oldHouse);

      return NextResponse.json({
        ok: true,
        message: `${target.username} ha salido de ${oldHouse} y ahora está sin casa.`,
      });
    }

    if (action === "move") {
      if (!isDirector) {
        return NextResponse.json(
          { error: "Solo el Director puede mover usuarios entre casas." },
          { status: 403 }
        );
      }

      const rawTargetHouse = body.targetHouse;
      let nextHouse: HouseName | null = null;
      if (
        rawTargetHouse !== null &&
        rawTargetHouse !== undefined &&
        rawTargetHouse !== ""
      ) {
        if (!isValidHouse(rawTargetHouse)) {
          return NextResponse.json(
            { error: "Casa de destino inválida." },
            { status: 400 }
          );
        }
        nextHouse = rawTargetHouse;
      }

      const oldHouse = target.house;
      if (oldHouse === nextHouse) {
        return NextResponse.json({
          ok: true,
          message: `${target.username} ya se encuentra en esa asignación.`,
        });
      }

      target.house = nextHouse;
      target.isPrefect = false;
      target.quizScore = null;
      target.quizTimeSeconds = null;
      target.quizCompletedAt = null;
      await target.save();

      if (oldHouse) {
        await recalculateHousePrefect(oldHouse);
      }
      if (nextHouse) {
        await recalculateHousePrefect(nextHouse);
      }

      return NextResponse.json({
        ok: true,
        message: nextHouse
          ? `${target.username} fue movido a ${nextHouse}.`
          : `${target.username} fue dejado sin casa.`,
      });
    }

    return NextResponse.json(
      { error: "Acción no reconocida. Usa 'add', 'remove', 'move' o 'invite'." },
      { status: 400 }
    );
  } catch (error) {
    console.error("PATCH /api/houses/members error:", error);
    return NextResponse.json(
      { error: "Error al actualizar los miembros de la casa." },
      { status: 500 }
    );
  }
}
