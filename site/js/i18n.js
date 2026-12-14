// Languages: English (the recommender's own) and Spanish.
//
// `t` holds the interface texts of the current language; it is a live binding,
// so modules that import it always see the language in use. The engine's
// reasons, notes and explanations are switched with useMessages().

import { MESSAGES_EN, useMessages } from "./engine.js";

export const LANGUAGES = { en: "English", es: "Español" };
const STORAGE_KEY = "padel-recommender:lang";

// ------------------------------------------------------------------ English

const EN = {
  locale: "en-GB",
  title: "Padel Racket Recommender",
  brandHtml: "Padel Racket <strong>Recommender</strong>",
  metaDescription:
    "Answer a few questions and get the three padel rackets that suit your game, with photos and prices from Spanish shops.",
  skipLink: "Skip to content",
  homeLabel: "Padel Racket Recommender, home",
  offline: "Offline",
  loading: "Loading the racket catalog…",
  noscript: "This app needs JavaScript to recommend rackets.",
  footerShops:
    "Prices from Padel Nuestro, PadelPoint and Zona de Padel. Always confirm the final price in the shop. Not affiliated with any shop or brand.",
  sourceCode: "Source code",
  terminalVersion: "Terminal version",
  languageLabel: "Language",
  footerData: (n, date) => `${n} rackets · prices checked on ${date}`,
  loadError: "Could not load the racket catalog",
  loadErrorHelp: (message) => `${message}. Check your connection and <a href="">try again</a>.`,

  // home
  heroTitle: "Find the padel racket that fits your game",
  heroLead:
    "Answer a few quick questions about how you play. Get your top 3 rackets, why each one suits you, and the cheapest Spanish shop to buy it.",
  start: "Find my racket",
  lastResults: "See my last results",
  skipQuestions: "Skip the questions",
  statRackets: "rackets",
  statBrands: "brands",
  statShops: "shops compared",
  how1Title: "Tell us how you play",
  how1Text: "Level, style, feel and budget. Every question has a sensible default.",
  how2Title: "Get your top 3",
  how2Text: (n) => `Scored on ${n} rackets, with the reasons and a match percentage.`,
  how3Title: "Buy it for less",
  how3Text: "Prices from each shop, cheapest first, with direct links.",

  // questionnaire
  questionOf: (step, total) => `Question ${step} of ${total}`,
  progress: "Progress",
  brandsQuestion: "Any favourite brands?",
  brandsHelp: "Optional: pick any brands you like and they get a bonus. Leave it empty for any brand.",
  filterBrands: "Filter brands",
  filterBrandsPlaceholder: "Filter brands…",
  brandsGroup: "Brands",
  defaultTag: "Default",
  back: "← Back",
  seeResults: "See results",
  showRackets: "Show my rackets",
  next: "Next →",

  // results
  answerLabels: {
    level: "Level",
    play_style: "Style",
    sweet_spot: "Sweet spot",
    hardness: "Feel",
    balance: "Balance",
    arm_issues: "Arm pain",
    women_models: "Women's models",
    budget: "Budget",
    brands: "Brands",
  },
  playStyleLabel: "Play style",
  changeAnswer: "Change this answer",
  defaultAnswers: 'Default answers — <a href="#quiz/1">answer the questions</a> for a closer match.',
  yourTop: "Your top rackets",
  editAnswers: "Edit answers",
  share: "Share",
  noMatch: 'No racket in the catalog matches those answers. <a href="#quiz/1">Try other answers</a>.',
  showMore: "Show 3 more rackets",
  priceChecking: "Checking today's prices in the shops…",
  priceLive: "Prices checked live in each shop just now.",
  pricePartial: "Some shops could not be reached: for them the last downloaded price is shown.",
  priceOfflineCached: "Could not reach the shops: showing the last downloaded prices.",
  priceOffline: (date) => `Could not reach the shops: showing prices from ${date}.`,
  priceCatalog: (date) =>
    `Prices checked in the shops on ${date}. Always confirm the final price in the shop.`,

  // racket card
  medal: (i) => ["1st", "2nd", "3rd"][i] ?? `#${i + 1}`,
  noPhoto: "No photo available",
  photoMissing: "Photo not available",
  from: "from",
  matchTitle: "How well it matches your answers",
  match: "match",
  specs: { shape: "Shape", sweet_spot: "Sweet spot", balance: "Balance", hardness: "Feel", play_style: "Style", level: "Level" },
  aboutIt: "About it",
  weight: (w) => `Weight: ${w}.`,
  whyItSuits: "Why it suits you",
  allRoundFit: "A good all-round fit for your answers.",
  whereToBuy: "Where to buy it · cheapest first",
  checkedLive: "checked live",
  checkedToday: "checked today",
  checkedOn: (date) => `checked ${date}`,
  inStock: "In stock",
  soldOut: "Sold out",
  alsoCheck: "Also check:",

  // why not this racket?
  whyTitle: "Expected another racket?",
  whyText: "Search any racket to see how it fits your answers and what you would need to answer to get it.",
  racketName: "Racket name",
  whyPlaceholder: "e.g. Nox ML10, Vertex 05…",
  check: "Check",
  matchPercent: (score) => `${score}% match`,
  fromPrice: (price) => `from ${price}`,
  losesPoints: "Where it loses points for your answers",
  perfectMatch: "Answers that make it a perfect match",
  wouldBe: (rank) => ` (it would be #${rank})`,
  useAnswers: "Use these answers",
  notFound: (query) =>
    `No racket called “${query}” in the catalog. It may be sold out in every shop, or not sold by them. Try fewer words, e.g. just the model name.`,

  // sharing
  shareTitle: "My padel racket recommendations",
  linkCopied: "Link copied",
  copyFailed: "Copy the link from the address bar to share it",
};

