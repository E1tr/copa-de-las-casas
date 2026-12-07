import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { User, type IUser } from "@/models/User";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
  verifySessionToken,
} from "@/lib/jwt";
import type { HouseName } from "@/lib/houses";

export interface PublicUser {
  id: string;
  username: string;
  role: "director" | "student";
  house: HouseName | null;
  isPrefect: boolean;
  quizScore: number | null;
  quizTimeSeconds: number | null;
  quizCompletedAt: string | null;
  createdAt: string;
}

export function serializeUser(user: IUser): PublicUser {
  return {
    id: user._id.toString(),
    username: user.username,
    role: user.role,
    house: user.house,
    isPrefect: Boolean(user.isPrefect),
    quizScore: user.quizScore ?? null,
    quizTimeSeconds: user.quizTimeSeconds ?? null,
    quizCompletedAt: user.quizCompletedAt
      ? new Date(user.quizCompletedAt).toISOString()
      : null,
    createdAt: user.createdAt
      ? new Date(user.createdAt).toISOString()
      : new Date().toISOString(),
  };
}

export async function setSessionCookie(user: IUser): Promise<void> {
  const token = await signSessionToken({
    userId: user._id.toString(),
    username: user.username,
    role: user.role,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentUser(): Promise<IUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload) return null;

  await connectDB();
  const user = await User.findById(payload.userId);
  return user;
}

export async function requireAuth(): Promise<
  { user: IUser; error?: never } | { user?: never; error: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      error: NextResponse.json(
        { error: "No autenticado. Inicia sesión para continuar." },
        { status: 401 }
      ),
    };
  }
  return { user };
}

export async function requireDirector(): Promise<
  { user: IUser; error?: never } | { user?: never; error: NextResponse }
> {
  const auth = await requireAuth();
  if (auth.error) return auth;

  if (auth.user.role !== "director") {
    return {
      error: NextResponse.json(
        { error: "Acceso denegado. Solo el Director puede realizar esta acción." },
        { status: 403 }
      ),
    };
  }
  return { user: auth.user };
}

export async function requirePrefectOrDirector(): Promise<
  { user: IUser; error?: never } | { user?: never; error: NextResponse }
> {
  const auth = await requireAuth();
  if (auth.error) return auth;

  if (auth.user.role !== "director" && !auth.user.isPrefect) {
    return {
      error: NextResponse.json(
        {
          error:
            "Acceso denegado. Necesitas ser Prefecto de tu casa o Director.",
        },
        { status: 403 }
      ),
    };
  }
  return { user: auth.user };
}
