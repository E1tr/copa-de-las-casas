export type AzkabanCardKind = "bonus" | "penalty" | "special";

export interface AzkabanCardDefinition {
  id: string;
  title: string;
  description: string;
  points: number;
  kind: AzkabanCardKind;
  emoji: string;
}

export const AZKABAN_CARDS: AzkabanCardDefinition[] = [
  {
    id: "gringotts-jackpot",
    title: "Cámara Secreta de Gringotts",
    description: "Premio gordo directo a tu casa sin hacer preguntas.",
    points: 50,
    kind: "bonus",
    emoji: "🪙",
  },
  {
    id: "felix-felicis",
    title: "Félix Felicis",
    description: "Suerte líquida pura. Todo te sale rodado hoy.",
    points: 35,
    kind: "bonus",
    emoji: "✨",
  },
  {
    id: "steal-20",
    title: "Robo de 20 pts",
    description: "Atraco con guante blanco: +20 pts directos al botín de tu casa.",
    points: 20,
    kind: "special",
    emoji: "🦝",
  },
  {
    id: "immunity",
    title: "Inmunidad de Dumbledore",
    description: "Escudo mágico: quedas libre de la próxima sanción menor.",
    points: 0,
    kind: "special",
    emoji: "🛡️",
  },
  {
    id: "confundus",
    title: "Hechizo Confundus",
    description: "Pequeño tropiezo mágico que cuesta unos puntos.",
    points: -15,
    kind: "penalty",
    emoji: "🌀",
  },
  {
    id: "hell-shot",
    title: "Chupito del Infierno",
    description: "Trago letal de poción prohibida y castigo directo al marcador.",
    points: -25,
    kind: "penalty",
    emoji: "🔥",
  },
  {
    id: "dementor-kiss",
    title: "Beso del Dementor",
    description: "Frío polar en el alma y mordisco duro para tu casa.",
    points: -30,
    kind: "penalty",
    emoji: "💀",
  },
  {
    id: "azkaban-chains",
    title: "Celda de Máxima Seguridad",
    description: "Castigo cabrón de los guardias de Azkaban. Sin piedad.",
    points: -40,
    kind: "penalty",
    emoji: "⛓️",
  },
];

export interface AzkabanPreset {
  id: string;
  label: string;
  subtitle: string;
  cardIds: string[];
}

export const AZKABAN_PRESETS: AzkabanPreset[] = [
  {
    id: "classic",
    label: "Baraja Completa",
    subtitle: "Premios gordos, inmunidad, robo y castigos cabrones",
    cardIds: AZKABAN_CARDS.map((c) => c.id),
  },
  {
    id: "chaos",
    label: "Alto Riesgo",
    subtitle: "+50 pts, Robo, Chupito del Infierno, Dementor y Celda -40",
    cardIds: [
      "gringotts-jackpot",
      "steal-20",
      "immunity",
      "hell-shot",
      "dementor-kiss",
      "azkaban-chains",
    ],
  },
  {
    id: "punishment",
    label: "Noche de Castigos",
    subtitle: "Solo inmunidad y castigos de Azkaban",
    cardIds: [
      "immunity",
      "confundus",
      "hell-shot",
      "dementor-kiss",
      "azkaban-chains",
    ],
  },
];

export function resolveAzkabanPool(cardIds?: unknown): AzkabanCardDefinition[] {
  if (!Array.isArray(cardIds) || cardIds.length === 0) {
    return AZKABAN_CARDS;
  }
  const allowed = new Set(
    cardIds.filter((id): id is string => typeof id === "string")
  );
  const filtered = AZKABAN_CARDS.filter((c) => allowed.has(c.id));
  return filtered.length > 0 ? filtered : AZKABAN_CARDS;
}