// ------------------------------------------------------------------ Spanish

const ES = {
  locale: "es-ES",
  title: "Recomendador de palas de pádel",
  brandHtml: "Recomendador <strong>de palas</strong>",
  metaDescription:
    "Responde unas preguntas y descubre las tres palas de pádel que mejor encajan con tu juego, con fotos y precios de tiendas españolas.",
  skipLink: "Ir al contenido",
  homeLabel: "Recomendador de palas de pádel, inicio",
  offline: "Sin conexión",
  loading: "Cargando el catálogo de palas…",
  noscript: "Esta app necesita JavaScript para recomendar palas.",
  footerShops:
    "Precios de Padel Nuestro, PadelPoint y Zona de Padel. Confirma siempre el precio final en la tienda. Sin relación con ninguna tienda ni marca.",
  sourceCode: "Código fuente",
  terminalVersion: "Versión de terminal",
  languageLabel: "Idioma",
  footerData: (n, date) => `${n} palas · precios consultados el ${date}`,
  loadError: "No se ha podido cargar el catálogo de palas",
  loadErrorHelp: (message) => `${message}. Revisa tu conexión y <a href="">vuelve a intentarlo</a>.`,

  heroTitle: "Encuentra la pala de pádel que encaja con tu juego",
  heroLead:
    "Responde unas preguntas rápidas sobre cómo juegas. Descubre tus 3 palas ideales, por qué te encaja cada una y la tienda española más barata para comprarla.",
  start: "Encontrar mi pala",
  lastResults: "Ver mis últimos resultados",
  skipQuestions: "Saltar las preguntas",
  statRackets: "palas",
  statBrands: "marcas",
  statShops: "tiendas comparadas",
  how1Title: "Cuéntanos cómo juegas",
  how1Text: "Nivel, estilo, tacto y presupuesto. Cada pregunta tiene una respuesta por defecto sensata.",
  how2Title: "Recibe tu top 3",
  how2Text: (n) => `Puntuadas entre ${n} palas, con los motivos y un porcentaje de afinidad.`,
  how3Title: "Cómprala más barata",
  how3Text: "Precios de cada tienda, del más barato al más caro, con enlaces directos.",

  questionOf: (step, total) => `Pregunta ${step} de ${total}`,
  progress: "Progreso",
  brandsQuestion: "¿Tienes marcas favoritas?",
  brandsHelp: "Opcional: elige las marcas que te gusten y tendrán un extra. Déjalo vacío si te vale cualquiera.",
  filterBrands: "Filtrar marcas",
  filterBrandsPlaceholder: "Filtrar marcas…",
  brandsGroup: "Marcas",
  defaultTag: "Por defecto",
  back: "← Atrás",
  seeResults: "Ver resultados",
  showRackets: "Ver mis palas",
  next: "Siguiente →",

  answerLabels: {
    level: "Nivel",
    play_style: "Estilo",
    sweet_spot: "Punto dulce",
    hardness: "Tacto",
    balance: "Balance",
    arm_issues: "Dolor de brazo",
    women_models: "Modelos femeninos",
    budget: "Presupuesto",
    brands: "Marcas",
  },
  playStyleLabel: "Estilo de juego",
  changeAnswer: "Cambiar esta respuesta",
  defaultAnswers:
    'Respuestas por defecto — <a href="#quiz/1">responde las preguntas</a> para afinar más.',
  yourTop: "Tus palas ideales",
  editAnswers: "Cambiar respuestas",
  share: "Compartir",
  noMatch:
    'Ninguna pala del catálogo encaja con esas respuestas. <a href="#quiz/1">Prueba con otras respuestas</a>.',
  showMore: "Ver 3 palas más",
  priceChecking: "Consultando los precios de hoy en las tiendas…",
  priceLive: "Precios consultados en directo en cada tienda ahora mismo.",
  pricePartial:
    "No se ha podido contactar con algunas tiendas: para ellas se muestra el último precio descargado.",
  priceOfflineCached:
    "No se ha podido contactar con las tiendas: se muestran los últimos precios descargados.",
  priceOffline: (date) => `No se ha podido contactar con las tiendas: precios del ${date}.`,
  priceCatalog: (date) =>
    `Precios consultados en las tiendas el ${date}. Confirma siempre el precio final en la tienda.`,

  medal: (i) => ["1.ª", "2.ª", "3.ª"][i] ?? `#${i + 1}`,
  noPhoto: "Sin foto",
  photoMissing: "Foto no disponible",
  from: "desde",
  matchTitle: "Cuánto encaja con tus respuestas",
  match: "afinidad",
  specs: { shape: "Forma", sweet_spot: "Punto dulce", balance: "Balance", hardness: "Tacto", play_style: "Estilo", level: "Nivel" },
  aboutIt: "Sobre ella",
  weight: (w) => `Peso: ${w}.`,
  whyItSuits: "Por qué te encaja",
  allRoundFit: "Encaja bien en general con tus respuestas.",
  whereToBuy: "Dónde comprarla · de más barata a más cara",
  checkedLive: "consultado en directo",
  checkedToday: "consultado hoy",
  checkedOn: (date) => `consultado el ${date}`,
  inStock: "En stock",
  soldOut: "Agotada",
  alsoCheck: "Mira también:",

  whyTitle: "¿Esperabas otra pala?",
  whyText: "Busca cualquier pala para ver cómo encaja con tus respuestas y qué tendrías que responder para que te salga.",
  racketName: "Nombre de la pala",
  whyPlaceholder: "p. ej. Nox ML10, Vertex 05…",
  check: "Comprobar",
  matchPercent: (score) => `${score.replace(".", ",")} % de afinidad`,
  fromPrice: (price) => `desde ${price}`,
  losesPoints: "Dónde pierde puntos con tus respuestas",
  perfectMatch: "Respuestas con las que encajaría perfectamente",
  wouldBe: (rank) => ` (quedaría #${rank})`,
  useAnswers: "Usar estas respuestas",
  notFound: (query) =>
    `No hay ninguna pala llamada «${query}» en el catálogo. Puede que esté agotada en todas las tiendas o que no la vendan. Prueba con menos palabras, por ejemplo solo el modelo.`,

  shareTitle: "Mis palas de pádel recomendadas",
  linkCopied: "Enlace copiado",
  copyFailed: "Copia el enlace de la barra de direcciones para compartirlo",
};

