"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  UserPlus,
  UserMinus,
  Users,
  Crown,
  ArrowRightLeft,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { HOUSES, HOUSE_META, type HouseName } from "@/lib/houses";

interface MemberRecord {
  id: string;
  username: string;
  role: "director" | "student";
  house: HouseName | null;
  isPrefect: boolean;
  quizScore: number | null;
  quizTimeSeconds: number | null;
}

interface MembersResponse {
  isDirector: boolean;
  manageableHouses: HouseName[];
  membersByHouse: Record<string, MemberRecord[]>;
  unassignedUsers: MemberRecord[];
  allUsers?: MemberRecord[];
}

export default function PrefectPage() {
  const { user, loading: authLoading } = useAuth();

  const [data, setData] = useState<MembersResponse | null>(null);
  const [selectedHouse, setSelectedHouse] = useState<HouseName>("Gryffindor");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  // Formulario invitar / crear colega
  const [inviteUsername, setInviteUsername] = useState("");
  const [invitePassword, setInvitePassword] = useState("");
  const [inviting, setInviting] = useState(false);

  const canAccess = Boolean(
    user && (user.role === "director" || user.isPrefect)
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/houses/members", { cache: "no-store" });
      if (!res.ok) {
        setData(null);
        return;
      }
      const json = (await res.json()) as MembersResponse;
      setData(json);
      if (json.manageableHouses.length > 0) {
        setSelectedHouse((prev) =>
          json.manageableHouses.includes(prev) ? prev : json.manageableHouses[0]
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && canAccess) {
      void loadData();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, canAccess, loadData]);

  async function mutateMembers(payload: Record<string, unknown>, key: string) {
    setBusyId(key);
    setFeedback(null);
    try {
      const res = await fetch("/api/houses/members", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json.error || "No se pudo completar la operación.",
        });
      } else {
        setFeedback({
          type: "success",
          text: json.message || "Cambios guardados.",
        });
        await loadData();
      }
    } catch {
      setFeedback({ type: "error", text: "Error de conexión." });
    } finally {
      setBusyId(null);
    }
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setInviting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/houses/members", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "invite",
          username: inviteUsername.trim(),
          password: invitePassword,
          targetHouse: selectedHouse,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json.error || "No se pudo crear la cuenta.",
        });
      } else {
        setFeedback({
          type: "success",
          text: `${json.message} Contraseña inicial: ${
            invitePassword || "123456"
          }.`,
        });
        setInviteUsername("");
        setInvitePassword("");
        await loadData();
      }
    } catch {
      setFeedback({ type: "error", text: "Error de conexión." });
    } finally {
      setInviting(false);
    }
  }

  const activeHouseMeta = HOUSE_META[selectedHouse];
  const currentHouseMembers = data?.membersByHouse[selectedHouse] ?? [];

  return (
    <AppShell>
      <div className="space-y-6">
        <section>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-400/90 mb-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            Gestión de miembros y reclutamiento
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-100">
            Panel de Prefecto
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Administra los integrantes de tu casa, ficha a usuarios sin casa o crea
            cuentas nuevas para tus colegas.
          </p>
        </section>

        {!authLoading && !canAccess ? (
          <section className="rounded-2xl bg-[#12151e] border border-white/10 p-6 sm:p-8 text-center space-y-4">
            <div className="text-4xl">🎖️</div>
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-zinc-100">
                Zona reservada a Prefectos y Dirección
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400 max-w-md mx-auto">
                Consigue la mejor nota en el Quiz de tu casa para desbloquear la
                insignia de Prefecto y gestionar a tus miembros.
              </p>
            </div>
            <Link
              href="/quiz"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold px-5 py-2.5 text-xs transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              Ir al Quiz de Prefecto
            </Link>
          </section>
        ) : loading && !data ? (
          <div className="h-64 rounded-2xl bg-[#12151e] border border-white/8 animate-pulse" />
        ) : (
          <>
            {/* Selector de casa si es Director */}
            {data && data.manageableHouses.length > 1 && (
              <div className="flex items-center gap-2 flex-wrap">
                {data.manageableHouses.map((h) => {
                  const meta = HOUSE_META[h];
                  const active = h === selectedHouse;
                  return (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setSelectedHouse(h)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold border transition-all cursor-pointer ${
                        active
                          ? meta.badgeClass
                          : "bg-[#12151e] border-white/8 text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      <span>{meta.emoji}</span>
                      <span>{h}</span>
                      <span className="opacity-70">
                        ({data.membersByHouse[h]?.length ?? 0})
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {feedback && (
              <div
                className={`rounded-xl border px-4 py-3 text-xs ${
                  feedback.type === "error"
                    ? "bg-red-950/60 border-red-800/60 text-red-200"
                    : "bg-emerald-950/60 border-emerald-700/60 text-emerald-200"
                }`}
              >
                {feedback.text}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Miembros actuales de la casa */}
              <section
                className={`rounded-2xl bg-[#12151e] border ${activeHouseMeta.borderClass} p-5 space-y-4`}
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-zinc-100 flex items-center gap-2">
                    <span>{activeHouseMeta.emoji}</span>
                    Miembros de {selectedHouse} ({currentHouseMembers.length})
                  </h2>
                </div>

                {currentHouseMembers.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-4 text-center">
                    Esta casa no tiene miembros actualmente.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {currentHouseMembers.map((m) => {
                      const isSelf = user?.id === m.id;
                      const canExpel =
                        data?.isDirector ||
                        (!isSelf && m.role !== "director");
                      return (
                        <div
                          key={m.id}
                          className="flex items-center justify-between gap-2 rounded-xl bg-[#0b0d12] border border-white/6 px-3.5 py-2.5"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-bold text-zinc-100 truncate">
                                {m.username}
                              </span>
                              {m.role === "director" && (
                                <Crown className="w-3.5 h-3.5 text-amber-400" />
                              )}
                              {m.isPrefect && <span title="Prefecto">🎖️</span>}
                              {isSelf && (
                                <span className="text-[10px] text-zinc-500">
                                  (tú)
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-zinc-500">
                              {m.quizScore !== null
                                ? `Quiz: ${m.quizScore}/10 en ${m.quizTimeSeconds}s`
                                : "Sin quiz realizado"}
                            </p>
                          </div>

                          {canExpel && (
                            <button
                              type="button"
                              disabled={busyId === `remove-${m.id}`}
                              onClick={() =>
                                void mutateMembers(
                                  { action: "remove", userId: m.id },
                                  `remove-${m.id}`
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-red-950/60 hover:bg-red-900/70 border border-red-800/60 px-2.5 py-1.5 text-[11px] font-semibold text-red-200 transition-colors cursor-pointer disabled:opacity-40"
                            >
                              <UserMinus className="w-3.5 h-3.5" />
                              Expulsar
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Derecha: Reclutar sin casa + Invitar nuevo colega */}
              <div className="space-y-5">
                {/* Usuarios sin casa */}
                <section className="rounded-2xl bg-[#12151e] border border-white/10 p-5 space-y-3">
                  <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
                    <Users className="w-4 h-4 text-amber-400" />
                    Usuarios sin casa ({data?.unassignedUsers.length ?? 0})
                  </h2>

                  {!data || data.unassignedUsers.length === 0 ? (
                    <p className="text-xs text-zinc-500 py-2">
                      No hay nadie esperando asignación ahora mismo.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {data.unassignedUsers.map((u) => (
                        <div
                          key={u.id}
                          className="flex items-center justify-between gap-2 rounded-xl bg-[#0b0d12] border border-white/6 px-3.5 py-2.5"
                        >
                          <span className="text-sm font-semibold text-zinc-200 truncate">
                            🪄 {u.username}
                          </span>
                          <button
                            type="button"
                            disabled={busyId === `add-${u.id}`}
                            onClick={() =>
                              void mutateMembers(
                                {
                                  action: "add",
                                  userId: u.id,
                                  targetHouse: selectedHouse,
                                },
                                `add-${u.id}`
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-950/70 hover:bg-emerald-900/70 border border-emerald-700/60 px-2.5 py-1.5 text-[11px] font-bold text-emerald-200 transition-colors cursor-pointer disabled:opacity-40"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            Fichar en {selectedHouse}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Invitar / Crear nuevo colega directamente */}
                <section className="rounded-2xl bg-[#12151e] border border-white/10 p-5 space-y-3.5">
                  <div>
                    <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
                      <UserPlus className="w-4 h-4 text-amber-400" />
                      Invitar nuevo colega a {selectedHouse}
                    </h2>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      Crea una cuenta directamente dentro de {selectedHouse}. Si dejas
                      la contraseña vacía, será <code className="text-amber-300">123456</code>.
                    </p>
                  </div>

                  <form onSubmit={handleInvite} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={32}
                        value={inviteUsername}
                        onChange={(e) => setInviteUsername(e.target.value)}
                        placeholder="Nombre del colega"
                        className="rounded-xl bg-[#0b0d12] border border-white/10 px-3 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/50"
                      />
                      <input
                        type="text"
                        value={invitePassword}
                        onChange={(e) => setInvitePassword(e.target.value)}
                        placeholder="Contraseña (opc. 123456)"
                        className="rounded-xl bg-[#0b0d12] border border-white/10 px-3 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/50"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={inviting}
                      className="w-full rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold py-2.5 text-xs transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {inviting
                        ? "Creando cuenta..."
                        : `Reclutar en ${selectedHouse}`}
                    </button>
                  </form>
                </section>
              </div>
            </div>

            {/* Control Exclusivo del Director: Mover a cualquier usuario entre casas */}
            {data?.isDirector && data.allUsers && (
              <section className="rounded-2xl bg-[#12151e] border border-amber-500/20 p-5 space-y-3.5">
                <div>
                  <h2 className="text-sm font-bold text-amber-200 flex items-center gap-2">
                    <ArrowRightLeft className="w-4 h-4 text-amber-400" />
                    Control del Director: Reasignar cualquier miembro
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Mueve a cualquier persona entre las 4 casas (al cambiar de casa se
                    reinicia su quiz y se recalcula el Prefecto de su casa anterior).
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {data.allUsers.map((u) => (
                    <div
                      key={u.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-[#0b0d12] border border-white/8 px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-xs font-bold text-zinc-100 truncate">
                          {u.username}
                        </span>
                        {u.role === "director" && (
                          <Crown className="w-3 h-3 text-amber-400 shrink-0" />
                        )}
                        {u.isPrefect && <span className="text-xs">🎖️</span>}
                      </div>

                      <select
                        value={u.house ?? ""}
                        disabled={busyId === `move-${u.id}`}
                        onChange={(e) =>
                          void mutateMembers(
                            {
                              action: "move",
                              userId: u.id,
                              targetHouse: e.target.value || null,
                            },
                            `move-${u.id}`
                          )
                        }
                        className="rounded-lg bg-[#161b28] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-amber-500/50 cursor-pointer"
                      >
                        <option value="">🪄 Sin casa</option>
                        {HOUSES.map((h) => (
                          <option key={h} value={h}>
                            {HOUSE_META[h].emoji} {h}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
