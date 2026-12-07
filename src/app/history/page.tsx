"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarClock, Trophy, ArrowUpRight } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  HOUSE_META,
  formatMonthLabel,
  type HouseName,
} from "@/lib/houses";

interface AnnualTally {
  house: HouseName;
  cups: number;
}

interface MonthStanding {
  house: HouseName;
  totalPoints: number;
  memberCount: number;
  averagePoints: number;
}

interface MonthSummary {
  monthKey: string;
  isCurrentMonth: boolean;
  logsCount: number;
  winners: HouseName[];
  standings: MonthStanding[];
}

interface HistoryResponse {
  selectedYear: string;
  availableYears: string[];
  annualRanking: AnnualTally[];
  months: MonthSummary[];
}

export default function HistoryPage() {
  const [selectedYear, setSelectedYear] = useState<string>(
    String(new Date().getFullYear())
  );
  const [data, setData] = useState<HistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadHistory = useCallback(async (year: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/history?year=${encodeURIComponent(year)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        setData((await res.json()) as HistoryResponse);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory(selectedYear);
  }, [selectedYear, loadHistory]);

  return (
    <AppShell>
      <div className="space-y-6">
        <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-400/90 mb-1">
              <CalendarClock className="w-3.5 h-3.5" />
              Palmarés anual y archivo mensual
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-100">
              Copa Anual e Histórico
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1">
              Resumen de Copas Mensuales ganadas por cada casa a lo largo del año.
            </p>
          </div>

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="rounded-xl bg-[#12151e] border border-white/10 px-3.5 py-2 text-xs sm:text-sm font-semibold text-zinc-100 focus:outline-none focus:border-amber-500/50 self-start sm:self-auto cursor-pointer"
          >
            {(data?.availableYears ?? [selectedYear]).map((y) => (
              <option key={y} value={y}>
                Temporada {y}
              </option>
            ))}
            <option value="all">Histórico completo</option>
          </select>
        </section>

        {/* Medallero de Copas Mensuales (Copa Anual) */}
        <section className="rounded-2xl bg-[#12151e] border border-amber-500/20 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base sm:text-lg font-bold text-amber-200 flex items-center gap-2">
              <Trophy className="w-4.5 h-4.5 text-amber-400" />
              Medallero de Copas Mensuales (
              {selectedYear === "all" ? "Total" : selectedYear})
            </h2>
            <span className="text-[11px] text-zinc-400">
              Meses cerrados con ganador único
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {(data?.annualRanking ?? []).map((entry, idx) => {
              const meta = HOUSE_META[entry.house];
              const isFirst = idx === 0 && entry.cups > 0;
              return (
                <div
                  key={entry.house}
                  className={`rounded-xl bg-[#0b0d12] border p-4 text-center space-y-1.5 ${
                    isFirst ? meta.borderClass : "border-white/8"
                  }`}
                >
                  <div className="text-2xl leading-none">{meta.emoji}</div>
                  <p className="font-display text-sm font-bold text-zinc-100">
                    {entry.house}
                  </p>
                  <p className="text-2xl font-extrabold text-amber-300 tabular-nums">
                    {entry.cups}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
                    {entry.cups === 1 ? "Copa mensual" : "Copas mensuales"}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Detalle mes a mes */}
        {loading && !data ? (
          <div className="h-56 rounded-2xl bg-[#12151e] border border-white/8 animate-pulse" />
        ) : (
          <section className="space-y-3.5">
            {data?.months.map((m) => (
              <article
                key={m.monthKey}
                className="rounded-2xl bg-[#12151e] border border-white/8 p-5 space-y-4"
              >
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h3 className="font-display text-lg font-bold text-zinc-100 capitalize">
                      {formatMonthLabel(m.monthKey)}
                    </h3>
                    {m.isCurrentMonth ? (
                      <span className="rounded-lg bg-amber-500/15 border border-amber-500/35 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                        En curso
                      </span>
                    ) : m.winners.length === 1 ? (
                      <span
                        className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-bold ${
                          HOUSE_META[m.winners[0]].badgeClass
                        }`}
                      >
                        🏆 Ganador: {HOUSE_META[m.winners[0]].emoji}{" "}
                        {m.winners[0]}
                      </span>
                    ) : m.winners.length > 1 ? (
                      <span className="rounded-lg bg-white/8 border border-white/15 px-2.5 py-0.5 text-[11px] font-bold text-zinc-200">
                        Empate: {m.winners.join(" / ")}
                      </span>
                    ) : (
                      <span className="text-xs text-zinc-500">
                        Sin actividad registrada
                      </span>
                    )}
                  </div>

                  <Link
                    href={`/?month=${m.monthKey}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 hover:text-amber-200"
                  >
                    Ver detalle
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {m.standings.map((s, idx) => {
                    const meta = HOUSE_META[s.house];
                    return (
                      <div
                        key={s.house}
                        className="rounded-xl bg-[#0b0d12] border border-white/6 p-3"
                      >
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-semibold text-zinc-200">
                            {meta.emoji} {s.house}
                          </span>
                          <span className="text-[10px] text-zinc-500">
                            #{idx + 1}
                          </span>
                        </div>
                        <p className="text-base font-extrabold text-zinc-100 tabular-nums">
                          {s.averagePoints > 0
                            ? `+${s.averagePoints.toFixed(1)}`
                            : s.averagePoints.toFixed(1)}
                          <span className="text-[10px] font-normal text-zinc-500 ml-1">
                            media
                          </span>
                        </p>
                        <p className="text-[10px] text-zinc-500">
                          Total: {s.totalPoints > 0 ? `+${s.totalPoints}` : s.totalPoints} ·{" "}
                          {s.memberCount} miemb.
                        </p>
                      </div>
                    );
                  })}
                </div>
              </article>
            ))}
          </section>
        )}
      </div>
    </AppShell>
  );
}