// Questions, by question id and option key (the English ones come from the recommender).
const QUESTIONS_ES = {
  level: {
    prompt: "¿Cuál es tu nivel de juego?",
    options: {
      beginner: ["Iniciación", "Aprendiendo lo básico, jugando desde hace menos de un año"],
      intermediate: ["Intermedio", "Pelotas largas con regularidad, empezando a usar las paredes"],
      advanced: ["Avanzado", "Técnica sólida, juegas liga o torneos"],
      pro: ["Competición", "Jugador de competición de alto nivel"],
    },
  },
  play_style: {
    prompt: "¿Cómo te gusta jugar?",
    options: {
      control: ["Defensivo", "Paciencia, globos, colocación y puntos largos"],
      "all-round": ["Polivalente", "Un poco de todo, adaptándote a cada punto"],
      power: ["Ofensivo", "Voleas, remates y cerrar los puntos en la red"],
    },
  },
  sweet_spot: {
    prompt: "¿Qué punto dulce prefieres?",
    help: "El punto dulce es la zona de la cara donde mejor sale la bola.",
    options: {
      large: ["Grande", "Perdona los golpes descentrados (palas redondas)"],
      medium: ["Medio", "Equilibrio entre tolerancia y potencia (lágrima)"],
      small: ["Pequeño", "Máxima potencia cuando le das bien (diamante)"],
      any: ["Sin preferencia", "Que decida el recomendador"],
    },
  },
  hardness: {
    prompt: "¿Qué tacto te gusta en la pala?",
    options: {
      soft: ["Blando", "Más salida de bola con poco esfuerzo, mejor para el brazo"],
      medium: ["Medio", "Mezcla de tacto y control"],
      hard: ["Duro", "Precisa, con máxima potencia en los golpes completos"],
      any: ["Sin preferencia", "Que decida el recomendador"],
    },
  },
  balance: {
    prompt: "¿Dónde quieres el peso de la pala?",
    options: {
      low: ["Bajo (en el puño)", "Ligera y manejable, ideal para defender"],
      medium: ["Medio", "Estable y versátil"],
      high: ["Alto (en la cabeza)", "Más peso en la cabeza para rematar con potencia"],
      any: ["Sin preferencia", "Que lo decida mi estilo de juego"],
    },
  },
  arm_issues: {
    prompt: "¿Tienes, o quieres prevenir, dolor de codo u hombro?",
    options: {
      yes: ["Sí", "Prioriza la comodidad y las pocas vibraciones"],
      no: ["No", "Sin necesidades especiales"],
    },
  },
  women_models: {
    prompt: "¿Te interesan los modelos femeninos (suelen ser más ligeros)?",
    options: {
      yes: ["Sí, los prefiero", "Prefiere las versiones femeninas cuando existan"],
      no: ["No", "Solo modelos estándar"],
      any: ["Me da igual", "Mostrar ambos"],
    },
  },
  budget: {
    prompt: "¿Cuál es tu presupuesto máximo?",
    options: {
      80: ["Hasta 80 €"],
      120: ["Hasta 120 €"],
      160: ["Hasta 160 €"],
      220: ["Hasta 220 €"],
      300: ["Hasta 300 €"],
      any: ["Sin límite"],
    },
  },
  brands: { prompt: "¿Tienes marcas favoritas?", options: {} },
};

