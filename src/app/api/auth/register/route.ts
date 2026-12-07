import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { serializeUser, setSessionCookie } from "@/lib/auth";
import { isValidHouse, type HouseName } from "@/lib/houses";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const username =
      typeof body.username === "string" ? body.username.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const rawHouse = body.house;

    if (username.length < 2 || username.length > 32) {
      return NextResponse.json(
        { error: "El nombre de usuario debe tener entre 2 y 32 caracteres." },
        { status: 400 }
      );
    }

    if (password.length < 4) {
      return NextResponse.json(
        { error: "La contraseña debe tener al menos 4 caracteres." },
        { status: 400 }
      );
    }

    let house: HouseName | null = null;
    if (rawHouse !== undefined && rawHouse !== null && rawHouse !== "") {
      if (!isValidHouse(rawHouse)) {
        return NextResponse.json(
          { error: "La casa seleccionada no es válida." },
          { status: 400 }
        );
      }
      house = rawHouse;
    }

    await connectDB();

    const existing = await User.findOne({
      usernameLower: username.toLowerCase(),
    });
    if (existing) {
      return NextResponse.json(
        { error: "Ese nombre de usuario ya está en uso." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      username,
      usernameLower: username.toLowerCase(),
      passwordHash,
      role: "student",
      house,
      isPrefect: false,
      quizScore: null,
      quizTimeSeconds: null,
      quizCompletedAt: null,
    });

    await setSessionCookie(newUser);

    return NextResponse.json(
      { user: serializeUser(newUser) },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/auth/register error:", error);
    return NextResponse.json(
      { error: "Error interno al registrar la cuenta." },
      { status: 500 }
    );
  }
}
