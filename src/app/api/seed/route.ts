import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { Rule } from "@/models/Rule";
import { getCurrentUser } from "@/lib/auth";
import {
  DEFAULT_SEED_PASSWORD,
  SEED_RULES,
  SEED_USERS,
} from "@/lib/seed-data";

export async function GET() {
  try {
    await connectDB();
    const [usersCount, rulesCount] = await Promise.all([
      User.countDocuments(),
      Rule.countDocuments(),
    ]);
    return NextResponse.json({
      initialized: usersCount > 0,
      usersCount,
      rulesCount,
    });
  } catch (error) {
    console.error("GET /api/seed error:", error);
    const rawMsg = error instanceof Error ? error.message : String(error);
    let hint = "No se pudo conectar con MongoDB Atlas.";
    if (rawMsg.includes("bad auth") || rawMsg.includes("Authentication failed")) {
      hint =
        "Contraseña o usuario de MongoDB incorrectos (bad auth). Revisa MONGODB_URI en .env.local y reinicia el servidor.";
    } else if (
      rawMsg.includes("ENOTFOUND") ||
      rawMsg.includes("ETIMEDOUT") ||
      rawMsg.includes("Could not connect to any servers") ||
      rawMsg.includes("whitelist")
    ) {
      hint =
        "MongoDB Atlas rechazó la conexión. Asegúrate de tener 0.0.0.0/0 permitido en Network Access.";
    }
    return NextResponse.json(
      {
        error: hint,
        details: process.env.NODE_ENV !== "production" ? rawMsg : undefined,
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    await connectDB();

    const existingUsersCount = await User.countDocuments();

    // Si ya hay usuarios, solo el Director autenticado o la clave SEED_SECRET pueden re-ejecutar el seed
    if (existingUsersCount > 0) {
      const currentUser = await getCurrentUser();
      const seedSecret = process.env.SEED_SECRET;
      const providedSecret = request.headers.get("x-seed-secret");
      const hasValidSecret = Boolean(
        seedSecret && providedSecret && providedSecret === seedSecret
      );

      if (!hasValidSecret && currentUser?.role !== "director") {
        return NextResponse.json(
          {
            error:
              "La base de datos ya fue inicializada. Solo el Director puede volver a ejecutar el seed.",
          },
          { status: 403 }
        );
      }
    }

    const defaultHash = await bcrypt.hash(DEFAULT_SEED_PASSWORD, 10);

    const createdUsers: string[] = [];
    for (const spec of SEED_USERS) {
      const exists = await User.findOne({
        usernameLower: spec.username.toLowerCase(),
      });
      if (!exists) {
        await User.create({
          username: spec.username,
          usernameLower: spec.username.toLowerCase(),
          passwordHash: defaultHash,
          role: spec.role,
          house: spec.house,
          isPrefect: false,
          quizScore: null,
          quizTimeSeconds: null,
          quizCompletedAt: null,
        });
        createdUsers.push(spec.username);
      }
    }

    const createdRules: string[] = [];
    for (const spec of SEED_RULES) {
      const exists = await Rule.findOne({ title: spec.title });
      if (!exists) {
        await Rule.create({
          title: spec.title,
          description: spec.description,
          points: spec.points,
          type: spec.type,
          aggravatedPoints: spec.aggravatedPoints ?? null,
          aggravatedDescription: spec.aggravatedDescription ?? "",
        });
        createdRules.push(spec.title);
      } else if (
        spec.aggravatedPoints !== undefined &&
        (exists.aggravatedPoints === null ||
          exists.aggravatedPoints === undefined)
      ) {
        exists.aggravatedPoints = spec.aggravatedPoints;
        exists.aggravatedDescription = spec.aggravatedDescription ?? "";
        await exists.save();
      }
    }

    return NextResponse.json({
      ok: true,
      message:
        createdUsers.length > 0 || createdRules.length > 0
          ? "Seed ejecutado correctamente."
          : "Los datos iniciales ya existían en la base de datos.",
      defaultPassword: DEFAULT_SEED_PASSWORD,
      createdUsers,
      createdRules,
    });
  } catch (error) {
    console.error("POST /api/seed error:", error);
    return NextResponse.json(
      { error: "Error al ejecutar el seed inicial." },
      { status: 500 }
    );
  }
}