// Spec values (the catalog's are English words).
const VALUES_ES = {
  shape: { round: "redonda", teardrop: "lágrima", hybrid: "híbrida", diamond: "diamante" },
  sweet_spot: { large: "grande", medium: "medio", small: "pequeño" },
  balance: { low: "bajo", medium: "medio", high: "alto" },
  hardness: { soft: "blando", medium: "medio", hard: "duro" },
  play_style: { control: "control", "all-round": "polivalente", power: "potencia" },
  level: { beginner: "iniciación", intermediate: "intermedio", advanced: "avanzado", pro: "competición" },
};

const SHAPE_NOUN_ES = {
  round: "forma redonda",
  teardrop: "forma de lágrima",
  hybrid: "forma híbrida",
  diamond: "forma de diamante",
};
const PLAYERS_ES = {
  beginner: "jugadores de iniciación",
  intermediate: "jugadores de nivel intermedio",
  advanced: "jugadores avanzados",
  pro: "jugadores de competición",
};
const RACKET_STYLE_ES = { control: "de control", "all-round": "polivalente", power: "de potencia" };
const PLAYER_STYLE_ES = { control: "defensivo", "all-round": "polivalente", power: "ofensivo" };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const v = (kind, value) => VALUES_ES[kind][value] ?? value;
const comma = (number) => String(number).replace(".", ",");

