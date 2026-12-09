"use client";

import React, { useEffect, useState } from "react";
import { X, PlusCircle, MinusCircle, Sparkles, Flame } from "lucide-react";
import { HOUSE_META, type HouseName } from "@/lib/houses";

interface StudentOption {
  id: string;
  username: string;
  house: HouseName;
}

interface RuleOption {
  id: string;
  title: string;
  description: string;
  points: number;
  type: "reward" | "penalty";
  aggravatedPoints: number | null;
  aggravatedDescription: string;
}

interface AddPointsModalProps {
  open: boolean;
  monthKey: string;
  students: StudentOption[];
  onClose: () => void;
  onSuccess: () => void;
}

export function AddPointsModal({
  open,
  monthKey,
  students,
  onClose,
  onSuccess,
}: AddPointsModalProps) {
  const [rules, setRules] = useState<RuleOption[]>([]);
  const [loadingRules, setLoadingRules] = useState(false);

  const [userId, setUserId] = useState("");
  const [mode, setMode] = useState<"catalog" | "custom">("catalog");
  const [selectedRuleId, setSelectedRuleId] = useState("");
  const [applyAggravating, setApplyAggravating] = useState(false);
  const [customTitle, setCustomTitle] = useState("");
  const [customPoints, setCustomPoints] = useState<string>("15");
  const [note, setNote] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setApplyAggravating(false);
    if (students.length > 0 && !userId) {
      setUserId(students[0].id);
    }

    let cancelled = false;
    setLoadingRules(true);
    fetch("/api/rules", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        const list: RuleOption[] = data.rules ?? [];
        setRules(list);
        if (list.length > 0 && !list.some((r) => r.id === selectedRuleId)) {
          setSelectedRuleId(list[0].id);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingRules(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, students, userId, selectedRuleId]);

  if (!open) return null;

  const selectedRule = rules.find((r) => r.id === selectedRuleId) ?? null;
  const hasAggravatingOption = Boolean(
    selectedRule &&
      selectedRule.aggravatedPoints !== null &&
      selectedRule.aggravatedPoints !== undefined
  );
  const effectiveCatalogPoints = selectedRule
    ? applyAggravating && hasAggravatingOption
      ? (selectedRule.aggravatedPoints as number)
      : selectedRule.points
    : 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!userId) {
      setError("Selecciona a un miembro con casa asignada.");
      return;
    }

    const payload: Record<string, unknown> = {
      userId,
      monthKey,
      note: note.trim(),
    };

    if (mode === "catalog") {
      if (!selectedRule) {
        setError("Selecciona un reto o sanción del catálogo.");
        return;
      }
      const useAggravated = applyAggravating && hasAggravatingOption;
      payload.ruleId = selectedRule.id;
      payload.applyAggravating = useAggravated;
      payload.ruleTitle = useAggravated
        ? selectedRule.aggravatedDescription
          ? `${selectedRule.title} · 🔥 Agravante: ${selectedRule.aggravatedDescription}`
          : `${selectedRule.title} · 🔥 Con agravante`
        : selectedRule.title;
      payload.points = effectiveCatalogPoints;
    } else {
      const parsed = Number(customPoints);
      if (!customTitle.trim() || !Number.isFinite(parsed) || parsed === 0) {
        setError("Indica un motivo y una cantidad de puntos distinta de 0.");
        return;
      }
      payload.ruleTitle = customTitle.trim();
      payload.points = Math.trunc(parsed);
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudieron registrar los puntos.");
        return;
      }
      setNote("");
      setCustomTitle("");
      setApplyAggravating(false);
      onSuccess();
      onClose();
    } catch {
      setError("Error de red al guardar los puntos.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-[#131722] border border-amber-500/25 p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-display text-lg font-bold text-amber-200 flex items-center gap-2">
              <Sparkles className="w-4.5 h-4.5 text-amber-400" />
              Otorgar o Restar Puntos
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Mes activo: <span className="text-zinc-200 font-semibold">{monthKey}</span> · Control exclusivo del Director
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/5 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Selector de Estudiante */}
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              Estudiante
            </label>
            <select
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              className="w-full rounded-xl bg-[#0b0d12] border border-white/10 px-3.5 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-amber-500/50"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {HOUSE_META[s.house].emoji} {s.username} ({s.house})
                </option>
              ))}
            </select>
          </div>

          {/* Toggle Catálogo vs Personalizado */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#0b0d12] border border-white/8">
            <button
              type="button"
              onClick={() => setMode("catalog")}
              className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                mode === "catalog"
                  ? "bg-[#1d2231] text-amber-200 shadow"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Del catálogo ({rules.length})
            </button>
            <button
              type="button"
              onClick={() => setMode("custom")}
              className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                mode === "custom"
                  ? "bg-[#1d2231] text-amber-200 shadow"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Motivo personalizado
            </button>
          </div>

          {mode === "catalog" ? (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                  Reto o Sanción
                </label>
                {loadingRules ? (
                  <p className="text-xs text-zinc-500 py-3">Cargando catálogo...</p>
                ) : (
                  <div className="grid grid-cols-1 gap-1.5 max-h-52 overflow-y-auto pr-1">
                    {rules.map((r) => {
                      const active = r.id === selectedRuleId;
                      const isPositive = r.points > 0;
                      const ruleHasAggravating =
                        r.aggravatedPoints !== null &&
                        r.aggravatedPoints !== undefined;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => {
                            setSelectedRuleId(r.id);
                            setApplyAggravating(false);
                          }}
                          className={`flex items-center justify-between gap-3 text-left rounded-xl px-3.5 py-2.5 border transition-all cursor-pointer ${
                            active
                              ? isPositive
                                ? "bg-emerald-950/50 border-emerald-500/60"
                                : "bg-red-950/50 border-red-500/60"
                              : "bg-[#0b0d12] border-white/8 hover:border-white/15"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs font-semibold text-zinc-100 truncate">
                                {r.title}
                              </p>
                              {ruleHasAggravating && (
                                <span
                                  title="Tiene agravante opcional"
                                  className="inline-flex items-center text-[10px] font-bold text-orange-300 bg-orange-950/70 border border-orange-700/50 px-1.5 py-0.2 rounded-md shrink-0"
                                >
                                  🔥 Agravante
                                </span>
                              )}
                            </div>
                            {r.description && (
                              <p className="text-[11px] text-zinc-400 line-clamp-1">
                                {r.description}
                              </p>
                            )}
                          </div>
                          <span
                            className={`shrink-0 text-xs font-extrabold px-2 py-0.5 rounded-lg tabular-nums ${
                              isPositive
                                ? "bg-emerald-500/15 text-emerald-300"
                                : "bg-red-500/15 text-red-300"
                            }`}
                          >
                            {isPositive ? `+${r.points}` : r.points}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Checkbox dinámico de Agravante cuando la regla seleccionada lo soporta */}
              {hasAggravatingOption && selectedRule && (
                <label
                  className={`flex items-start gap-3 rounded-xl border p-3.5 transition-all cursor-pointer select-none ${
                    applyAggravating
                      ? "bg-orange-950/45 border-orange-500/70 shadow-[0_0_20px_-8px_rgba(249,115,22,0.55)]"
                      : "bg-[#0b0d12] border-orange-900/40 hover:border-orange-700/60"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={applyAggravating}
                    onChange={(e) => setApplyAggravating(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded accent-orange-500 cursor-pointer shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-bold text-orange-200 flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                        Aplicar agravante
                      </span>
                      <span className="text-xs font-extrabold tabular-nums px-2 py-0.5 rounded-md bg-orange-500/20 border border-orange-500/40 text-orange-200">
                        {(selectedRule.aggravatedPoints as number) > 0
                          ? `+${selectedRule.aggravatedPoints}`
                          : selectedRule.aggravatedPoints}{" "}
                        pts
                      </span>
                    </div>
                    <p className="text-xs text-zinc-300 leading-snug">
                      🔥{" "}
                      {selectedRule.aggravatedDescription ||
                        "Versión agravada de esta regla"}{" "}
                      (
                      {(selectedRule.aggravatedPoints as number) > 0
                        ? `+${selectedRule.aggravatedPoints}`
                        : selectedRule.aggravatedPoints}{" "}
                      pts)
                    </p>
                  </div>
                </label>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Título / Motivo
                </label>
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="Ej: Rescate épico a las 4 AM"
                  maxLength={100}
                  className="w-full rounded-xl bg-[#0b0d12] border border-white/10 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Puntos (usa signo negativo para restar)
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setCustomPoints(String(Math.abs(Number(customPoints) || 10)))
                    }
                    className="px-3 rounded-xl bg-emerald-950/70 border border-emerald-700/50 text-emerald-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <PlusCircle className="w-3.5 h-3.5" /> Sumar
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCustomPoints(String(-Math.abs(Number(customPoints) || 10)))
                    }
                    className="px-3 rounded-xl bg-red-950/70 border border-red-700/50 text-red-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <MinusCircle className="w-3.5 h-3.5" /> Restar
                  </button>
                  <input
                    type="number"
                    value={customPoints}
                    onChange={(e) => setCustomPoints(e.target.value)}
                    className="flex-1 rounded-xl bg-[#0b0d12] border border-white/10 px-3 py-2 text-sm font-bold text-center text-zinc-100 focus:outline-none focus:border-amber-500/50"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Nota de salseo opcional */}
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Salseo / Contexto (opcional)
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={280}
              placeholder="Cuenta brevemente qué pasó para que conste en acta..."
              className="w-full rounded-xl bg-[#0b0d12] border border-white/10 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/50 resize-none"
            />
          </div>

          {error && (
            <p className="text-xs rounded-xl bg-red-950/70 border border-red-800/70 text-red-300 px-3.5 py-2.5">
              {error}
            </p>
          )}

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-white/10 py-2.5 text-xs font-semibold text-zinc-300 hover:bg-white/5 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting || students.length === 0}
              className="flex-1 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold py-2.5 text-xs transition-colors disabled:opacity-50 cursor-pointer"
            >
              {submitting
                ? "Registrando..."
                : mode === "catalog" && selectedRule
                ? `Confirmar (${
                    effectiveCatalogPoints > 0
                      ? `+${effectiveCatalogPoints}`
                      : effectiveCatalogPoints
                  } pts)`
                : "Confirmar puntos"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
