"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Trophy, Sparkles, Database, Shield, ArrowRight } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { HOUSES, HOUSE_META } from "@/lib/houses";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setUser } = useAuth();

  const [tab, setTab] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [house, setHouse] = useState<string>("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [seedState, setSeedState] = useState<{
    checked: boolean;
    initialized: boolean;
    running: boolean;
    message: string | null;
    dbError: string | null;
  }>({
    checked: false,
    initialized: true,
    running: false,
    message: null,
    dbError: null,
  });

  useEffect(() => {
    fetch("/api/seed", { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          setSeedState((prev) => ({
            ...prev,
            checked: true,
            dbError:
              data?.error ||
              "No se pudo conectar con MongoDB. Revisa .env.local y reinicia npm run dev.",
          }));
          return;
        }
        if (data && typeof data.initialized === "boolean") {
          setSeedState((prev) => ({
            ...prev,
            checked: true,
            initialized: data.initialized,
            dbError: null,
          }));
        }
      })
      .catch(() => {
        setSeedState((prev) => ({
          ...prev,
          checked: true,
          dbError: "Error de red al comprobar /api/seed.",
        }));
      });
  }, []);

  async function handleRunSeed() {
    setSeedState((prev) => ({ ...prev, running: true, message: null }));
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setSeedState((prev) => ({
          ...prev,
          running: false,
          message: data.error || "Error al inicializar la base de datos.",
        }));
      } else {
        setSeedState({
          checked: true,
          initialized: true,
          running: false,
          message: `¡Listo! Cuentas creadas (${data.createdUsers?.length ?? 0}) con contraseña inicial "${data.defaultPassword}".`,
          dbError: null,
        });
      }
    } catch {
      setSeedState((prev) => ({
        ...prev,
        running: false,
        message: "No se pudo conectar con /api/seed.",
      }));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint =
        tab === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        tab === "login"
          ? { username, password }
          : { username, password, house: house || null };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "No se pudo completar la operación.");
        return;
      }

      setUser(data.user);
      const nextUrl = searchParams.get("next");
      router.push(nextUrl && nextUrl.startsWith("/") ? nextUrl : "/");
      router.refresh();
    } catch {
      setError("Error de conexión con el servidor.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        {/* Escudo / Marca */}
        <div className="text-center space-y-2">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-gradient-to-br from-amber-500/20 via-amber-600/10 to-transparent border border-amber-500/35 flex items-center justify-center shadow-[0_0_30px_-8px_rgba(212,163,56,0.5)]">
            <Trophy className="w-7 h-7 text-amber-400" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-amber-100">
            Copa de las Casas
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            Puntos por media, Quiz de Prefecto y salseo oficial del grupo.
          </p>
        </div>

        {/* Banner de error de conexión a MongoDB */}
        {seedState.dbError && (
          <div className="rounded-2xl bg-red-950/55 border border-red-700/60 p-4 space-y-1.5 text-xs text-red-200">
            <p className="font-bold text-red-100">
              No hay conexión con MongoDB Atlas
            </p>
            <p>{seedState.dbError}</p>
          </div>
        )}

        {/* Banner Seed Inicial (solo aparece si la BD está vacía) */}
        {seedState.checked && !seedState.initialized && !seedState.dbError && (
          <div className="rounded-2xl bg-amber-950/35 border border-amber-600/40 p-4 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <Database className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-100/90 space-y-1">
                <p className="font-semibold text-amber-200">
                  Base de datos vacía detectada
                </p>
                <p className="text-amber-200/75">
                  Carga los 7 participantes iniciales (Daniel, Xicle, Castillo,
                  Secu, Lorena, Marta y Piro) y los 10 retos del catálogo con un clic.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={seedState.running}
              onClick={handleRunSeed}
              className="w-full rounded-xl bg-amber-500/90 hover:bg-amber-400 text-zinc-950 font-bold py-2 text-xs transition-colors disabled:opacity-50 cursor-pointer"
            >
              {seedState.running
                ? "Inicializando..."
                : "Inicializar Copa (Ejecutar Seed)"}
            </button>
          </div>
        )}

        {seedState.message && (
          <div className="rounded-xl bg-emerald-950/50 border border-emerald-700/50 px-4 py-3 text-xs text-emerald-200">
            {seedState.message}
          </div>
        )}

        {/* Tarjeta Auth */}
        <div className="rounded-2xl bg-[#12151e] border border-white/10 p-6 shadow-2xl space-y-5">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0b0d12] border border-white/8">
            <button
              type="button"
              onClick={() => {
                setTab("login");
                setError(null);
              }}
              className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                tab === "login"
                  ? "bg-[#1c2130] text-amber-200 shadow"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("register");
                setError(null);
              }}
              className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                tab === "register"
                  ? "bg-[#1c2130] text-amber-200 shadow"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Crear cuenta
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Nombre de usuario
              </label>
              <input
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={tab === "login" ? "Ej: Daniel, Xicle, Lorena..." : "Tu apodo del grupo"}
                className="w-full rounded-xl bg-[#0b0d12] border border-white/10 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Contraseña
              </label>
              <input
                type="password"
                required
                minLength={4}
                autoComplete={
                  tab === "login" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl bg-[#0b0d12] border border-white/10 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/50"
              />
            </div>

            {tab === "register" && (
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                  Casa (opcional)
                </label>
                <select
                  value={house}
                  onChange={(e) => setHouse(e.target.value)}
                  className="w-full rounded-xl bg-[#0b0d12] border border-white/10 px-3.5 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-amber-500/50"
                >
                  <option value="">
                    🪄 Sin casa (esperar a que un Prefecto o Director me fiche)
                  </option>
                  {HOUSES.map((h) => (
                    <option key={h} value={h}>
                      {HOUSE_META[h].emoji} {h}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-zinc-500 mt-1">
                  Si entras sin casa, cualquier Prefecto podrá reclutarte desde su panel.
                </p>
              </div>
            )}

            {error && (
              <div className="rounded-xl bg-red-950/60 border border-red-800/70 px-3.5 py-2.5 text-xs text-red-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold py-3 text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <span>
                {loading
                  ? "Entrando al castillo..."
                  : tab === "login"
                  ? "Entrar al Gran Comedor"
                  : "Registrar cuenta"}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* Mini leyenda de casas */}
        <div className="grid grid-cols-4 gap-2 text-center">
          {HOUSES.map((h) => (
            <div
              key={h}
              className={`rounded-xl bg-[#12151e]/80 border ${HOUSE_META[h].borderClass} py-2 px-1`}
            >
              <div className="text-base leading-none">{HOUSE_META[h].emoji}</div>
              <p className="text-[10px] font-semibold text-zinc-300 mt-1 truncate">
                {h}
              </p>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-center gap-4 text-[11px] text-zinc-500">
          <span className="inline-flex items-center gap-1">
            <Shield className="w-3 h-3" /> Sesión JWT HttpOnly
          </span>
          <span className="inline-flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> RBAC en Servidor
          </span>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-xs text-zinc-500">
          Cargando...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
