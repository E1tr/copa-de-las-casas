"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Plus,
  Trash2,
  Users,
  Flame,
  Medal,
  Crown,
  Calendar,
  ChevronDown,
  ChevronUp,
  Scale,
  Zap,
  Dices,
  PowerOff,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { useAzkaban } from "@/components/AzkabanProvider";
import { AddPointsModal } from "@/components/AddPointsModal";
import {
  HOUSE_META,
  formatMonthLabel,
  getCurrentMonthKey,
  isValidMonthKey,
  type HouseName,
} from "@/lib/houses";

interface HouseMember {
  id: string;
  username: string;
  role: "director" | "student";
  isPrefect: boolean;
  points: number;
  quizScore: number | null;
  quizTimeSeconds: number | null;
}

interface HouseStanding {
  house: HouseName;
  memberCount: number;
  totalPoints: number;
  averagePoints: number;
  prefect: {
    id: string;
    username: string;
    quizScore: number | null;
    quizTimeSeconds: number | null;
  } | null;
  members: HouseMember[];
}

interface IndividualEntry {
  id: string;
  username: string;
  role: "director" | "student";
  house: HouseName;
  isPrefect: boolean;
  points: number;
}

interface LogEntry {
  id: string;
  userId: string;
  userName: string;
  house: HouseName;
  ruleTitle: string;
  note: string;
  points: number;
  isHouseAdjustment?: boolean;
  awardedByName: string;
  monthKey: string;
  createdAt: string;
}

interface DashboardResponse {
  monthKey: string;
  currentMonth: string;
  availableMonths: string[];
  houses: HouseStanding[];
  individualRanking: IndividualEntry[];
  recentLogs: LogEntry[];
  unassignedCount: number;
}