function levelsEs(levels) {
  const names = levels.map((lv) => v("level", lv));
  return names.length === 1 ? `nivel ${names[0]}` : `niveles de ${names[0]} a ${names[names.length - 1]}`;
}

// The engine's texts in Spanish (same keys as MESSAGES_EN).
export const MESSAGES_ES = {
  criterion: {
    level: "Nivel",
    style: "Estilo de juego",
    sweet_spot: "Punto dulce",
    hardness: "Tacto",
    balance: "Balance",
    arm: "Cuidado del brazo",
    audience: "Modelo femenino",
    brand: "Marca",
    popularity: "Popularidad",
  },
  levelFit: (level) => `Diseñada para ${PLAYERS_ES[level]} como tú.`,
  levelAbove: () => "Pensada para un nivel superior al tuyo: te exigirá más.",
  levelBelow: () => "Pensada para un nivel inferior: puede que se te quede corta pronto.",
  style: (style) =>
    ({
      control: "Pensada para el control: colocación, globos y una defensa sólida.",
      "all-round": "Pala polivalente: igual de cómoda defendiendo que atacando.",
      power: "Pensada para la potencia: premia el juego agresivo en la red y los remates.",
    })[style],
  sweetSpotAsked: (sweetSpot, shape) =>
    `Punto dulce ${v("sweet_spot", sweetSpot)} (${SHAPE_NOUN_ES[shape] ?? shape}), como pediste.`,
  sweetSpotLearner: () => "Punto dulce grande que perdona los golpes descentrados mientras aprendes.",
  hardnessAsked: (hardness) => `Tacto ${v("hardness", hardness)}, como prefieres.`,
  balanceAsked: (balance) => `Balance ${v("balance", balance)}, justo como te gusta.`,
  armFriendly: () => "Cuida el brazo: tacto blando y un balance que limita las vibraciones en el codo.",
  armUnfriendly: () => "Dura o con balance alto: no es ideal si tienes dolor de codo u hombro.",
  women: () => "Versión femenina: más ligera y fácil de mover.",
  favouriteBrand: (brand) => `De ${brand}, una de tus marcas favoritas.`,
  popular: () => "Una de las palas que más destacan las tiendas.",
  budgetRelaxed: (budget) =>
    `Hay pocas palas para un presupuesto de ${budget} €, así que se incluyen algunas opciones un poco más caras.`,
  levels: levelsEs,
  gapLevelWide: (levels, level) =>
    `pensada para ${levelsEs(levels)}, menos específica para nivel ${v("level", level)}`,
  gapLevel: (levels, level) => `pensada para ${levelsEs(levels)}; tu nivel es ${v("level", level)}`,
  gapStyle: (racketStyle, playStyle) =>
    `pala ${RACKET_STYLE_ES[racketStyle]}; tu juego es ${PLAYER_STYLE_ES[playStyle]}`,
  gapSweetSpot: (sweetSpot, shape, asked, wanted) =>
    `punto dulce ${v("sweet_spot", sweetSpot)} (${v("shape", shape)}); ` +
    (asked ? `pediste uno ${v("sweet_spot", wanted)}` : `al empezar va mejor uno ${v("sweet_spot", wanted)}`),
  gapHardness: (hardness, asked, wanted) =>
    `tacto ${v("hardness", hardness)}; ` +
    (asked ? `pediste tacto ${v("hardness", wanted)}` : `al empezar va mejor un tacto ${v("hardness", wanted)}`),
  gapBalance: (balance, asked, playStyle, wanted) =>
    `balance ${v("balance", balance)}; ` +
    (asked
      ? `pediste balance ${v("balance", wanted)}`
      : `al juego ${PLAYER_STYLE_ES[playStyle]} le va mejor un balance ${v("balance", wanted)}`),
  gapArm: (hardness, balance) =>
    `tacto ${v("hardness", hardness)} y balance ${v("balance", balance)}, con dolor de brazo`,
  gapWantsWomen: () => "modelo unisex; pediste modelos femeninos",
  gapWomenModel: () => "modelo femenino; los unisex van primero salvo que pidas modelos femeninos",
  gapBrand: (brand) => `${brand} no es una de tus marcas`,
  gapPopularity: () => "no está entre las más vendidas de las tiendas",
  inTop: (topN, position) => `Está en tu top ${topN} (#${position}).`,
  soldOut: () => "Está agotada en todas las tiendas que consultamos, así que no se puede recomendar.",
  womenExcluded: () => "Es un modelo femenino y respondiste que no a los modelos femeninos.",
  overBudget: (price, budget) =>
    `Cuesta ${comma(price)} €, por encima de tu presupuesto de ${budget} €.`,
  sameLine: (name) =>
    `Una pala de la misma línea, ${name}, ya ocupa su lugar (solo se muestra una por línea).`,
  brandCap: (brand) =>
    `Puntúa lo suficiente, pero ya hay dos palas ${brand} en tu top (añade la marca a tus favoritas para permitir más).`,
  ranks: (rank, score, topN, worst) =>
    `Queda #${rank} con tus respuestas: puntúa un ${score} % y tu top ${topN} empieza en ${worst} %.`,
};

