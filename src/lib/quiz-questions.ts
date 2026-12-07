import type { HouseName } from "@/lib/houses";

export interface QuizQuestion {
  id: string;
  house: HouseName;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
}

export interface PublicQuizQuestion {
  id: string;
  prompt: string;
  options: [string, string, string, string];
}

export const QUIZ_BANK: Record<HouseName, QuizQuestion[]> = {
  Gryffindor: [
    {
      id: "gryf-1",
      house: "Gryffindor",
      prompt: "¿Cuál es el nombre completo del fantasma residente de Gryffindor?",
      options: [
        "Sir Nicholas de Mimsy-Porpington",
        "Sir Patrick Delaney-Podmore",
        "Lord Cuthbert Binns",
        "Sir Cadogan de Mimsy",
      ],
      correctIndex: 0,
    },
    {
      id: "gryf-2",
      house: "Gryffindor",
      prompt: "¿Qué cuadro custodia la entrada a la Sala Común de Gryffindor?",
      options: [
        "El retrato de Violeta",
        "El retrato de la Dama Gorda",
        "El retrato de Sir Cadogan",
        "El tapiz de Barnabás el Chiflado",
      ],
      correctIndex: 1,
    },
    {
      id: "gryf-3",
      house: "Gryffindor",
      prompt: "¿Quién forjó originalmente la Espada de Godric Gryffindor?",
      options: [
        "El propio Godric Gryffindor con fuego de dragón",
        "Los cuatro fundadores unidos",
        "Los duendes liderados por Ragnuk el Primero",
        "Garrick Ollivander el Viejo",
      ],
      correctIndex: 2,
    },
    {
      id: "gryf-4",
      house: "Gryffindor",
      prompt: "¿A quién pertenecía originalmente el Sombrero Seleccionador antes de ser encantado?",
      options: [
        "Rowena Ravenclaw",
        "Merlín",
        "Helga Hufflepuff",
        "Godric Gryffindor",
      ],
      correctIndex: 3,
    },
    {
      id: "gryf-5",
      house: "Gryffindor",
      prompt: "¿Cuál fue la primera contraseña que escuchó Harry Potter para entrar en la Sala Común?",
      options: [
        "Hocico de cerdo",
        "Caput Draconis",
        "Fortuna Major",
        "Mimbulus Mimbletonia",
      ],
      correctIndex: 1,
    },
    {
      id: "gryf-6",
      house: "Gryffindor",
      prompt: "¿En qué animal se transforma la profesora Minerva McGonagall como animaga?",
      options: [
        "Un león dorado",
        "Una lechuza parda",
        "Un gato atigrado",
        "Un zorro rojo",
      ],
      correctIndex: 2,
    },
    {
      id: "gryf-7",
      house: "Gryffindor",
      prompt: "¿En qué planta del castillo de Hogwarts se encuentra la entrada a la Torre de Gryffindor?",
      options: [
        "Séptimo piso",
        "Quinto piso",
        "Tercer piso",
        "Planta baja, junto al Gran Comedor",
      ],
      correctIndex: 0,
    },
    {
      id: "gryf-8",
      house: "Gryffindor",
      prompt: "¿Qué estudiante de Gryffindor extrajo la Espada del Sombrero Seleccionador en la Batalla de Hogwarts para derrotar a Nagini?",
      options: [
        "Seamus Finnigan",
        "Dean Thomas",
        "Ron Weasley",
        "Neville Longbottom",
      ],
      correctIndex: 3,
    },
    {
      id: "gryf-9",
      house: "Gryffindor",
      prompt: "¿Qué propiedad especial tiene la Espada de Gryffindor por estar hecha de plata de duende?",
      options: [
        "Se vuelve invisible ante los mortífagos",
        "Solo absorbe aquello que la hace más fuerte",
        "Puede lanzar hechizos sin varita",
        "Arde en llamas azules al detectar veneno",
      ],
      correctIndex: 1,
    },
    {
      id: "gryf-10",
      house: "Gryffindor",
      prompt: "¿Qué famoso pueblo mágico lleva el nombre del fundador de esta casa?",
      options: [
        "Hogsmeade",
        "El Valle de Godric",
        "Ottery St. Catchpole",
        "Little Hangleton",
      ],
      correctIndex: 1,
    },
  ],

  Hufflepuff: [
    {
      id: "huff-1",
      house: "Hufflepuff",
      prompt: "¿Cómo se llama el fantasma alegre y bondadoso de la casa Hufflepuff?",
      options: [
        "El Fraile Gordo",
        "El Monje Plateado",
        "El Abad Alegre",
        "Sir Nicholas el Leal",
      ],
      correctIndex: 0,
    },
    {
      id: "huff-2",
      house: "Hufflepuff",
      prompt: "¿Cómo se abre la entrada secreta a la Sala Común de Hufflepuff?",
      options: [
        "Diciendo el nombre de una planta mágica al cuadro de frutas",
        "Golpeando un barril específico al ritmo de 'Helga Hufflepuff'",
        "Acariciando un tejón tallado en piedra",
        "Resolviendo un acertijo sobre lealtad",
      ],
      correctIndex: 1,
    },
    {
      id: "huff-3",
      house: "Hufflepuff",
      prompt: "¿Qué sucede si alguien intenta entrar en Hufflepuff golpeando el barril equivocado?",
      options: [
        "Las escaleras se convierten en tobogán",
        "El barril explota en chispas amarillas",
        "Queda completamente empapado en vinagre",
        "Queda atrapado en una red de lazo del diablo",
      ],
      correctIndex: 2,
    },
    {
      id: "huff-4",
      house: "Hufflepuff",
      prompt: "¿Qué lugar clave del castillo está situado justo al lado de la entrada de Hufflepuff?",
      options: [
        "La enfermería",
        "La Sala de los Menesteres",
        "La biblioteca",
        "Las cocinas de Hogwarts",
      ],
      correctIndex: 3,
    },
    {
      id: "huff-5",
      house: "Hufflepuff",
      prompt: "¿Qué animal está grabado en la reliquia de la Copa de Helga Hufflepuff?",
      options: [
        "Un tejón",
        "Un oso pardo",
        "Una nutria",
        "Un ciervo",
      ],
      correctIndex: 0,
    },
    {
      id: "huff-6",
      house: "Hufflepuff",
      prompt: "¿Qué asignatura impartía Pomona Sprout, jefa de la casa Hufflepuff?",
      options: [
        "Cuidado de Criaturas Mágicas",
        "Herbología",
        "Pociones",
        "Adivinación",
      ],
      correctIndex: 1,
    },
    {
      id: "huff-7",
      house: "Hufflepuff",
      prompt: "¿Qué estudiante de Hufflepuff fue elegido Campeón de Hogwarts en el Torneo de los Tres Magos?",
      options: [
        "Ernie Macmillan",
        "Zacharias Smith",
        "Cedric Diggory",
        "Justin Finch-Fletchley",
      ],
      correctIndex: 2,
    },
    {
      id: "huff-8",
      house: "Hufflepuff",
      prompt: "¿Qué famoso magizoólogo y autor estudió en Hufflepuff?",
      options: [
        "Gilderoy Lockhart",
        "Newt Scamander",
        "Alastor Moody",
        "Horace Slughorn",
      ],
      correctIndex: 1,
    },
    {
      id: "huff-9",
      house: "Hufflepuff",
      prompt: "¿Qué miembro de la Orden del Fénix, famosa por ser metamorfomaga, perteneció a Hufflepuff?",
      options: [
        "Molly Weasley",
        "Emmeline Vance",
        "Fleur Delacour",
        "Nymphadora Tonks",
      ],
      correctIndex: 3,
    },
    {
      id: "huff-10",
      house: "Hufflepuff",
      prompt: "¿Por qué habilidad práctica era célebre Helga Hufflepuff en los inicios de Hogwarts?",
      options: [
        "Sus encantamientos relacionados con la comida y las recetas de los banquetes",
        "La creación de escobas de carreras",
        "El diseño del techo encantado del Gran Comedor",
        "La fabricación de varitas de sauco",
      ],
      correctIndex: 0,
    },
  ],

  Ravenclaw: [
    {
      id: "rave-1",
      house: "Ravenclaw",
      prompt: "¿Cuál era la verdadera identidad en vida de la Dama Gris, fantasma de Ravenclaw?",
      options: [
        "Rowena Ravenclaw",
        "Helena Ravenclaw",
        "Myrtle Warren",
        "Bathilda Bagshot",
      ],
      correctIndex: 1,
    },
    {
      id: "rave-2",
      house: "Ravenclaw",
      prompt: "¿Qué debes hacer para poder entrar en la Sala Común de Ravenclaw?",
      options: [
        "Recitar una contraseña en latín",
        "Tocar una melodía con una flauta de bronce",
        "Responder a un acertijo de un aldabón de águila de bronce",
        "Abrir la puerta con un hechizo Alohomora avanzado",
      ],
      correctIndex: 2,
    },
    {
      id: "rave-3",
      house: "Ravenclaw",
      prompt: "Según los libros originales, ¿cuáles son los colores oficiales y el animal emblema de Ravenclaw?",
      options: [
        "Azul y plata, con un cuervo",
        "Azul y bronce, con un águila",
        "Añil y oro, con un halcón",
        "Azul y blanco, con una lechuza",
      ],
      correctIndex: 1,
    },
    {
      id: "rave-4",
      house: "Ravenclaw",
      prompt: "¿Qué famosa frase estaba grabada en la Diadema de Rowena Ravenclaw?",
      options: [
        "'El saber abre todas las puertas ocultas'",
        "'Solo la mente clara ve la verdad'",
        "'Una inteligencia sin límites es el mayor tesoro de los hombres'",
        "'Astucia e ingenio conquistan el destino'",
      ],
      correctIndex: 2,
    },
    {
      id: "rave-5",
      house: "Ravenclaw",
      prompt: "¿Qué asignatura impartía el profesor Filius Flitwick, jefe de Ravenclaw?",
      options: [
        "Encantamientos",
        "Transformaciones",
        "Astronomía",
        "Runas Antiguas",
      ],
      correctIndex: 0,
    },
    {
      id: "rave-6",
      house: "Ravenclaw",
      prompt: "¿Dónde escondió Helena Ravenclaw la diadema de su madre tras robársela?",
      options: [
        "En una cueva marina de Escocia",
        "En las catacumbas de Hogwarts",
        "En la cámara de Gringotts de los Ravenclaw",
        "En un árbol hueco en los bosques de Albania",
      ],
      correctIndex: 3,
    },
    {
      id: "rave-7",
      house: "Ravenclaw",
      prompt: "¿Cómo se llama la revista excéntrica dirigida por el padre de Luna Lovegood?",
      options: [
        "El Profeta Nocturno",
        "El Quisquilloso",
        "Corazón de Bruja",
        "Crónicas del Snorkack",
      ],
      correctIndex: 1,
    },
    {
      id: "rave-8",
      house: "Ravenclaw",
      prompt: "¿En qué zona del castillo se sitúa la Sala Común de Ravenclaw?",
      options: [
        "En la Torre Oeste de Hogwarts",
        "En la Torre de Astronomía",
        "Detrás de la biblioteca principal",
        "En la Torre Este sobre los invernaderos",
      ],
      correctIndex: 0,
    },
    {
      id: "rave-9",
      house: "Ravenclaw",
      prompt: "¿Qué buscadora del equipo de Quidditch de Ravenclaw formó parte del Ejército de Dumbledore?",
      options: [
        "Padma Patil",
        "Marietta Edgecombe",
        "Cho Chang",
        "Penélope Clearwater",
      ],
      correctIndex: 2,
    },
    {
      id: "rave-10",
      house: "Ravenclaw",
      prompt: "¿Qué gran logro arquitectónico del castillo se atribuye a la imaginación de Rowena Ravenclaw?",
      options: [
        "La construcción del Lago Negro",
        "El plano siempre cambiante y las escaleras móviles de Hogwarts",
        "El Sauce Boxeador",
        "El campo de Quidditch",
      ],
      correctIndex: 1,
    },
  ],

  Slytherin: [
    {
      id: "slyt-1",
      house: "Slytherin",
      prompt: "¿Qué rara habilidad mágica poseía Salazar Slytherin?",
      options: [
        "La metamorfomagia",
        "Hablar pársel, la lengua de las serpientes",
        "La videncia profética",
        "Volar sin escoba",
      ],
      correctIndex: 1,
    },
    {
      id: "slyt-2",
      house: "Slytherin",
      prompt: "¿Por qué lleva cadenas el Barón Sanguinario, fantasma de Slytherin?",
      options: [
        "Porque murió prisionero en Azkaban",
        "Como tributo a Salazar Slytherin",
        "Como penitencia por haber matado a Helena Ravenclaw",
        "Por una maldición de un duelo mágico",
      ],
      correctIndex: 2,
    },
    {
      id: "slyt-3",
      house: "Slytherin",
      prompt: "¿Dónde se encuentra ubicada la Sala Común de Slytherin?",
      options: [
        "En las mazmorras, parcialmente bajo el Lago Negro",
        "En la Torre Norte junto a las lechuzas",
        "Bajo el campo de Quidditch",
        "Detrás de la oficina de Pociones en el segundo piso",
      ],
      correctIndex: 0,
    },
    {
      id: "slyt-4",
      house: "Slytherin",
      prompt: "¿Qué símbolo verde destaca incrustado en el Guardapelo de Salazar Slytherin?",
      options: [
        "Un ojo de basilisco",
        "Una corona de plata",
        "Una 'S' serpentina hecha de esmeraldas",
        "Dos colmillos cruzados",
      ],
      correctIndex: 2,
    },
    {
      id: "slyt-5",
      house: "Slytherin",
      prompt: "¿Qué criatura legendaria ocultó Salazar Slytherin en la Cámara de los Secretos?",
      options: [
        "Un colacuerno húngaro",
        "Una acromántula gigante",
        "Un basilisco",
        "Una mantícora",
      ],
      correctIndex: 2,
    },
    {
      id: "slyt-6",
      house: "Slytherin",
      prompt: "¿Cuál era la contraseña de la Sala Común de Slytherin cuando Harry y Ron se infiltraron con Poción Multijugos?",
      options: [
        "Serpensortia",
        "Sangre limpia",
        "Salazar vive",
        "Gloria eterna",
      ],
      correctIndex: 1,
    },
    {
      id: "slyt-7",
      house: "Slytherin",
      prompt: "¿Qué exalumno de Slytherin robó el verdadero guardapelo Horrocrux dejando una nota firmada como 'R.A.B.'?",
      options: [
        "Rodolphus Lestrange",
        "Rabastan Lestrange",
        "Regulus Arcturus Black",
        "Rufus Scrimgeour",
      ],
      correctIndex: 2,
    },
    {
      id: "slyt-8",
      house: "Slytherin",
      prompt: "¿Qué antiguo profesor de Pociones asumió de nuevo la jefatura de Slytherin tras la marcha de Severus Snape?",
      options: [
        "Horace Slughorn",
        "Quirinus Quirrell",
        "Phineas Nigellus Black",
        "Bartemius Crouch",
      ],
      correctIndex: 0,
    },
    {
      id: "slyt-9",
      house: "Slytherin",
      prompt: "¿A qué asignatura aspiró durante años Severus Snape antes de lograr finalmente el puesto?",
      options: [
        "Encantamientos",
        "Defensa Contra las Artes Oscuras",
        "Transformaciones",
        "Aritmancia",
      ],
      correctIndex: 1,
    },
    {
      id: "slyt-10",
      house: "Slytherin",
      prompt: "¿A qué linaje descendiente de Salazar Slytherin pertenecía el Guardapelo antes de acabar en Borgin y Burkes?",
      options: [
        "La familia Malfoy",
        "La familia Rosier",
        "La familia Gaunt",
        "La familia Carrow",
      ],
      correctIndex: 2,
    },
  ],
};

export function getPublicQuestionsForHouse(
  house: HouseName
): PublicQuizQuestion[] {
  return QUIZ_BANK[house].map(({ id, prompt, options }) => ({
    id,
    prompt,
    options,
  }));
}
