import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { requireAuth } from "@/lib/auth";

export async function PATCH(request: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const currentPassword =
      typeof body.currentPassword === "string" ? body.currentPassword : "";
    const newPassword =
      typeof body.newPassword === "string" ? body.newPassword : "";

    if (!currentPassword || newPassword.length < 4) {
      return NextResponse.json(
        {
          error:
            "Introduce tu contraseña actual y una nueva de al menos 4 caracteres.",
        },
        { status: 400 }
      );
    }

    const matches = await bcrypt.compare(
      currentPassword,
      auth.user.passwordHash
    );
    if (!matches) {
      return NextResponse.json(
        { error: "La contraseña actual no es correcta." },
        { status: 400 }
      );
    }

    auth.user.passwordHash = await bcrypt.hash(newPassword, 10);
    await auth.user.save();

    return NextResponse.json({
      ok: true,
      message: "Contraseña actualizada correctamente.",
    });
  } catch (error) {
    console.error("PATCH /api/auth/password error:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar la contraseña." },
      { status: 500 }
    );
  }
}