// Racket descriptions in Spanish, built from the specs like the recommender's describe().
const DESCRIBE_ES = {
  style: { control: "orientada al control", "all-round": "polivalente", power: "orientada a la potencia" },
  shape: {
    round: "forma redonda y un punto dulce grande y tolerante",
    teardrop: "forma de lágrima que equilibra potencia y control",
    hybrid: "forma híbrida que mezcla control y potencia",
    diamond: "forma de diamante que sube el punto dulce para buscar la máxima potencia",
  },
  balance: {
    low: "Su balance bajo la hace ligera y rápida en la mano",
    medium: "Su balance medio da estabilidad sin cansar el brazo",
    high: "Su balance alto añade peso detrás de cada remate",
  },
  hardness: {
    soft: "su tacto blando da una salida de bola fácil y cuida el brazo",
    medium: "su tacto medio mezcla sensibilidad y pegada",
    hard: "su tacto duro da precisión y potencia en los golpes completos",
  },
};

const MATERIALS_ES = [
  [/\bfibre ?glass\b|\bfiber glass\b/gi, "fibra de vidrio"],
  [/\bfibre carbon\b/gi, "fibra de carbono"],
  [/\b(\d+K(?: x tend)?) carbon\b/g, "carbono $1"],
  [/\bfoam polyethylene\b/gi, "espuma de polietileno"],
  [/\bpolyethylene\b/gi, "polietileno"],
  [/\bsoft carbon\b/gi, "carbono blando"],
  [/\bcarbon\b/gi, "carbono"],
  [/\baluminium\b/gi, "aluminio"],
  [/\bgraphene\b/gi, "grafeno"],
  [/\bblack EVA\b/g, "EVA negra"],
  [/\b(?:ultra|super)soft EVA\b/g, "EVA muy blanda"],
  [/\bsoft EVA\b/g, "EVA blanda"],
  [/\bmedium EVA\b/g, "EVA media"],
  [/\bhard EVA\b/g, "EVA dura"],
  [/\band\b/g, "y"],
];