function DashboardContent() {
  const { user } = useAuth();
  const {
    activeEvent,
    openActivateModal,
    openRollModal,
    closeEvent,
    closingEvent,
  } = useAzkaban();
  const searchParams = useSearchParams();
  const router = useRouter();

  const initialMonth = searchParams.get("month");
  const [monthKey, setMonthKey] = useState<string>(
    initialMonth && isValidMonthKey(initialMonth)
      ? initialMonth
      : getCurrentMonthKey()
  );

  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"feed" | "individual">("feed");
  const [expandedHouses, setExpandedHouses] = useState<Record<string, boolean>>({
    Gryffindor: true,
    Hufflepuff: true,
    Ravenclaw: true,
    Slytherin: false,
  });

  const [pointsModalOpen, setPointsModalOpen] = useState(false);
  const [deletingLogId, setDeletingLogId] = useState<string | null>(null);

  const loadDashboard = useCallback(
    async (targetMonth: string, options?: { silent?: boolean }) => {
      if (!options?.silent) {
        setLoading(true);
      }
      setError(null);
      try {
        const res = await fetch(
          `/api/dashboard?month=${encodeURIComponent(targetMonth)}`,
          { cache: "no-store" }
        );
        if (res.status === 401) {
          router.push("/login");
          return;
        }
        const json = await res.json();
        if (!res.ok) {
          setError(json.error || "No se pudo cargar el marcador.");
          return;
        }
        setData(json as DashboardResponse);
      } catch {
        setError("Error de conexión al cargar la Copa.");
      } finally {
        if (!options?.silent) {
          setLoading(false);
        }
      }
    },
    [router]
  );

  useEffect(() => {
    void loadDashboard(monthKey);
  }, [monthKey, loadDashboard]);

  // Refrescar marcador silenciosamente cuando alguien tira una Carta de Azkaban
  useEffect(() => {
    const handleAzkabanUpdate = () => {
      void loadDashboard(monthKey, { silent: true });
    };
    window.addEventListener("azkaban:updated", handleAzkabanUpdate);
    return () => {
      window.removeEventListener("azkaban:updated", handleAzkabanUpdate);
    };
  }, [monthKey, loadDashboard]);

  const isDirector = user?.role === "director";

  const maxPositiveAverage = useMemo(() => {
    if (!data) return 1;
    const positives = data.houses.map((h) => Math.max(0, h.averagePoints));
    return Math.max(10, ...positives);
  }, [data]);

  const studentsWithHouse = useMemo(() => {
    if (!data) return [];
    return data.individualRanking.map((m) => ({
      id: m.id,
      username: m.username,
      house: m.house,
    }));
  }, [data]);

  const azkabanHousePreview = useMemo(() => {
    if (!activeEvent || !data) return [];
    return data.houses
      .filter((h) => h.memberCount > 0)
      .map((h) => {
        const rolls = activeEvent.results.filter((r) => r.house === h.house);
        const rawSum = rolls.reduce((acc, r) => acc + r.points, 0);
        const avgPerRoller = rolls.length > 0 ? rawSum / rolls.length : null;
        return {
          house: h.house,
          rollers: rolls.length,
          members: h.memberCount,
          avgPerRoller,
          needsBalance: rolls.length > 0 && rolls.length < h.memberCount,
        };
      })
      .filter((item) => item.rollers > 0);
  }, [activeEvent, data]);

  async function handleDeleteLog(logId: string) {
    if (!isDirector) return;
    setDeletingLogId(logId);
    try {
      const res = await fetch(`/api/logs/${logId}`, { method: "DELETE" });
      if (res.ok) {
        await loadDashboard(monthKey);
      }
    } finally {
      setDeletingLogId(null);
    }
  }

  function toggleHouse(house: HouseName) {
    setExpandedHouses((prev) => ({ ...prev, [house]: !prev[house] }));
  }

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Cabecera del Mes y Botón Director */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-400/90 mb-1">
              <Scale className="w-3.5 h-3.5" />
              Ranking ponderado por media de miembros
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-100 capitalize">
              Copa de {formatMonthLabel(monthKey)}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Selector de mes YYYY-MM */}
            <div className="relative flex items-center bg-[#12151e] border border-white/10 rounded-xl px-3 py-2">
              <Calendar className="w-4 h-4 text-zinc-400 mr-2 shrink-0" />
              <select
                value={monthKey}
                onChange={(e) => setMonthKey(e.target.value)}
                aria-label="Seleccionar mes"
                className="bg-transparent text-xs sm:text-sm font-semibold text-zinc-100 focus:outline-none cursor-pointer pr-1 capitalize"
              >
                {(data?.availableMonths ?? [monthKey]).map((m) => (
                  <option
                    key={m}
                    value={m}
                    className="bg-[#12151e] text-zinc-100"
                  >
                    {m} · {formatMonthLabel(m)}
                  </option>
                ))}
              </select>
            </div>

            {/* Botones EXCLUSIVOS DIRECTOR */}
            {isDirector && (
              <>
                {!activeEvent && (
                  <button
                    type="button"
                    onClick={openActivateModal}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-700/90 via-fuchsia-700/90 to-red-700/90 hover:brightness-115 border border-purple-400/40 text-zinc-50 font-bold px-3.5 py-2.5 text-xs sm:text-sm shadow-[0_0_22px_-6px_rgba(168,85,247,0.65)] transition-all cursor-pointer"
                  >
                    <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
                    <span>⚡ Activar Carta de Azkaban</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setPointsModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold px-4 py-2.5 text-xs sm:text-sm shadow-[0_0_20px_-4px_rgba(245,158,11,0.5)] transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Añadir / Restar Puntos</span>
                </button>
              </>
            )}
          </div>
        </section>

        {/* Panel EN VIVO: La Carta de Azkaban */}
        {activeEvent && (
          <section className="rounded-2xl bg-gradient-to-br from-[#191326] via-[#121420] to-[#1a1016] border border-purple-500/40 p-4 sm:p-5 shadow-[0_0_35px_-10px_rgba(147,51,234,0.45)] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600/20 border border-red-500/50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-red-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-red-400 animate-ping" />
                    En vivo
                  </span>
                  <span className="text-[11px] font-semibold text-purple-300">
                    {activeEvent.results.length}{" "}
                    {activeEvent.results.length === 1 ? "tirada" : "tiradas"} registradas
                  </span>
                </div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-zinc-50 flex items-center gap-2">
                  <Zap className="w-4.5 h-4.5 text-amber-400 shrink-0" />
                  {activeEvent.title}
                </h2>
                {activeEvent.description && (
                  <p className="text-xs text-zinc-300/90">
                    {activeEvent.description}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap shrink-0">
                {!activeEvent.hasRolled && (
                  <button
                    type="button"
                    onClick={openRollModal}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 text-zinc-950 font-extrabold px-3.5 py-2 text-xs shadow cursor-pointer"
                  >
                    <Dices className="w-4 h-4" />
                    Tirar mi carta
                  </button>
                )}

                {isDirector && (
                  <button
                    type="button"
                    disabled={closingEvent}
                    onClick={() => void closeEvent()}
                    title="Cierra la ronda y equilibra automáticamente la media de cada casa según quienes hayan tirado"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-950/80 hover:bg-red-900/90 border border-red-600/60 text-red-200 font-bold px-3.5 py-2 text-xs transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <PowerOff className="w-3.5 h-3.5" />
                    {closingEvent ? "Cerrando..." : "Cerrar y equilibrar"}
                  </button>
                )}
              </div>
            </div>

            {/* Resultado propio (si ya tiró) */}
            {activeEvent.myResult && (
              <div className="rounded-xl bg-black/35 border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-lg shrink-0">
                    {activeEvent.myResult.outcomeEmoji}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">
                      Tu carta en esta ronda
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-zinc-100 truncate">
                      {activeEvent.myResult.outcomeTitle}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 text-xs font-extrabold tabular-nums px-2.5 py-1 rounded-lg border ${
                    activeEvent.myResult.points > 0
                      ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                      : activeEvent.myResult.points < 0
                      ? "bg-red-500/15 border-red-500/40 text-red-300"
                      : "bg-sky-500/15 border-sky-500/40 text-sky-300"
                  }`}
                >
                  {activeEvent.myResult.points > 0
                    ? `+${activeEvent.myResult.points} pts`
                    : activeEvent.myResult.points < 0
                    ? `${activeEvent.myResult.points} pts`
                    : "0 pts"}
                </span>
              </div>
            )}

            {/* Lista en tiempo real de tiradas (principalmente para el Director, visible también en vivo) */}
            {isDirector && (
              <div className="space-y-3 pt-1 border-t border-white/8">
                {azkabanHousePreview.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                      Impacto proporcional en la media al cerrar
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {azkabanHousePreview.map((item) => {
                        const meta = HOUSE_META[item.house];
                        const avg = item.avgPerRoller ?? 0;
                        return (
                          <span
                            key={item.house}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${meta.badgeClass}`}
                          >
                            <span>{meta.emoji}</span>
                            <span>
                              {item.house} ({item.rollers}/{item.members}):
                            </span>
                            <strong className="tabular-nums">
                              {avg > 0 ? `+${avg.toFixed(1)}` : avg.toFixed(1)}
                            </strong>
                            {item.needsBalance && (
                              <span
                                title="Al cerrar se aplicará ajuste proporcional para compensar a los ausentes"
                                className="opacity-75 text-[10px]"
                              >
                                ⚖️
                              </span>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Tiradas en tiempo real
                </p>
                {activeEvent.results.length === 0 ? (
                  <p className="text-xs text-zinc-500 italic py-1">
                    Esperando a que los alumnos tiren su carta desde sus móviles...
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeEvent.results.map((r) => (
                      <div
                        key={r.userId}
                        className="flex items-center justify-between gap-2 rounded-xl bg-black/40 border border-white/8 px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-base shrink-0">
                            {r.outcomeEmoji}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-zinc-100 truncate">
                              {r.username}{" "}
                              {r.house && (
                                <span className="text-[11px] font-normal text-zinc-400">
                                  {HOUSE_META[r.house].emoji}
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-zinc-400 truncate">
                              {r.outcomeTitle}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 font-extrabold tabular-nums px-2 py-0.5 rounded-md ${
                            r.points > 0
                              ? "bg-emerald-500/15 text-emerald-300"
                              : r.points < 0
                              ? "bg-red-500/15 text-red-300"
                              : "bg-sky-500/15 text-sky-300"
                          }`}
                        >
                          {r.points > 0
                            ? `+${r.points}`
                            : r.points === 0
                            ? "0"
                            : r.points}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {error && (
          <div className="rounded-2xl bg-red-950/50 border border-red-800/60 p-4 text-sm text-red-200">
            {error}
          </div>
        )}

        {/* Tarjetas de las 4 Casas */}
        {loading && !data ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-52 rounded-2xl bg-[#12151e] border border-white/8 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data?.houses.map((item, idx) => {
              const meta = HOUSE_META[item.house];
              const isLeader =
                idx === 0 && item.memberCount > 0 && item.averagePoints > 0;
              const barPercent =
                item.memberCount === 0
                  ? 0
                  : item.averagePoints <= 0
                  ? 4
                  : Math.min(
                      100,
                      Math.max(8, (item.averagePoints / maxPositiveAverage) * 100)
                    );
              const isExpanded = Boolean(expandedHouses[item.house]);

              return (
                <article
                  key={item.house}
                  style={{
                    backgroundImage: `linear-gradient(155deg, ${meta.bgTint} 0%, rgba(18,21,30,0.96) 52%)`,
                  }}
                  className={`rounded-2xl bg-[#12151e] border ${
                    isLeader
                      ? `${meta.borderClass} ${meta.glowClass}`
                      : "border-white/8"
                  } p-5 transition-all`}
                >
                  {/* Fila superior: Posición + Casa + Media Principal */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-11 w-11 shrink-0 rounded-xl bg-black/35 border border-white/10 flex items-center justify-center text-2xl">
                        {meta.emoji}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-white/8 text-zinc-300">
                            #{idx + 1}
                          </span>
                          <h2 className="font-display text-lg font-bold text-zinc-100 truncate">
                            {item.house}
                          </h2>
                          {isLeader && (
                            <span className="text-xs" title="Líder del mes">
                              👑
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                          {item.memberCount === 0
                            ? "Casa vacía · Lista para fichajes"
                            : `${item.memberCount} ${
                                item.memberCount === 1 ? "miembro" : "miembros"
                              } · Total bruto: ${
                                item.totalPoints > 0
                                  ? `+${item.totalPoints}`
                                  : item.totalPoints
                              } pts`}
                        </p>
                      </div>
                    </div>

                    {/* Dato Principal: Media de puntos */}
                    <div className="text-right shrink-0">
                      <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-50 leading-none">
                        {item.averagePoints > 0
                          ? `+${item.averagePoints.toFixed(1)}`
                          : item.averagePoints.toFixed(1)}
                      </p>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mt-1">
                        media / miembro
                      </p>
                    </div>
                  </div>

                  {/* Barra de Progreso Oficial */}
                  <div className="mt-4 h-2.5 w-full rounded-full bg-black/45 border border-white/5 overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${meta.barGradient} transition-all duration-700`}
                      style={{ width: `${barPercent}%` }}
                    />
                  </div>

                  {/* Fila de Prefecto + Toggle Miembros */}
                  <div className="mt-4 flex items-center justify-between gap-2 flex-wrap">
                    {item.prefect ? (
                      <div
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
                      >
                        <span>🎖️</span>
                        <span>Prefecto: {item.prefect.username}</span>
                        {item.prefect.quizScore !== null && (
                          <span className="opacity-75 text-[10px]">
                            ({item.prefect.quizScore}/10)
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 border border-white/8 px-2.5 py-1 text-[11px] text-zinc-400">
                        🎖️ Sin Prefecto todavía
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => toggleHouse(item.house)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400 hover:text-zinc-100 cursor-pointer"
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>Miembros ({item.memberCount})</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  {/* Lista de Miembros con sus Puntos Individuales */}
                  {isExpanded && (
                    <div className="mt-3 pt-3 border-t border-white/8 space-y-1.5">
                      {item.members.length === 0 ? (
                        <p className="text-xs text-zinc-500 italic py-1">
                          Nadie en las mazmorras todavía... esperando al primer valiente.
                        </p>
                      ) : (
                        item.members.map((m) => (
                          <div
                            key={m.id}
                            className="flex items-center justify-between rounded-xl bg-black/25 px-3 py-2 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-semibold text-zinc-200 truncate">
                                {m.username}
                              </span>
                              {m.role === "director" && (
                                <span
                                  title="Director"
                                  className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/25 px-1.5 py-0.5 rounded-md"
                                >
                                  <Crown className="w-2.5 h-2.5" /> Dir
                                </span>
                              )}
                              {m.isPrefect && (
                                <span title="Prefecto de Casa" className="text-xs">
                                  🎖️
                                </span>
                              )}
                            </div>
                            <span
                              className={`font-bold tabular-nums ${
                                m.points > 0
                                  ? "text-emerald-400"
                                  : m.points < 0
                                  ? "text-red-400"
                                  : "text-zinc-500"
                              }`}
                            >
                              {m.points > 0 ? `+${m.points}` : m.points} pts
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </section>
        )}

        {/* Sección Inferior: Feed de Salseo vs Ranking Individual */}
        <section className="rounded-2xl bg-[#12151e] border border-white/8 overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/8 px-4 sm:px-5 py-3 gap-2">
            <div className="flex items-center gap-1.5 bg-[#0b0d12] p-1 rounded-xl border border-white/8">
              <button
                type="button"
                onClick={() => setActiveTab("feed")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === "feed"
                    ? "bg-[#1c2130] text-amber-200"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                Feed de Salseo ({data?.recentLogs.length ?? 0})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("individual")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === "individual"
                    ? "bg-[#1c2130] text-amber-200"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Medal className="w-3.5 h-3.5" />
                Ranking Individual
              </button>
            </div>

            {data && data.unassignedCount > 0 && (
              <span className="hidden sm:inline-flex items-center text-[11px] text-zinc-400">
                🪄 {data.unassignedCount} sin casa
              </span>
            )}
          </div>

          <div className="p-4 sm:p-5">
            {activeTab === "feed" ? (
              !data || data.recentLogs.length === 0 ? (
                <div className="text-center py-10 space-y-2">
                  <p className="text-sm font-semibold text-zinc-300">
                    Todavía no hay salseo registrado en {monthKey}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {isDirector
                      ? 'Usa el botón "Añadir / Restar Puntos" para estrenar el marcador del mes.'
                      : "En cuanto Daniel reparta los primeros puntos o sanciones, aparecerán aquí en vivo."}
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {data.recentLogs.map((log) => {
                    const meta = HOUSE_META[log.house];
                    const isPositive = log.points > 0;
                    const isNeutral = log.points === 0;
                    return (
                      <div
                        key={log.id}
                        className="flex items-start justify-between gap-3 rounded-xl bg-[#0d1018] border border-white/6 p-3.5"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div
                            className={`shrink-0 mt-0.5 px-2.5 py-1 rounded-lg text-xs font-extrabold tabular-nums border ${
                              isPositive
                                ? "bg-emerald-950/60 border-emerald-700/50 text-emerald-300"
                                : isNeutral
                                ? "bg-sky-950/60 border-sky-700/50 text-sky-300"
                                : "bg-red-950/60 border-red-800/50 text-red-300"
                            }`}
                          >
                            {isPositive ? `+${log.points}` : log.points}
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-sm font-bold text-zinc-100">
                                {log.userName}
                              </span>
                              <span
                                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md border ${meta.badgeClass}`}
                              >
                                {meta.emoji} {log.house}
                              </span>
                              {log.isHouseAdjustment && (
                                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-purple-950/70 border border-purple-700/50 text-purple-200">
                                  ⚖️ Solo media de casa
                                </span>
                              )}
                              <span className="text-xs font-semibold text-amber-200/90">
                                · {log.ruleTitle}
                              </span>
                            </div>
                            {log.note && (
                              <p className="text-xs text-zinc-300/90 italic">
                                &ldquo;{log.note}&rdquo;
                              </p>
                            )}
                            <p className="text-[11px] text-zinc-500">
                              Por {log.awardedByName} ·{" "}
                              {new Date(log.createdAt).toLocaleString("es-ES", {
                                day: "2-digit",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                          </div>
                        </div>

                        {isDirector && (
                          <button
                            type="button"
                            disabled={deletingLogId === log.id}
                            onClick={() => void handleDeleteLog(log.id)}
                            title="Eliminar registro"
                            className="shrink-0 p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-950/40 transition-colors cursor-pointer disabled:opacity-40"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )
            ) : (
              <div className="space-y-2">
                {data?.individualRanking.map((m, idx) => {
                  const meta = HOUSE_META[m.house];
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-3 rounded-xl bg-[#0d1018] border border-white/6 px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-6 text-center text-xs font-extrabold ${
                            idx === 0
                              ? "text-amber-400"
                              : idx === 1
                              ? "text-zinc-300"
                              : idx === 2
                              ? "text-amber-700"
                              : "text-zinc-500"
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <span className="text-base leading-none">{meta.emoji}</span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-bold text-zinc-100 truncate">
                              {m.username}
                            </span>
                            {m.isPrefect && <span title="Prefecto">🎖️</span>}
                            {m.role === "director" && (
                              <Crown className="w-3.5 h-3.5 text-amber-400" />
                            )}
                          </div>
                          <p className="text-[11px] text-zinc-500">{m.house}</p>
                        </div>
                      </div>
                      <span
                        className={`text-sm font-extrabold tabular-nums ${
                          m.points > 0
                            ? "text-emerald-400"
                            : m.points < 0
                            ? "text-red-400"
                            : "text-zinc-400"
                        }`}
                      >
                        {m.points > 0 ? `+${m.points}` : m.points} pts
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Modal Exclusivo Director */}
      {isDirector && (
        <AddPointsModal
          open={pointsModalOpen}
          monthKey={monthKey}
          students={studentsWithHouse}
          onClose={() => setPointsModalOpen(false)}
          onSuccess={() => void loadDashboard(monthKey)}
        />
      )}
    </AppShell>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-xs text-zinc-500">
          Cargando Copa de las Casas...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
