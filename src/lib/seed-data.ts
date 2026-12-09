import type { HouseName } from "@/lib/houses";

export interface SeedUserSpec {
  username: string;
  role: "director" | "student";
  house: HouseName | null;
}

export interface SeedRuleSpec {
  title: string;
  description: string;
  points: number;
  type: "reward" | "penalty";
  aggravatedPoints?: number;
  aggravatedDescription?: string;
}

export const DEFAULT_SEED_PASSWORD = "123456";

export const SEED_USERS: SeedUserSpec[] = [
  // Ravenclaw (1 miembro)
  { username: "Daniel", role: "director", house: "Ravenclaw" },
  // Gryffindor (3 miembros)
  { username: "Xicle", role: "student", house: "Gryffindor" },
  { username: "Castillo", role: "student", house: "Gryffindor" },
  { username: "Secu", role: "student", house: "Gryffindor" },
  // Hufflepuff (3 miembros)
  { username: "Lorena", role: "student", house: "Hufflepuff" },
  { username: "Marta", role: "student", house: "Hufflepuff" },
  { username: "Piro", role: "student", house: "Hufflepuff" },
  // Slytherin (0 miembros — casa activa y lista para recibir fichajes)
];

export const SEED_RULES: SeedRuleSpec[] = [
  // Positivos (+)
  {
    title: "Chef de bajón",
    description:
      "Sacar adelante una cena legendaria o comida salvavidas cuando nadie daba un duro por sobrevivir.",
    points: 25,
    type: "reward",
  },
  {
    title: "Logística divina",
    description:
      "Organizar plan, coche, reservas o rescate maestro sin que el grupo colapse en el intento.",
    points: 20,
    type: "reward",
  },
  {
    title: "Frase filosófica del mes",
    description:
      "Soltar una perla digna de enmarcar en el Gran Comedor a las tantas de la madrugada.",
    points: 15,
    type: "reward",
  },
  {
    title: "Maestro del lío / Bartender",
    description:
      "Levantar el ambiente, servir brebajes de calidad o encender la chispa de una noche épica.",
    points: 15,
    type: "reward",
  },
  {
    title: "Superviviente",
    description:
      "Aguantar el tipo hasta el cierre con dignidad intacta cuando el resto ya ha caído.",
    points: 30,
    type: "reward",
  },

  // Negativos (-)
  {
    title: "Empanada monumental",
    description:
      "Despiste cósmico, perder las llaves, equivocarse de día o vivir en otra dimensión temporal.",
    points: -15,
    type: "penalty",
  },
  {
    title: "Bomba de humo",
    description:
      "Desaparecer sin despedirse o caerse del plan a última hora con excusa sospechosamente floja.",
    points: -25,
    type: "penalty",
  },
  {
    title: "Burrada histórica",
    description:
      "Soltar un disparate inolvidable que el grupo recordará durante los próximos cinco años.",
    points: -15,
    type: "penalty",
  },
  {
    title: "Muerto en combate",
    description:
      "Caer K.O. antes de tiempo, dormirse en el sofá ajeno o rendirse cuando la noche acaba de empezar.",
    points: -20,
    type: "penalty",
  },
  {
    title: "Pagar el pato",
    description:
      "Comerse el marrón del grupo, romper algo sin querer o sufrir un golpe de mala suerte absurdo.",
    points: -10,
    type: "penalty",
  },
  {
    title: "Ladrón de Fuego",
    description:
      "Mangarse un mechero ajeno con total descaro o llevárselo en el bolsillo por 'despiste'.",
    points: -20,
    type: "penalty",
    aggravatedPoints: -35,
    aggravatedDescription: "Jura que es suyo y se demuestra que no",
  },
  {
    title: "Derrame Cerebral",
    description:
      "Tirar una copa o bebida encima de la mesa, el suelo o un colega inocente.",
    points: -25,
    type: "penalty",
    aggravatedPoints: -35,
    aggravatedDescription: "Era un cubata recién hecho",
  },
];
