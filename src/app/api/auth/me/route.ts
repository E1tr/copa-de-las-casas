import { NextResponse } from "next/server";
import { getCurrentUser, serializeUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ user: null }, { status: 401 });
    }
    return NextResponse.json({ user: serializeUser(user) });
  } catch (error) {
    console.error("GET /api/auth/me error:", error);
    return NextResponse.json(
      { error: "Error al validar la sesión." },
      { status: 500 }
    );
  }
}
