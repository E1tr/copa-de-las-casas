"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Zap,
  X,
  Dices,
  Sparkles,
  Check,
  ShieldAlert,
  Flame,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import {
  AZKABAN_CARDS,
  AZKABAN_PRESETS,
  type AzkabanCardDefinition,
  type AzkabanCardKind,
} from "@/lib/azkaban-cards";
import { HOUSE_META, type HouseName } from "@/lib/houses";

export interface AzkabanResultItem {
  userId: string;
  username: string;
  house: HouseName | null;
  outcomeTitle: string;
  outcomeDescription: string;
  outcomeEmoji: string;
  outcomeKind: AzkabanCardKind;
  points: number;
  rolledAt: string;
}

export interface ActiveAzkabanEvent {
  id: string;
  active: boolean;
  title: string;
  description: string;
  pool: AzkabanCardDefinition[];
  results: AzkabanResultItem[];
  hasRolled: boolean;
  myResult: AzkabanResultItem | null;
  createdByName: string;
  createdAt: string;
}

interface AzkabanContextValue {
  activeEvent: ActiveAzkabanEvent | null;
  refreshEvent: () => Promise<void>;
  openActivateModal: () => void;
  openRollModal: () => void;
  closeEvent: () => Promise<void>;
  closingEvent: boolean;
}

const AzkabanContext = createContext<AzkabanContextValue | null>(null);

const SUSPENSE_MESSAGES = [
  "Rompiendo el sello de Azkaban...",
  "Los Dementores barajan tu destino...",
  "Invocando la suerte de tu casa...",
  "Revelando tu sentencia...",
];

const POLL_INTERVAL_MS = 3500;

