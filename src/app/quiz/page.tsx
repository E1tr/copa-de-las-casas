"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Sparkles,
  Timer,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Award,
  Play,
  Crown,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { HOUSE_META, type HouseName } from "@/lib/houses";

interface PublicQuestion {
  id: string;
  prompt: string;
  options: [string, string, string, string];
}

interface LeaderboardRow {
  id: string;
  username: string;
  isPrefect: boolean;
  quizScore: number | null;
  quizTimeSeconds: number | null;
}

interface DirectorHouseOverview {
  house: HouseName;
  members: LeaderboardRow[];
}

interface QuizMetaResponse {
  house: HouseName | null;
  canTakeQuiz: boolean;
  message?: string;
  personalBest: {
    score: number;
    timeSeconds: number | null;
    isPrefect: boolean;
  } | null;
  leaderboard: LeaderboardRow[];
  questions: PublicQuestion[];
  quizToken: string | null;
  totalQuestions?: number;
  directorOverview?: DirectorHouseOverview[] | null;
}

interface QuizResult {
  house: HouseName;
  score: number;
  total: number;
  durationSeconds: number;
  isNewPersonalBest: boolean;
  bestScore: number | null;
  bestTimeSeconds: number | null;
  becamePrefect: boolean;
  currentPrefect: {
    id: string;
    username: string;
    quizScore: number | null;
    quizTimeSeconds: number | null;
  } | null;
  breakdown: {
    id: string;
    prompt: string;
    chosenIndex: number;
    correctIndex: number;
    correctOption: string;
    isCorrect: boolean;
  }[];
}

