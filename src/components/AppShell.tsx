"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Trophy,
  Sparkles,
  ShieldCheck,
  ScrollText,
  CalendarClock,
  LogOut,
  KeyRound,
  Crown,
  X,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { HOUSE_META } from "@/lib/houses";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();

  const [pwdOpen, setPwdOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwdStatus, setPwdStatus] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [pwdSaving, setPwdSaving] = useState(false);

  const canManageHouse = Boolean(
    user && (user.role === "director" || user.isPrefect)
  );

  const navItems = [
    { href: "/", label: "Copa", icon: Trophy },
    { href: "/quiz", label: "Quiz", icon: Sparkles },
    ...(canManageHouse
      ? [{ href: "/prefect", label: "Prefecto", icon: ShieldCheck }]
      : []),
    { href: "/rules", label: "Retos", icon: ScrollText },
    { href: "/history", label: "Histórico", icon: CalendarClock },
  ];

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPwdSaving(true);
    setPwdStatus(null);
    try {
      const res = await fetch("/api/auth/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwdStatus({
          type: "error",
          text: data.error || "No se pudo cambiar la contraseña.",
        });
      } else {
        setPwdStatus({
          type: "success",
          text: "Contraseña actualizada con éxito.",
        });
        setCurrentPassword("");
        setNewPassword("");
      }
    } catch {
      setPwdStatus({ type: "error", text: "Error de conexión." });
    } finally {
      setPwdSaving(false);
    }
  }

  const houseMeta = user?.house ? HOUSE_META[user.house] : null;

  return (
    <div className="min-h-screen flex flex-col pb-24 md:pb-8">
      {/* Header superior */}
      <header className="sticky top-0 z-30 border-b border-white/8 bg-[#0b0d12]/88 backdrop-blur-md">
        <div className="mx-auto max-w-5xl px-4 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 group min-w-0">
            <div className="h-9 w-9 shrink-0 rounded-xl bg-gradient-to-br from-amber-500/20 to-amber-700/10 border border-amber-500/35 flex items-center justify-center shadow-inner">
              <Trophy className="w-4.5 h-4.5 text-amber-400 group-hover:scale-105 transition-transform" />
            </div>
            <div className="truncate">
              <p className="font-display text-sm sm:text-base font-bold tracking-wide text-amber-100 truncate">
                Copa de las Casas
              </p>
              <p className="text-[11px] text-zinc-400 hidden sm:block">
                Edición Hogwarts entre Colegas
              </p>
            </div>
          </Link>

          {/* Navegación Desktop */}
          <nav className="hidden md:flex items-center gap-1 bg-[#12151e] border border-white/8 p-1 rounded-xl">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    active
                      ? "bg-amber-500/18 text-amber-200 border border-amber-500/30"
                      : "text-zinc-400 hover:text-zinc-100 hover:bg-white/5 border border-transparent"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Info Usuario + Acciones */}
          <div className="flex items-center gap-2 shrink-0">
            {!loading && user && (
              <div className="flex items-center gap-2 rounded-xl bg-[#12151e] border border-white/8 px-2.5 py-1.5">
                <span className="text-sm leading-none" title={user.house ?? "Sin casa"}>
                  {houseMeta ? houseMeta.emoji : "🪄"}
                </span>
                <div className="leading-tight hidden xs:block">
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-semibold text-zinc-100 max-w-[90px] truncate">
                      {user.username}
                    </span>
                    {user.role === "director" && (
                      <span
                        title="Director"
                        className="inline-flex items-center text-amber-400"
                      >
                        <Crown className="w-3 h-3" />
                      </span>
                    )}
                    {user.isPrefect && (
                      <span title="Prefecto de Casa" className="text-xs leading-none">
                        🎖️
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-zinc-400">
                    {user.role === "director" && user.isPrefect
                      ? "Director · Prefecto"
                      : user.role === "director"
                      ? "Director"
                      : user.isPrefect
                      ? "Prefecto"
                      : user.house ?? "Sin casa"}
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setPwdStatus(null);
                setPwdOpen(true);
              }}
              title="Cambiar contraseña"
              className="p-2 rounded-xl bg-[#12151e] border border-white/8 text-zinc-400 hover:text-amber-300 hover:border-amber-500/30 transition-colors cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => void logout()}
              title="Cerrar sesión"
              className="p-2 rounded-xl bg-[#12151e] border border-white/8 text-zinc-400 hover:text-red-400 hover:border-red-500/30 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Contenido Principal */}
      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-5 sm:py-7">
        {children}
      </main>

      {/* Barra de Navegación Inferior (Mobile-first) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-white/10 bg-[#0d1017]/95 backdrop-blur-lg pb-[env(safe-area-inset-bottom)]">
        <div
          className="grid h-16 max-w-lg mx-auto"
          style={{
            gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))`,
          }}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                  active ? "text-amber-300" : "text-zinc-500 hover:text-zinc-200"
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? "scale-105" : ""}`} />
                <span className="text-[10px] font-semibold tracking-tight">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Modal Cambio de Contraseña */}
      {pwdOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#131722] border border-white/10 p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-zinc-100 flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-amber-400" />
                Cambiar contraseña
              </h2>
              <button
                type="button"
                onClick={() => setPwdOpen(false)}
                className="p-1 text-zinc-400 hover:text-zinc-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePasswordSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">
                  Contraseña actual
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Por defecto: 123456"
                  className="w-full rounded-xl bg-[#0b0d12] border border-white/10 px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/50"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">
                  Nueva contraseña
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Mínimo 4 caracteres"
                  className="w-full rounded-xl bg-[#0b0d12] border border-white/10 px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/50"
                />
              </div>

              {pwdStatus && (
                <p
                  className={`text-xs rounded-lg px-3 py-2 border ${
                    pwdStatus.type === "error"
                      ? "bg-red-950/60 border-red-800/60 text-red-300"
                      : "bg-emerald-950/60 border-emerald-800/60 text-emerald-300"
                  }`}
                >
                  {pwdStatus.text}
                </p>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPwdOpen(false)}
                  className="flex-1 rounded-xl border border-white/10 py-2.5 text-xs font-semibold text-zinc-300 hover:bg-white/5 cursor-pointer"
                >
                  Cerrar
                </button>
                <button
                  type="submit"
                  disabled={pwdSaving}
                  className="flex-1 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold py-2.5 text-xs transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {pwdSaving ? "Guardando..." : "Actualizar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
