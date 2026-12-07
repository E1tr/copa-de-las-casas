import { SignJWT, jwtVerify } from "jose";
import type { HouseName } from "./houses";

export const SESSION_COOKIE_NAME = "copa_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 días

export interface SessionPayload {
  userId: string;
  username: string;
  role: "director" | "student";
}

export interface QuizStartPayload {
  userId: string;
  house: HouseName;
  startedAt: number;
  questionIds: string[];
}

function getSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Falta la variable de entorno JWT_SECRET en producción.");
    }
    return new TextEncoder().encode("dev-insecure-copa-de-las-casas-jwt-secret-change-me");
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    username: payload.username,
    role: payload.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.userId !== "string" ||
      typeof payload.username !== "string" ||
      (payload.role !== "director" && payload.role !== "student")
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      username: payload.username,
      role: payload.role,
    };
  } catch {
    return null;
  }
}

export async function signQuizStartToken(
  payload: QuizStartPayload
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(getSecretKey());
}

export async function verifyQuizStartToken(
  token: string
): Promise<QuizStartPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.userId !== "string" ||
      typeof payload.house !== "string" ||
      typeof payload.startedAt !== "number" ||
      !Array.isArray(payload.questionIds)
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      house: payload.house as HouseName,
      startedAt: payload.startedAt,
      questionIds: payload.questionIds as string[],
    };
  } catch {
    return null;
  }
}