export default function QuizPage() {
  const { user, refreshUser } = useAuth();

  const [meta, setMeta] = useState<QuizMetaResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Estado del intento activo
  const [inProgress, setInProgress] = useState(false);
  const [questions, setQuestions] = useState<PublicQuestion[]>([]);
  const [quizToken, setQuizToken] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [resetMsg, setResetMsg] = useState<string | null>(null);

  const loadQuizMeta = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/quiz", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Error al cargar el quiz.");
        return;
      }
      setMeta(data as QuizMetaResponse);
    } catch {
      setError("Error de conexión al cargar el quiz.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQuizMeta();
  }, [loadQuizMeta]);

  // Cronómetro visual durante el quiz
  useEffect(() => {
    if (!inProgress) return;
    const started = Date.now();
    const interval = setInterval(() => {
      setElapsedSeconds(Number(((Date.now() - started) / 1000).toFixed(1)));
    }, 100);
    return () => clearInterval(interval);
  }, [inProgress]);

  async function startQuiz() {
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/quiz?start=true", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo iniciar el quiz.");
        return;
      }
      setQuestions(data.questions ?? []);
      setQuizToken(data.quizToken ?? null);
      setAnswers({});
      setCurrentIndex(0);
      setElapsedSeconds(0);
      setInProgress(true);
    } catch {
      setError("Error de red al iniciar el quiz.");
    }
  }

  function handleSelectOption(questionId: string, optionIndex: number) {
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  }

  async function handleSubmitQuiz() {
    if (!quizToken) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quizToken, answers }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Error al enviar las respuestas.");
        return;
      }
      setResult(data as QuizResult);
      setInProgress(false);
      await Promise.all([loadQuizMeta(), refreshUser()]);
    } catch {
      setError("No se pudo enviar el quiz.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDirectorReset(params: {
    userId?: string;
    house?: HouseName;
  }) {
    setResetMsg(null);
    const qs = params.userId
      ? `userId=${encodeURIComponent(params.userId)}`
      : `house=${encodeURIComponent(params.house ?? "")}`;
    const res = await fetch(`/api/quiz?${qs}`, { method: "DELETE" });
    const data = await res.json();
    if (res.ok) {
      setResetMsg(data.message || "Quiz reseteado.");
      await Promise.all([loadQuizMeta(), refreshUser()]);
    } else {
      setError(data.error || "No se pudo resetear.");
    }
  }

  const houseMeta = meta?.house ? HOUSE_META[meta.house] : null;
  const activeQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Cabecera */}
        <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-400/90 mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              Elección automática de Prefecto
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-100">
              Quiz de Prefecto
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1">
              10 preguntas exclusivas de tu casa. Gana la insignia 🎖️ quien logre más
              aciertos; en empate decide el menor tiempo.
            </p>
          </div>

          {houseMeta && (
            <div
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold self-start sm:self-auto ${houseMeta.badgeClass}`}
            >
              <span className="text-base">{houseMeta.emoji}</span>
              <span>Casa {houseMeta.name}</span>
            </div>
          )}
        </section>

        {error && (
          <div className="rounded-xl bg-red-950/60 border border-red-800/60 px-4 py-3 text-xs text-red-200">
            {error}
          </div>
        )}

        {loading && !meta ? (
          <div className="h-60 rounded-2xl bg-[#12151e] border border-white/8 animate-pulse" />
        ) : !meta?.canTakeQuiz ? (
          <div className="rounded-2xl bg-[#12151e] border border-white/10 p-6 text-center space-y-2">
            <div className="text-3xl">🪄</div>
            <h2 className="text-base font-bold text-zinc-100">
              Aún no tienes casa asignada
            </h2>
            <p className="text-xs text-zinc-400 max-w-md mx-auto">
              {meta?.message}
            </p>
          </div>
        ) : inProgress && activeQuestion ? (
          /* MODO QUIZ ACTIVO */
          <section className="rounded-2xl bg-[#12151e] border border-amber-500/25 p-5 sm:p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-amber-300">
                Pregunta {currentIndex + 1} de {questions.length}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b0d12] border border-white/10 px-3 py-1 text-xs font-mono font-bold text-zinc-200">
                <Timer className="w-3.5 h-3.5 text-amber-400" />
                {elapsedSeconds.toFixed(1)}s
              </span>
            </div>

            {/* Barra de progreso */}
            <div className="h-1.5 w-full rounded-full bg-white/8 overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-all duration-300"
                style={{
                  width: `${((currentIndex + 1) / questions.length) * 100}%`,
                }}
              />
            </div>

            <h2 className="text-base sm:text-lg font-bold text-zinc-100 leading-snug">
              {activeQuestion.prompt}
            </h2>

            <div className="grid grid-cols-1 gap-2.5">
              {activeQuestion.options.map((option, idx) => {
                const selected = answers[activeQuestion.id] === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectOption(activeQuestion.id, idx)}
                    className={`w-full text-left rounded-xl px-4 py-3.5 border text-sm transition-all flex items-center gap-3 cursor-pointer ${
                      selected
                        ? "bg-amber-500/18 border-amber-400 text-amber-100 font-semibold"
                        : "bg-[#0b0d12] border-white/8 text-zinc-300 hover:border-white/20 hover:bg-white/[0.03]"
                    }`}
                  >
                    <span
                      className={`h-6 w-6 shrink-0 rounded-lg text-xs font-bold flex items-center justify-center border ${
                        selected
                          ? "bg-amber-400 text-zinc-950 border-amber-300"
                          : "bg-white/5 text-zinc-400 border-white/10"
                      }`}
                    >
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span>{option}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                className="px-4 py-2.5 rounded-xl border border-white/10 text-xs font-semibold text-zinc-300 hover:bg-white/5 disabled:opacity-35 cursor-pointer"
              >
                Anterior
              </button>

              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
                  }
                  className="px-5 py-2.5 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-bold cursor-pointer"
                >
                  Siguiente
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting || answeredCount < questions.length}
                  onClick={() => void handleSubmitQuiz()}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold disabled:opacity-45 cursor-pointer"
                >
                  {submitting
                    ? "Evaluando..."
                    : answeredCount < questions.length
                    ? `Responde todas (${answeredCount}/${questions.length})`
                    : "Finalizar y corregir"}
                </button>
              )}
            </div>
          </section>
        ) : (
          /* PANTALLA DE INICIO / RESULTADO + LEADERBOARD */
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
            <div className="lg:col-span-3 space-y-5">
              {/* Resultado recién obtenido */}
              {result && (
                <section
                  className={`rounded-2xl border p-5 space-y-4 ${
                    result.becamePrefect
                      ? "bg-amber-950/30 border-amber-500/50"
                      : "bg-[#12151e] border-white/10"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
                        {result.becamePrefect
                          ? "🎖️ ¡Nuevo Prefecto de la Casa!"
                          : "Resultado del intento"}
                      </p>
                      <h2 className="text-2xl font-extrabold text-zinc-100 mt-0.5">
                        {result.score} / {result.total} aciertos{" "}
                        <span className="text-sm font-semibold text-zinc-400">
                          en {result.durationSeconds}s
                        </span>
                      </h2>
                    </div>
                    {result.isNewPersonalBest && (
                      <span className="rounded-lg bg-emerald-500/15 border border-emerald-500/40 px-2.5 py-1 text-xs font-bold text-emerald-300">
                        ¡Nuevo récord personal!
                      </span>
                    )}
                  </div>

                  {result.currentPrefect && (
                    <p className="text-xs text-zinc-300">
                      Prefecto actual de {result.house}:{" "}
                      <strong className="text-amber-300">
                        🎖️ {result.currentPrefect.username}
                      </strong>{" "}
                      ({result.currentPrefect.quizScore}/10 en{" "}
                      {result.currentPrefect.quizTimeSeconds}s)
                    </p>
                  )}

                  {/* Desglose de respuestas */}
                  <div className="space-y-2 pt-2 border-t border-white/8 max-h-72 overflow-y-auto pr-1">
                    {result.breakdown.map((b, i) => (
                      <div
                        key={b.id}
                        className="rounded-xl bg-black/30 p-3 text-xs flex items-start gap-2.5"
                      >
                        {b.isCorrect ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                        )}
                        <div className="space-y-0.5">
                          <p className="text-zinc-200 font-medium">
                            {i + 1}. {b.prompt}
                          </p>
                          {!b.isCorrect && (
                            <p className="text-emerald-300/90 text-[11px]">
                              Respuesta correcta: {b.correctOption}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Tarjeta para lanzar el Quiz */}
              <section className="rounded-2xl bg-[#12151e] border border-white/10 p-5 sm:p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-zinc-100">
                      Desafío de {meta.house}
                    </h2>
                    <p className="text-xs text-zinc-400 mt-1">
                      Historia, fundador, fantasma, sala común y reliquias de{" "}
                      {meta.house}. Se guarda siempre tu mejor intento.
                    </p>
                  </div>
                  <span className="text-3xl">{houseMeta?.emoji}</span>
                </div>

                {meta.personalBest ? (
                  <div className="rounded-xl bg-[#0b0d12] border border-white/8 p-3.5 flex items-center justify-between">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-zinc-500 font-semibold">
                        Tu mejor marca
                      </p>
                      <p className="text-base font-extrabold text-zinc-100">
                        {meta.personalBest.score}/10 aciertos ·{" "}
                        {meta.personalBest.timeSeconds}s
                      </p>
                    </div>
                    {meta.personalBest.isPrefect && (
                      <span className="rounded-lg bg-amber-500/15 border border-amber-500/40 px-2.5 py-1 text-xs font-bold text-amber-300">
                        🎖️ Eres Prefecto
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl bg-[#0b0d12] border border-white/8 p-3.5 text-xs text-zinc-400">
                    Todavía no has completado el quiz de tu casa. ¡Hazlo para optar al
                    puesto de Prefecto!
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => void startQuiz()}
                  className="w-full rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold py-3 text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-zinc-950" />
                  <span>
                    {meta.personalBest
                      ? "Reintentar y superar mi marca"
                      : "Empezar Quiz de 10 preguntas"}
                  </span>
                </button>
              </section>
            </div>

            {/* Leaderboard del Quiz de la Casa */}
            <aside className="lg:col-span-2 rounded-2xl bg-[#12151e] border border-white/10 p-5 space-y-3 self-start">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold text-zinc-100">
                  Marcador de Prefecto · {meta.house}
                </h3>
              </div>
              <div className="space-y-2">
                {meta.leaderboard.map((row, idx) => (
                  <div
                    key={row.id}
                    className={`flex items-center justify-between rounded-xl px-3 py-2.5 border text-xs ${
                      row.isPrefect
                        ? "bg-amber-500/10 border-amber-500/35"
                        : "bg-[#0b0d12] border-white/6"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-zinc-500 font-bold w-4">
                        #{idx + 1}
                      </span>
                      <span className="font-semibold text-zinc-100 truncate">
                        {row.username}
                      </span>
                      {row.isPrefect && <span title="Prefecto actual">🎖️</span>}
                    </div>
                    <div className="text-right shrink-0 font-mono">
                      {row.quizScore !== null ? (
                        <span className="text-zinc-200 font-bold">
                          {row.quizScore}/10{" "}
                          <span className="text-zinc-500 font-normal">
                            ({row.quizTimeSeconds}s)
                          </span>
                        </span>
                      ) : (
                        <span className="text-zinc-600">Pendiente</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        )}

        {/* Herramienta exclusiva del Director para resetear tests */}
        {user?.role === "director" && meta?.directorOverview && (
          <section className="rounded-2xl bg-[#12151e] border border-amber-500/20 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h2 className="text-sm font-bold text-amber-200 flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-amber-400" />
                  Control del Director: Resetear Quizzes
                </h2>
                <p className="text-xs text-zinc-400">
                  Reinicia intentos individuales o de una casa completa para convocar
                  nuevas elecciones de Prefecto.
                </p>
              </div>
              {resetMsg && (
                <span className="text-xs text-emerald-300 bg-emerald-950/60 border border-emerald-700/50 px-3 py-1 rounded-lg">
                  {resetMsg}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {meta.directorOverview.map((group) => (
                <div
                  key={group.house}
                  className="rounded-xl bg-[#0b0d12] border border-white/8 p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-200">
                      {HOUSE_META[group.house].emoji} {group.house}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void handleDirectorReset({ house: group.house })
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-300 hover:text-red-200 bg-red-950/50 border border-red-800/50 px-2 py-1 rounded-lg cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Resetear casa
                    </button>
                  </div>
                  {group.members.length === 0 ? (
                    <p className="text-[11px] text-zinc-600">Sin miembros</p>
                  ) : (
                    <div className="space-y-1.5">
                      {group.members.map((m) => (
                        <div
                          key={m.id}
                          className="flex items-center justify-between text-xs bg-white/[0.03] px-2.5 py-1.5 rounded-lg"
                        >
                          <span className="text-zinc-200">
                            {m.username} {m.isPrefect ? "🎖️" : ""}{" "}
                            <span className="text-zinc-500">
                              {m.quizScore !== null
                                ? `(${m.quizScore}/10 · ${m.quizTimeSeconds}s)`
                                : "(sin hacer)"}
                            </span>
                          </span>
                          {m.quizScore !== null && (
                            <button
                              type="button"
                              onClick={() =>
                                void handleDirectorReset({ userId: m.id })
                              }
                              className="text-[11px] text-zinc-400 hover:text-red-300 cursor-pointer"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
