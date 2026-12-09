"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ScrollText,
  Plus,
  Pencil,
  Trash2,
  X,
  TrendingUp,
  TrendingDown,
  Flame,
  AlertTriangle,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";

interface RuleItem {
  id: string;
  title: string;
  description: string;
  points: number;
  type: "reward" | "penalty";
  aggravatedPoints: number | null;
  aggravatedDescription: string;
}

export default function RulesPage() {
  const { user } = useAuth();
  const isDirector = user?.role === "director";

  const [rules, setRules] = useState<RuleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Estado modal crear/editar (solo Director)
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<RuleItem | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<"reward" | "penalty">("reward");
  const [points, setPoints] = useState("15");
  const [hasAggravating, setHasAggravating] = useState(false);
  const [aggravatedPoints, setAggravatedPoints] = useState("");
  const [aggravatedDescription, setAggravatedDescription] = useState("");
  const [saving, setSaving] = useState(false);

  // Estado diálogo de confirmación para eliminar (solo Director)
  const [ruleToDelete, setRuleToDelete] = useState<RuleItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadRules = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/rules", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo cargar el catálogo.");
        return;
      }
      setRules(data.rules ?? []);
    } catch {
      setError("Error de conexión al cargar las reglas.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRules();
  }, [loadRules]);

  function openCreateModal() {
    setEditingRule(null);
    setTitle("");
    setDescription("");
    setType("reward");
    setPoints("15");
    setHasAggravating(false);
    setAggravatedPoints("");
    setAggravatedDescription("");
    setError(null);
    setModalOpen(true);
  }

  function openEditModal(rule: RuleItem) {
    setEditingRule(rule);
    setTitle(rule.title);
    setDescription(rule.description);
    setType(rule.type);
    setPoints(String(Math.abs(rule.points)));
    const ruleHasAgg =
      rule.aggravatedPoints !== null && rule.aggravatedPoints !== undefined;
    setHasAggravating(ruleHasAgg);
    setAggravatedPoints(
      ruleHasAgg ? String(Math.abs(rule.aggravatedPoints as number)) : ""
    );
    setAggravatedDescription(rule.aggravatedDescription ?? "");
    setError(null);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const url = editingRule ? `/api/rules/${editingRule.id}` : "/api/rules";
      const method = editingRule ? "PATCH" : "POST";
      const payload: Record<string, unknown> = {
        title: title.trim(),
        description: description.trim(),
        type,
        points: Math.abs(Number(points) || 0),
        aggravatedPoints:
          hasAggravating && aggravatedPoints.trim() !== ""
            ? Math.abs(Number(aggravatedPoints) || 0)
            : null,
        aggravatedDescription: hasAggravating
          ? aggravatedDescription.trim()
          : "",
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Error al guardar la regla.");
        return;
      }
      setModalOpen(false);
      await loadRules();
    } catch {
      setError("Error de conexión al guardar.");
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!ruleToDelete) return;
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(`/api/rules/${ruleToDelete.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo eliminar la regla.");
        return;
      }
      setRules((prev) => prev.filter((r) => r.id !== ruleToDelete.id));
      setRuleToDelete(null);
    } catch {
      setError("Error de conexión al eliminar la regla.");
    } finally {
      setDeleting(false);
    }
  }

  const rewards = rules.filter((r) => r.type === "reward");
  const penalties = rules.filter((r) => r.type === "penalty");

  return (
    <AppShell>
      <div className="space-y-6">
        <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-400/90 mb-1">
              <ScrollText className="w-3.5 h-3.5" />
              Reglamento oficial de salseo
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-100">
              Catálogo de Retos y Sanciones
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1">
              Baremo oficial de hazañas gloriosas y cagadas memorables del grupo.
            </p>
          </div>

          {isDirector && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold px-4 py-2.5 text-xs sm:text-sm self-start sm:self-auto cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              Nuevo Reto / Sanción
            </button>
          )}
        </section>

        {error && !modalOpen && (
          <div className="rounded-xl bg-red-950/60 border border-red-800/60 px-4 py-3 text-xs text-red-200">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="h-64 rounded-2xl bg-[#12151e] border border-white/8 animate-pulse" />
            <div className="h-64 rounded-2xl bg-[#12151e] border border-white/8 animate-pulse" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Columna Positivos */}
            <section className="rounded-2xl bg-[#12151e] border border-emerald-900/50 p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-emerald-300 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  Méritos y Hazañas (+)
                </h2>
                <span className="text-xs text-zinc-500">{rewards.length}</span>
              </div>

              <div className="space-y-2.5">
                {rewards.map((rule) => (
                  <div
                    key={rule.id}
                    className="rounded-xl bg-[#0b0d12] border border-white/6 p-3.5 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <p className="text-sm font-bold text-zinc-100">
                        {rule.title}
                      </p>
                      {rule.description && (
                        <p className="text-xs text-zinc-400 leading-relaxed">
                          {rule.description}
                        </p>
                      )}
                      {rule.aggravatedPoints != null && (
                        <div className="inline-flex items-center gap-1.5 rounded-lg bg-orange-950/50 border border-orange-700/45 px-2.5 py-1 text-[11px] text-orange-200">
                          <Flame className="w-3 h-3 text-orange-400 shrink-0" />
                          <span>
                            Agravante:{" "}
                            {rule.aggravatedDescription || "Versión extra"} (
                            <strong className="tabular-nums">
                              +{Math.abs(rule.aggravatedPoints)} pts
                            </strong>
                            )
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="rounded-lg bg-emerald-500/15 border border-emerald-500/35 px-2.5 py-1 text-xs font-extrabold text-emerald-300 tabular-nums">
                        +{Math.abs(rule.points)}
                      </span>
                      {isDirector && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditModal(rule)}
                            title="Editar"
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-amber-300 hover:bg-white/5 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setRuleToDelete(rule)}
                            title="Eliminar"
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Columna Negativos */}
            <section className="rounded-2xl bg-[#12151e] border border-red-900/50 p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-red-300 flex items-center gap-2">
                  <TrendingDown className="w-4 h-4" />
                  Sanciones y Líos (-)
                </h2>
                <span className="text-xs text-zinc-500">{penalties.length}</span>
              </div>

              <div className="space-y-2.5">
                {penalties.map((rule) => (
                  <div
                    key={rule.id}
                    className="rounded-xl bg-[#0b0d12] border border-white/6 p-3.5 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <p className="text-sm font-bold text-zinc-100">
                        {rule.title}
                      </p>
                      {rule.description && (
                        <p className="text-xs text-zinc-400 leading-relaxed">
                          {rule.description}
                        </p>
                      )}
                      {rule.aggravatedPoints != null && (
                        <div className="inline-flex items-center gap-1.5 rounded-lg bg-orange-950/50 border border-orange-700/45 px-2.5 py-1 text-[11px] text-orange-200">
                          <Flame className="w-3 h-3 text-orange-400 shrink-0" />
                          <span>
                            Agravante:{" "}
                            {rule.aggravatedDescription || "Penalización extra"} (
                            <strong className="tabular-nums">
                              -{Math.abs(rule.aggravatedPoints)} pts
                            </strong>
                            )
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="rounded-lg bg-red-500/15 border border-red-500/35 px-2.5 py-1 text-xs font-extrabold text-red-300 tabular-nums">
                        -{Math.abs(rule.points)}
                      </span>
                      {isDirector && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditModal(rule)}
                            title="Editar"
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-amber-300 hover:bg-white/5 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setRuleToDelete(rule)}
                            title="Eliminar"
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>

      {/* Modal Crear / Editar Regla (Exclusivo Director) */}
      {modalOpen && isDirector && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#131722] border border-white/10 p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-zinc-100">
                {editingRule ? "Editar regla" : "Nuevo reto o sanción"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-zinc-400 hover:text-zinc-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#0b0d12] border border-white/8">
                <button
                  type="button"
                  onClick={() => setType("reward")}
                  className={`py-2 rounded-lg text-xs font-bold cursor-pointer ${
                    type === "reward"
                      ? "bg-emerald-950/80 text-emerald-300 border border-emerald-700/60"
                      : "text-zinc-400"
                  }`}
                >
                  Mérito (+)
                </button>
                <button
                  type="button"
                  onClick={() => setType("penalty")}
                  className={`py-2 rounded-lg text-xs font-bold cursor-pointer ${
                    type === "penalty"
                      ? "bg-red-950/80 text-red-300 border border-red-700/60"
                      : "text-zinc-400"
                  }`}
                >
                  Sanción (-)
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Título
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej: Chef de bajón"
                  className="w-full rounded-xl bg-[#0b0d12] border border-white/10 px-3 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-amber-500/50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Puntos (valor absoluto)
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={500}
                  value={points}
                  onChange={(e) => setPoints(e.target.value)}
                  className="w-full rounded-xl bg-[#0b0d12] border border-white/10 px-3 py-2.5 text-sm font-bold text-zinc-100 focus:outline-none focus:border-amber-500/50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Descripción
                </label>
                <textarea
                  rows={2}
                  maxLength={240}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="¿En qué consiste este mérito o sanción?"
                  className="w-full rounded-xl bg-[#0b0d12] border border-white/10 px-3 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-amber-500/50 resize-none"
                />
              </div>

              {/* Sección opcional de Agravante */}
              <div className="rounded-xl bg-[#0b0d12] border border-white/8 p-3.5 space-y-3">
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={hasAggravating}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setHasAggravating(next);
                      if (next && !aggravatedPoints) {
                        const base = Math.abs(Number(points) || 15);
                        setAggravatedPoints(String(Math.min(500, base + 10)));
                      }
                    }}
                    className="h-4 w-4 rounded accent-orange-500 cursor-pointer"
                  />
                  <span className="text-xs font-semibold text-orange-200 flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-orange-400" />
                    Añadir versión con agravante (opcional)
                  </span>
                </label>

                {hasAggravating && (
                  <div className="space-y-2.5 pt-1 border-t border-white/8">
                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                        Puntos totales con agravante (valor absoluto)
                      </label>
                      <input
                        type="number"
                        required={hasAggravating}
                        min={1}
                        max={500}
                        value={aggravatedPoints}
                        onChange={(e) => setAggravatedPoints(e.target.value)}
                        placeholder="Ej: 35"
                        className="w-full rounded-xl bg-[#12151e] border border-orange-500/30 px-3 py-2 text-sm font-bold text-zinc-100 focus:outline-none focus:border-orange-400"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                        Motivo del agravante
                      </label>
                      <input
                        type="text"
                        maxLength={200}
                        value={aggravatedDescription}
                        onChange={(e) =>
                          setAggravatedDescription(e.target.value)
                        }
                        placeholder="Ej: Jura que es suyo y se demuestra que no"
                        className="w-full rounded-xl bg-[#12151e] border border-orange-500/30 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-orange-400"
                      />
                    </div>
                  </div>
                )}
              </div>

              {error && (
                <p className="text-xs text-red-300 bg-red-950/60 border border-red-800/60 px-3 py-2 rounded-lg">
                  {error}
                </p>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 rounded-xl border border-white/10 py-2.5 text-xs font-semibold text-zinc-300 hover:bg-white/5 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold py-2.5 text-xs disabled:opacity-50 cursor-pointer"
                >
                  {saving ? "Guardando..." : "Guardar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Diálogo de Confirmación para Eliminar Regla (Exclusivo Director) */}
      {ruleToDelete && isDirector && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#131722] border border-red-800/50 p-5 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 shrink-0 rounded-xl bg-red-950/80 border border-red-700/60 flex items-center justify-center text-red-400">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-zinc-100">
                  ¿Eliminar del catálogo?
                </h2>
                <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                  Vas a borrar{" "}
                  <strong className="text-zinc-100">{ruleToDelete.title}</strong>{" "}
                  (
                  {ruleToDelete.points > 0
                    ? `+${ruleToDelete.points}`
                    : ruleToDelete.points}{" "}
                  pts) de la base de datos. Los puntos ya registrados en el
                  historial no se verán afectados.
                </p>
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setRuleToDelete(null)}
                className="flex-1 rounded-xl border border-white/10 py-2.5 text-xs font-semibold text-zinc-300 hover:bg-white/5 cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold py-2.5 text-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {deleting ? "Eliminando..." : "Eliminar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
