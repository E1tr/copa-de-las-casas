export const HOUSES = [
  "Gryffindor",
  "Hufflepuff",
  "Ravenclaw",
  "Slytherin",
] as const;

export type HouseName = (typeof HOUSES)[number];

export interface HouseMeta {
  name: HouseName;
  founder: string;
  ghost: string;
  motto: string;
  animal: string;
  emoji: string;
  primaryHex: string;
  secondaryHex: string;
  bgTint: string;
  borderClass: string;
  badgeClass: string;
  textClass: string;
  barGradient: string;
  glowClass: string;
}

export const HOUSE_META: Record<HouseName, HouseMeta> = {
  Gryffindor: {
    name: "Gryffindor",
    founder: "Godric Gryffindor",
    ghost: "Nick Casi Decapitado",
    motto: "Coraje, osadía y temple",
    animal: "León",
    emoji: "🦁",
    primaryHex: "#b91c1c",
    secondaryHex: "#eab308",
    bgTint: "rgba(185, 28, 28, 0.12)",
    borderClass: "border-red-900/60",
    badgeClass: "bg-red-950/80 text-amber-300 border-red-800/70",
    textClass: "text-red-400",
    barGradient: "from-red-700 via-red-600 to-amber-500",
    glowClass: "shadow-[0_0_24px_-6px_rgba(185,28,28,0.45)]",
  },
  Hufflepuff: {
    name: "Hufflepuff",
    founder: "Helga Hufflepuff",
    ghost: "El Fraile Gordo",
    motto: "Lealtad, paciencia y juego limpio",
    animal: "Tejón",
    emoji: "🦡",
    primaryHex: "#ca8a04",
    secondaryHex: "#27272a",
    bgTint: "rgba(202, 138, 4, 0.12)",
    borderClass: "border-amber-700/50",
    badgeClass: "bg-amber-950/75 text-amber-300 border-amber-700/60",
    textClass: "text-amber-400",
    barGradient: "from-amber-600 via-yellow-500 to-amber-300",
    glowClass: "shadow-[0_0_24px_-6px_rgba(202,138,4,0.4)]",
  },
  Ravenclaw: {
    name: "Ravenclaw",
    founder: "Rowena Ravenclaw",
    ghost: "La Dama Gris",
    motto: "Ingenio, sabiduría y creatividad",
    animal: "Águila",
    emoji: "🦅",
    primaryHex: "#2563eb",
    secondaryHex: "#b45309",
    bgTint: "rgba(37, 99, 235, 0.12)",
    borderClass: "border-blue-800/60",
    badgeClass: "bg-blue-950/80 text-sky-300 border-blue-700/60",
    textClass: "text-sky-400",
    barGradient: "from-blue-700 via-blue-500 to-amber-600",
    glowClass: "shadow-[0_0_24px_-6px_rgba(37,99,235,0.45)]",
  },
  Slytherin: {
    name: "Slytherin",
    founder: "Salazar Slytherin",
    ghost: "El Barón Sanguinario",
    motto: "Ambición, astucia y determinación",
    animal: "Serpiente",
    emoji: "🐍",
    primaryHex: "#059669",
    secondaryHex: "#cbd5e1",
    bgTint: "rgba(5, 150, 105, 0.12)",
    borderClass: "border-emerald-800/60",
    badgeClass: "bg-emerald-950/80 text-emerald-300 border-emerald-700/60",
    textClass: "text-emerald-400",
    barGradient: "from-emerald-700 via-emerald-500 to-slate-300",
    glowClass: "shadow-[0_0_24px_-6px_rgba(5,150,105,0.45)]",
  },
};

export function isValidHouse(value: unknown): value is HouseName {
  return typeof value === "string" && (HOUSES as readonly string[]).includes(value);
}

export function getCurrentMonthKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function isValidMonthKey(value: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

export function formatMonthLabel(monthKey: string): string {
  if (!isValidMonthKey(monthKey)) return monthKey;
  const [year, month] = monthKey.split("-").map(Number);
  const date = new Date(year, month - 1, 1);
  return new Intl.DateTimeFormat("es-ES", {
    month: "long",
    year: "numeric",
  }).format(date);
}