export function materialEs(text) {
  return MATERIALS_ES.reduce((out, [pattern, replacement]) => out.replace(pattern, replacement), text);
}

export function describeEs(racket) {
  const sentences = [
    `Pala ${DESCRIBE_ES.style[racket.play_style]} con ${DESCRIBE_ES.shape[racket.shape]}.`,
    `${DESCRIBE_ES.balance[racket.balance]}, y ${DESCRIBE_ES.hardness[racket.hardness]}.`,
  ];
  const materials = [];
  if (racket.core) materials.push(`núcleo de ${materialEs(racket.core)}`);
  if (racket.face) materials.push(`caras de ${materialEs(racket.face)}`);
  if (materials.length) sentences.push(`Fabricada con ${materials.join(" y ")}.`);
  sentences.push(`Pensada para ${levelsEs(racket.levels)}.`);
  if (racket.audience === "women") sentences.push("Versión femenina, normalmente algo más ligera.");
  return sentences.join(" ");
}

// ------------------------------------------------------------ current language

const TABLES = { en: EN, es: ES };

export let lang = "en";
export let t = EN;

function detect() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && TABLES[saved]) return saved;
  } catch {
    /* private mode */
  }
  const preferred = navigator.languages?.length ? navigator.languages : [navigator.language || "en"];
  for (const code of preferred) {
    const base = String(code).slice(0, 2).toLowerCase();
    if (TABLES[base]) return base;
  }
  return "en";
}

/** Switch language (saved for the next visit). Returns the language in use. */
export function setLanguage(code = detect(), { save = false } = {}) {
  lang = TABLES[code] ? code : "en";
  t = TABLES[lang];
  useMessages(lang === "es" ? MESSAGES_ES : MESSAGES_EN);
  if (save) {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* private mode */
    }
  }
  return lang;
}

/** A question in the current language: {prompt, help, options: [{key, label, hint}]}. */
export function localQuestion(q) {
  const es = lang === "es" ? QUESTIONS_ES[q.id] : null;
  if (!es) return q;
  return {
    ...q,
    prompt: es.prompt ?? q.prompt,
    help: q.help ? (es.help ?? q.help) : q.help,
    options: q.options.map((o) => {
      const [label, hint] = es.options[o.key] ?? [];
      return { ...o, label: label ?? o.label, hint: o.hint ? (hint ?? o.hint) : o.hint };
    }),
  };
}

// Where long Spanish words may break in the narrow specs table (soft hyphens).
const HYPHENATED_ES = {
  iniciación: "ini\u00adcia\u00adción",
  intermedio: "inter\u00admedio",
  competición: "compe\u00adti\u00adción",
  polivalente: "poli\u00adva\u00adlente",
};

/** A spec value (shape, sweet_spot, balance, hardness, play_style, level) to show. */
export function specValue(kind, value) {
  if (lang !== "es") return value;
  const text = v(kind, value);
  return HYPHENATED_ES[text] ?? text;
}

/** The racket's description in the current language. */
export function describe(racket) {
  return lang === "es" ? describeEs(racket) : racket.description;
}

export const _test = { QUESTIONS_ES, VALUES_ES, EN, ES, comma };