export function AzkabanProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const isDirector = user?.role === "director";

  const [activeEvent, setActiveEvent] = useState<ActiveAzkabanEvent | null>(
    null
  );
  const [activateOpen, setActivateOpen] = useState(false);
  const [closingEvent, setClosingEvent] = useState(false);

  // Estado del modal de tirada (automático para alumnos si no han tirado, manual para director)
  const [manualRollOpen, setManualRollOpen] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [suspenseIdx, setSuspenseIdx] = useState(0);
  const [revealedResult, setRevealedResult] =
    useState<AzkabanResultItem | null>(null);
  const [revealedEventId, setRevealedEventId] = useState<string | null>(null);
  const [rollError, setRollError] = useState<string | null>(null);
  const [dismissedEventId, setDismissedEventId] = useState<string | null>(null);

  // Estado del modal de activación del Director
  const [titleInput, setTitleInput] = useState(
    "Carta de Azkaban - Reto Relámpago"
  );
  const [descInput, setDescInput] = useState("");
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>(
    AZKABAN_CARDS.map((c) => c.id)
  );
  const [activating, setActivating] = useState(false);
  const [activateError, setActivateError] = useState<string | null>(null);

  const prevResultsCountRef = useRef<number>(0);
  const prevEventIdRef = useRef<string | null>(null);

  const refreshEvent = useCallback(async () => {
    if (!user) {
      setActiveEvent(null);
      return;
    }
    try {
      const res = await fetch("/api/azkaban/active", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      const nextEvent = (data.event as ActiveAzkabanEvent) ?? null;

      // Notificar al dashboard si aparecieron nuevas tiradas o cambió el evento
      const nextCount = nextEvent?.results.length ?? 0;
      const nextId = nextEvent?.id ?? null;
      if (
        (nextId !== prevEventIdRef.current ||
          nextCount !== prevResultsCountRef.current) &&
        (prevEventIdRef.current !== null || nextCount > 0)
      ) {
        window.dispatchEvent(new CustomEvent("azkaban:updated"));
      }
      prevEventIdRef.current = nextId;
      prevResultsCountRef.current = nextCount;

      setActiveEvent(nextEvent);
    } catch {
      // Ignorar errores transitorios de polling
    }
  }, [user]);

  // Polling ligero cada 3.5s cuando el usuario está autenticado
  useEffect(() => {
    if (authLoading || !user) {
      setActiveEvent(null);
      return;
    }

    void refreshEvent();

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshEvent();
      }
    }, POLL_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void refreshEvent();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [authLoading, user, refreshEvent]);

  // Limpiar estado revelado cuando cambia o se cierra el evento
  useEffect(() => {
    if (!activeEvent) {
      setManualRollOpen(false);
      setRolling(false);
      setRollError(null);
      if (revealedEventId !== null) {
        setRevealedResult(null);
        setRevealedEventId(null);
      }
    } else if (revealedEventId && revealedEventId !== activeEvent.id) {
      setRevealedResult(null);
      setRevealedEventId(null);
      setDismissedEventId(null);
    }
  }, [activeEvent, revealedEventId]);

  // Ciclo de mensajes de suspenso durante la animación de tirada
  useEffect(() => {
    if (!rolling) return;
    setSuspenseIdx(0);
    const timer = setInterval(() => {
      setSuspenseIdx((i) => (i + 1) % SUSPENSE_MESSAGES.length);
    }, 380);
    return () => clearInterval(timer);
  }, [rolling]);

  const openActivateModal = useCallback(() => {
    setActivateError(null);
    setTitleInput("Carta de Azkaban - Reto Relámpago");
    setDescInput("");
    setSelectedCardIds(AZKABAN_CARDS.map((c) => c.id));
    setActivateOpen(true);
  }, []);

  const openRollModal = useCallback(() => {
    setRollError(null);
    setRevealedResult(null);
    setManualRollOpen(true);
  }, []);

  const closeEvent = useCallback(async () => {
    if (!isDirector) return;
    setClosingEvent(true);
    try {
      const res = await fetch("/api/azkaban/close", { method: "POST" });
      if (res.ok) {
        setActiveEvent(null);
        window.dispatchEvent(new CustomEvent("azkaban:updated"));
      }
    } finally {
      setClosingEvent(false);
    }
  }, [isDirector]);

  function toggleCardId(id: string) {
    setSelectedCardIds((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((item) => item !== id)
          : prev
        : [...prev, id]
    );
  }

  async function handleActivateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isDirector) return;
    setActivating(true);
    setActivateError(null);
    try {
      const res = await fetch("/api/azkaban/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: titleInput.trim() || "Carta de Azkaban - Reto Relámpago",
          description: descInput.trim(),
          cardIds: selectedCardIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActivateError(data.error || "No se pudo activar el evento.");
        return;
      }
      setActiveEvent(data.event as ActiveAzkabanEvent);
      setActivateOpen(false);
      window.dispatchEvent(new CustomEvent("azkaban:updated"));
    } catch {
      setActivateError("Error de red al activar el evento.");
    } finally {
      setActivating(false);
    }
  }

  async function handleRoll() {
    if (!activeEvent || rolling) return;
    setRolling(true);
    setRollError(null);

    const suspenseDelay = new Promise((resolve) => setTimeout(resolve, 1500));

    try {
      const [res] = await Promise.all([
        fetch("/api/azkaban/roll", { method: "POST" }),
        suspenseDelay,
      ]);
      const data = await res.json();
      if (!res.ok) {
        if (data.result) {
          setRevealedResult(data.result as AzkabanResultItem);
          setRevealedEventId(activeEvent.id);
        } else {
          setRollError(data.error || "No se pudo tirar la carta.");
        }
        await refreshEvent();
        return;
      }

      setRevealedResult(data.result as AzkabanResultItem);
      setRevealedEventId(activeEvent.id);
      await refreshEvent();
      window.dispatchEvent(new CustomEvent("azkaban:updated"));
    } catch {
      setRollError("Error de conexión al sortear tu carta. Inténtalo de nuevo.");
    } finally {
      setRolling(false);
    }
  }

  function handleCloseRollModal() {
    if (rolling) return;
    if (activeEvent) {
      setDismissedEventId(activeEvent.id);
    }
    setManualRollOpen(false);
    setRevealedResult(null);
    setRevealedEventId(null);
  }

  // Determinar si se muestra el modal a pantalla completa de la Carta de Azkaban
  const shouldAutoShowForStudent = Boolean(
    user &&
      !isDirector &&
      activeEvent &&
      activeEvent.active &&
      (!activeEvent.hasRolled || revealedEventId === activeEvent.id) &&
      dismissedEventId !== activeEvent.id
  );

  const showRollModal = Boolean(
    activeEvent && (shouldAutoShowForStudent || manualRollOpen)
  );

  const displayOutcome = revealedResult ?? (manualRollOpen ? activeEvent?.myResult ?? null : null);

  return (
    <AzkabanContext.Provider
      value={{
        activeEvent,
        refreshEvent,
        openActivateModal,
        openRollModal,
        closeEvent,
        closingEvent,
      }}
    >
      {children}

      {/* MODAL DE ACTIVACIÓN — SOLO DIRECTOR */}
      {activateOpen && isDirector && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-md p-0 sm:p-4">
          <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-[#11131d] border border-purple-500/35 p-5 sm:p-6 shadow-[0_0_50px_-10px_rgba(147,51,234,0.45)] max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-purple-300 mb-1">
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  Evento en vivo para todos los móviles
                </div>
                <h2 className="font-display text-lg font-bold text-zinc-100">
                  Activar Carta de Azkaban
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Saltará en la pantalla de todos los conectados. Al cerrar el evento, la media de cada casa se equilibra proporcionalmente según quienes hayan tirado.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivateOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleActivateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Título del evento
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  placeholder="Carta de Azkaban - Reto Relámpago"
                  className="w-full rounded-xl bg-[#090b10] border border-white/10 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-purple-400/60"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Mensaje del Director (opcional)
                </label>
                <input
                  type="text"
                  maxLength={280}
                  value={descInput}
                  onChange={(e) => setDescInput(e.target.value)}
                  placeholder="Ej: ¡Ronda relámpago de medianoche! Que la suerte os acompañe..."
                  className="w-full rounded-xl bg-[#090b10] border border-white/10 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-purple-400/60"
                />
              </div>

              {/* Presets rápidos */}
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                  Baraja rápida
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {AZKABAN_PRESETS.map((preset) => {
                    const isSelected =
                      preset.cardIds.length === selectedCardIds.length &&
                      preset.cardIds.every((id) => selectedCardIds.includes(id));
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setSelectedCardIds([...preset.cardIds])}
                        className={`text-left rounded-xl p-2.5 border transition-all cursor-pointer ${
                          isSelected
                            ? "bg-purple-950/60 border-purple-400/70 text-purple-100"
                            : "bg-[#090b10] border-white/8 text-zinc-300 hover:border-white/20"
                        }`}
                      >
                        <p className="text-xs font-bold">{preset.label}</p>
                        <p className="text-[10px] text-zinc-400 mt-0.5 line-clamp-2">
                          {preset.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pool de cartas seleccionables */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-zinc-300">
                    Cartas incluidas en el sorteo ({selectedCardIds.length}/
                    {AZKABAN_CARDS.length})
                  </label>
                  <span className="text-[10px] text-zinc-500">
                    Pulsa para activar/desactivar
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
                  {AZKABAN_CARDS.map((card) => {
                    const active = selectedCardIds.includes(card.id);
                    return (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => toggleCardId(card.id)}
                        className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 border text-left transition-all cursor-pointer ${
                          active
                            ? "bg-[#171a29] border-purple-500/45 text-zinc-100"
                            : "bg-[#090b10]/70 border-white/6 text-zinc-500 opacity-60"
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-sm shrink-0">{card.emoji}</span>
                          <span className="text-xs font-semibold truncate">
                            {card.title}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={`text-[11px] font-extrabold tabular-nums ${
                              card.points > 0
                                ? "text-emerald-400"
                                : card.points < 0
                                ? "text-red-400"
                                : "text-sky-300"
                            }`}
                          >
                            {card.points > 0
                              ? `+${card.points}`
                              : card.points === 0
                              ? "0"
                              : card.points}
                          </span>
                          {active && (
                            <Check className="w-3.5 h-3.5 text-purple-400" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {activateError && (
                <p className="text-xs rounded-xl bg-red-950/70 border border-red-800/70 text-red-300 px-3.5 py-2.5">
                  {activateError}
                </p>
              )}

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setActivateOpen(false)}
                  className="flex-1 rounded-xl border border-white/10 py-2.5 text-xs font-semibold text-zinc-300 hover:bg-white/5 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={activating}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 via-fuchsia-600 to-amber-500 hover:brightness-110 text-white font-extrabold py-2.5 text-xs shadow-[0_0_24px_-4px_rgba(168,85,247,0.7)] transition-all disabled:opacity-50 cursor-pointer"
                >
                  <Zap className="w-4 h-4 fill-white" />
                  {activating ? "Lanzando..." : "Activar ahora"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL PANTALLA COMPLETA — LA CARTA DE AZKABAN */}
      {showRollModal && activeEvent && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#05060a]/96 backdrop-blur-xl p-4 overflow-y-auto">
          {/* Fondo atmosférico Azkaban */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 overflow-hidden"
          >
            <div className="absolute -top-24 left-1/2 -translate-x-1/2 h-80 w-80 rounded-full bg-purple-700/20 blur-3xl animate-pulse" />
            <div className="absolute -bottom-24 left-1/2 -translate-x-1/2 h-80 w-80 rounded-full bg-red-800/20 blur-3xl animate-pulse" />
          </div>

          <div className="relative w-full max-w-md rounded-3xl bg-gradient-to-b from-[#131522] via-[#0d0f18] to-[#090a10] border border-purple-500/35 p-6 sm:p-7 shadow-[0_0_80px_-15px_rgba(147,51,234,0.55)] text-center space-y-5 my-auto">
            {/* Botón cerrar (solo si ya tiró o es el Director antes de tirar) */}
            {(displayOutcome || isDirector) && !rolling && (
              <button
                type="button"
                onClick={handleCloseRollModal}
                title="Cerrar"
                className="absolute top-4 right-4 p-1.5 rounded-xl bg-white/5 text-zinc-400 hover:text-zinc-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {/* Cabecera dramática */}
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-purple-950/80 border border-purple-500/40 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-purple-200">
                <Zap className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                Evento Especial en Vivo
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-zinc-50">
                {activeEvent.title}
              </h2>
              {activeEvent.description && (
                <p className="text-xs sm:text-sm text-zinc-300/90 max-w-sm mx-auto">
                  {activeEvent.description}
                </p>
              )}
              <p className="text-[11px] text-zinc-500">
                Invocado por {activeEvent.createdByName}
                {user?.house ? ` · ${HOUSE_META[user.house].emoji} ${user.house}` : ""}
              </p>
            </div>

            {/* Cuerpo de la Carta */}
            {!displayOutcome ? (
              <div className="space-y-5 py-2">
                {/* Carta misteriosa */}
                <div
                  className={`mx-auto w-48 h-64 rounded-2xl border-2 flex flex-col items-center justify-center p-4 relative overflow-hidden transition-all duration-300 ${
                    rolling
                      ? "border-amber-400/80 bg-gradient-to-b from-purple-950/90 via-[#151326] to-red-950/80 scale-105 shadow-[0_0_50px_-5px_rgba(245,158,11,0.65)] animate-pulse"
                      : "border-purple-500/45 bg-gradient-to-b from-[#1a1830] via-[#111220] to-[#0a0b12] shadow-[0_0_35px_-10px_rgba(147,51,234,0.5)]"
                  }`}
                >
                  <div className="absolute inset-2 rounded-xl border border-amber-400/20 pointer-events-none" />
                  <div
                    className={`text-5xl mb-3 transition-transform duration-500 ${
                      rolling ? "scale-125 rotate-12" : ""
                    }`}
                  >
                    {rolling ? "⚡" : "🃏"}
                  </div>
                  <p className="font-display text-sm font-bold tracking-widest uppercase text-amber-200/90">
                    Azkaban
                  </p>
                  <p className="text-[11px] text-zinc-400 mt-1.5 leading-snug">
                    {rolling
                      ? SUSPENSE_MESSAGES[suspenseIdx]
                      : "1 tirada única. Gloria eterna o castigo inmediato."}
                  </p>
                </div>

                {rollError && (
                  <p className="text-xs rounded-xl bg-red-950/70 border border-red-800/70 text-red-300 px-3.5 py-2.5">
                    {rollError}
                  </p>
                )}

                <button
                  type="button"
                  disabled={rolling}
                  onClick={() => void handleRoll()}
                  className="w-full rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-red-600 hover:brightness-110 active:scale-[0.98] text-zinc-950 font-extrabold py-4 px-6 text-base tracking-wide shadow-[0_0_35px_-4px_rgba(245,158,11,0.75)] transition-all flex items-center justify-center gap-2.5 disabled:opacity-70 cursor-pointer"
                >
                  <Dices
                    className={`w-5 h-5 ${rolling ? "animate-spin" : ""}`}
                  />
                  <span>
                    {rolling ? "SORTEANDO DESTINO..." : "🎲 TIRAR CARTA"}
                  </span>
                </button>
              </div>
            ) : (
              /* REVELACIÓN DEL RESULTADO */
              <div className="space-y-5 py-1">
                <div
                  className={`rounded-2xl border-2 p-6 space-y-3 ${
                    displayOutcome.points > 0
                      ? "bg-gradient-to-b from-emerald-950/60 to-[#0c1110] border-emerald-500/60 shadow-[0_0_45px_-8px_rgba(16,185,129,0.5)]"
                      : displayOutcome.points < 0
                      ? "bg-gradient-to-b from-red-950/70 to-[#140b0d] border-red-500/65 shadow-[0_0_45px_-8px_rgba(239,68,68,0.5)]"
                      : "bg-gradient-to-b from-sky-950/60 to-[#0b1018] border-sky-400/60 shadow-[0_0_45px_-8px_rgba(56,189,248,0.45)]"
                  }`}
                >
                  <div className="text-5xl">{displayOutcome.outcomeEmoji}</div>

                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">
                      {displayOutcome.points > 0
                        ? "¡FORTUNA MÁGICA!"
                        : displayOutcome.points < 0
                        ? "¡SENTENCIA DE AZKABAN!"
                        : "¡CARTA ESPECIAL!"}
                    </p>
                    <h3 className="font-display text-xl sm:text-2xl font-extrabold text-zinc-50 mt-1">
                      {displayOutcome.outcomeTitle}
                    </h3>
                  </div>

                  <div className="inline-flex items-center justify-center">
                    <span
                      className={`text-3xl font-black tabular-nums px-4 py-1.5 rounded-xl border ${
                        displayOutcome.points > 0
                          ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-300"
                          : displayOutcome.points < 0
                          ? "bg-red-500/20 border-red-400/50 text-red-300"
                          : "bg-sky-500/20 border-sky-400/50 text-sky-200"
                      }`}
                    >
                      {displayOutcome.points > 0
                        ? `+${displayOutcome.points} pts`
                        : displayOutcome.points < 0
                        ? `${displayOutcome.points} pts`
                        : "0 pts · Especial"}
                    </span>
                  </div>

                  {displayOutcome.outcomeDescription && (
                    <p className="text-xs sm:text-sm text-zinc-200/90 leading-relaxed">
                      {displayOutcome.outcomeDescription}
                    </p>
                  )}
                </div>

                <p className="text-[11px] text-zinc-400 flex items-center justify-center gap-1.5">
                  {user?.house ? (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      Registrado automáticamente en el marcador del mes.
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                      No tienes casa asignada todavía, así que no afectó a ninguna casa.
                    </>
                  )}
                </p>

                <button
                  type="button"
                  onClick={handleCloseRollModal}
                  className="w-full rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 font-extrabold py-3 text-sm transition-colors cursor-pointer"
                >
                  Aceptar mi destino
                </button>
              </div>
            )}

            {/* Mini preview de cartas posibles si aún no ha tirado */}
            {!displayOutcome && activeEvent.pool.length > 0 && (
              <div className="pt-2 border-t border-white/8">
                <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold mb-2 flex items-center justify-center gap-1">
                  <Flame className="w-3 h-3 text-purple-400" />
                  Posibles cartas en esta ronda
                </p>
                <div className="flex flex-wrap justify-center gap-1.5">
                  {activeEvent.pool.map((c) => (
                    <span
                      key={c.id}
                      className="inline-flex items-center gap-1 rounded-lg bg-white/5 border border-white/8 px-2 py-0.5 text-[10px] text-zinc-300"
                    >
                      <span>{c.emoji}</span>
                      <span>
                        {c.points > 0
                          ? `+${c.points}`
                          : c.points < 0
                          ? c.points
                          : c.title.split(" ")[0]}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </AzkabanContext.Provider>
  );
}

export function useAzkaban() {
  const ctx = useContext(AzkabanContext);
  if (!ctx) {
    throw new Error("useAzkaban debe usarse dentro de AzkabanProvider.");
  }
  return ctx;
}
