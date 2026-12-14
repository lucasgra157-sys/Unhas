import {
  CHARACTER_HAND_LABELS,
  COLLECTION_LABELS,
  COLOR_META,
  FINISH_LABELS,
  MODE_LABELS,
} from './nailAssets';
import { CompiledTimeline } from './shortsTimeline';
import { NailColorKey, ProjectSettings, RoundConfig } from '../types/shorts';

export type SeoLanguage = 'pt-BR' | 'en' | 'es';
export type SeoNiche = 'colors-counting' | 'satisfying-asmr' | 'kids-challenge';
export type SeoTitleStyle = 'curiosity' | 'educational' | 'challenge';

export interface SeoConfig {
  language: SeoLanguage;
  niche: SeoNiche;
  titleStyle: SeoTitleStyle;
  focusKeyword: string;
}

export interface SeoCheckItem {
  label: string;
  passed: boolean;
}

export interface GeneratedSeo {
  titleOptions: string[];
  title: string;
  description: string;
  hashtags: string;
  tags: string[];
  thumbnailText: string[];
  checks: SeoCheckItem[];
}

const COLOR_LABELS_EN: Record<NailColorKey, string> = {
  red: 'Red',
  orange: 'Orange',
  yellow: 'Yellow',
  blue: 'Blue',
  green: 'Green',
  pink: 'Pink',
  purple: 'Purple',
  teal: 'Teal',
};

const COLOR_LABELS_ES: Record<NailColorKey, string> = {
  red: 'Rojo',
  orange: 'Naranja',
  yellow: 'Amarillo',
  blue: 'Azul',
  green: 'Verde',
  pink: 'Rosa',
  purple: 'Morado',
  teal: 'Turquesa',
};

function formatChapterTimestamp(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getUniqueColorsFromRounds(rounds: RoundConfig[]): NailColorKey[] {
  const set = new Set<NailColorKey>();
  rounds.forEach((r) => {
    r.colorGroups.forEach((g) => set.add(g.color));
  });
  return Array.from(set);
}

function fitTagsWithin500(candidates: string[]): string[] {
  const unique: string[] = [];
  const seen = new Set<string>();
  let totalLen = 0;

  for (const raw of candidates) {
    const clean = raw.trim().toLowerCase();
    if (!clean || seen.has(clean)) continue;
    const addedLen = clean.length + (unique.length > 0 ? 2 : 0);
    if (totalLen + addedLen > 495) continue;
    seen.add(clean);
    unique.push(clean);
    totalLen += addedLen;
  }
  return unique;
}

export function generateVideoSeo(params: {
  config: SeoConfig;
  rounds: RoundConfig[];
  timeline: CompiledTimeline;
  settings: ProjectSettings;
}): GeneratedSeo {
  const { config, rounds, timeline, settings } = params;
  const colors = getUniqueColorsFromRounds(rounds);
  const collectionsUsed = Array.from(
    new Set(rounds.map((r) => COLLECTION_LABELS[r.collection]))
  );
  const finishesUsed = Array.from(
    new Set(rounds.map((r) => FINISH_LABELS[r.nailFinish]))
  );
  const handsUsed = Array.from(
    new Set(rounds.map((r) => CHARACTER_HAND_LABELS[r.characterHand]))
  );
  const durationSec = Math.round(timeline.totalDurationMs / 1000);
  const isShort60 = durationSec <= 60;
  const keyword = config.focusKeyword.trim() || 'unhas divertidas infantil';
  const channel = settings.channelName.trim() || '@CanalKids';
  const count = rounds.length;

  const colorNamesPt = colors.map((c) => COLOR_META[c].labelPt);
  const colorNamesEn = colors.map((c) => COLOR_LABELS_EN[c]);
  const colorNamesEs = colors.map((c) => COLOR_LABELS_ES[c]);

  const topColorPt = colorNamesPt[0] ?? 'Rosa';
  const topColorEn = colorNamesEn[0] ?? 'Pink';
  const topColorEs = colorNamesEs[0] ?? 'Rosa';

  let titleOptions: string[] = [];
  let description = '';
  let hashtags = '';
  let tagCandidates: string[] = [];
  let thumbnailText: string[] = [];

  if (config.language === 'pt-BR') {
    if (config.titleStyle === 'curiosity') {
      titleOptions = [
        `Você Consegue Acertar as ${count} Unhas? 🎨 ${keyword}`,
        `Qual Cor Venceu? Desafio das Unhas ${topColorPt} e ${colorNamesPt[1] ?? 'Azul'}!`,
        `${count} Desafios de Unhas (${collectionsUsed[0] ?? 'Cores'}) — Quantas Você Acertou?`,
      ];
    } else if (config.titleStyle === 'educational') {
      titleOptions = [
        `Aprender as Cores e Contar até 5 · ${keyword}`,
        `Aprenda ${colorNamesPt.slice(0, 3).join(', ')} Brincando no Estúdio de Unhas!`,
        `Cores e Números para Crianças: ${count} Rodadas Divertidas`,
      ];
    } else {
      titleOptions = [
        `Desafio das Unhas Kids (${count} Níveis) · ${keyword}`,
        `Arco-íris vs Duelo de Looks! Estúdio de Unhas Infantil`,
        `Super Desafio de ${count} Rodadas Pintando as Unhas!`,
      ];
    }

    const chapters: string[] = [];
    if (settings.introEnabled) {
      chapters.push(`${formatChapterTimestamp(timeline.introStartMs)} Abertura — ${settings.introTitle}`);
    }
    timeline.rounds.forEach((r, idx) => {
      const colSummary = r.round.colorGroups
        .map((g) => `${g.count}× ${COLOR_META[g.color].labelPt}`)
        .join(', ');
      chapters.push(
        `${formatChapterTimestamp(r.startMs)} Rodada ${idx + 1}: ${MODE_LABELS[r.round.mode]} · ${COLLECTION_LABELS[r.round.collection]} (${colSummary})`
      );
    });
    if (settings.outroEnabled) {
      chapters.push(`${formatChapterTimestamp(timeline.outroStartMs)} Qual cor você preferiu?`);
    }

    description = [
      `Divirta-se com ${count} rodadas de ${keyword} no ${channel}!`,
      `Neste vídeo infantil educativo, exploramos ${collectionsUsed.join(', ')} com acabamentos ${finishesUsed.slice(0, 3).join(', ')} e cores (${colorNamesPt.join(', ')}).`,
      '',
      'Capítulos do vídeo:',
      ...chapters,
      '',
      `Comente qual combinação de unhas foi a sua favorita e inscreva-se no canal ${channel} para mais vídeos de cores e desafios!`,
    ].join('\n');

    hashtags = [
      isShort60 ? '#shorts' : '#youtubeshorts',
      '#educacaoinfantil',
      '#aprenderascores',
      '#desafiodasunhas',
      '#canalkids',
      config.niche === 'satisfying-asmr' ? '#asmrinfantil' : '#brincandoeaprendendo',
    ].join(' ');

    tagCandidates = [
      keyword,
      'aprender as cores',
      'vídeo infantil educativo',
      'estúdio de unhas kids',
      'contar de 1 a 5',
      'desafio das cores para crianças',
      'jogos de unhas infantil',
      isShort60 ? 'shorts infantil' : 'compilação infantil',
      ...collectionsUsed.map((c) => `unhas ${c.toLowerCase()}`),
      ...finishesUsed.slice(0, 3).map((f) => `unhas ${f.toLowerCase()}`),
      ...handsUsed.slice(0, 2).map((h) => h.toLowerCase()),
      ...colorNamesPt.map((c) => `cor ${c.toLowerCase()}`),
      channel.replace('@', ''),
    ];

    thumbnailText = [
      `QUANTAS CORES?`,
      `${count} DESAFIOS!`,
    ];
  } else if (config.language === 'en') {
    if (config.titleStyle === 'curiosity') {
      titleOptions = [
        `Can You Match All ${count} Nail Challenges? 🎨 ${keyword}`,
        `Which Color Wins? ${topColorEn} & ${colorNamesEn[1] ?? 'Blue'} Nail Studio!`,
        `${count} Colorful Nail Puzzles for Kids — How Many Did You Guess?`,
      ];
    } else if (config.titleStyle === 'educational') {
      titleOptions = [
        `Learn Colors & Counting 1 to 5 · ${keyword}`,
        `Learn ${colorNamesEn.slice(0, 3).join(', ')} with Fun Nail Stickers!`,
        `Colors & Numbers for Kids: ${count} Fun Rounds`,
      ];
    } else {
      titleOptions = [
        `Kids Nail Studio Challenge (${count} Levels) · ${keyword}`,
        `Model Hand vs Color Counting! Fun Kids Nail Game`,
        `Super ${count}-Round Nail Sticker Challenge for Kids!`,
      ];
    }

    const chapters: string[] = [];
    if (settings.introEnabled) {
      chapters.push(`${formatChapterTimestamp(timeline.introStartMs)} Intro`);
    }
    timeline.rounds.forEach((r, idx) => {
      const colSummary = r.round.colorGroups
        .map((g) => `${g.count}x ${COLOR_LABELS_EN[g.color]}`)
        .join(', ');
      chapters.push(
        `${formatChapterTimestamp(r.startMs)} Round ${idx + 1}: ${colSummary}`
      );
    });

    description = [
      `Play along with ${count} rounds of ${keyword} on ${channel}!`,
      `Kids learn counting 1 to 5, visual matching, and color recognition (${colorNamesEn.join(', ')}) in a bright, relaxing nail studio challenge.`,
      '',
      'Chapters:',
      ...chapters,
      '',
      `Comment your favorite color and subscribe to ${channel} for more kids learning videos!`,
    ].join('\n');

    hashtags = [
      isShort60 ? '#shorts' : '#youtubeshorts',
      '#learncolors',
      '#kidslearning',
      '#nailstudio',
      '#countingforkids',
    ].join(' ');

    tagCandidates = [
      keyword,
      'learn colors for kids',
      'counting 1 to 5',
      'kids nail studio',
      'color matching game',
      'toddler learning video',
      isShort60 ? 'kids shorts' : 'kids compilation',
      ...colorNamesEn.map((c) => `${c.toLowerCase()} color`),
      channel.replace('@', ''),
    ];

    thumbnailText = [
      `GUESS THE COLORS!`,
      `${count} LEVELS!`,
    ];
  } else {
    if (config.titleStyle === 'curiosity') {
      titleOptions = [
        `¿Puedes Adivinar los ${count} Retos de Uñas? 🎨 ${keyword}`,
        `¿Qué Color Gana? Uñas ${topColorEs} y ${colorNamesEs[1] ?? 'Azul'} para Niños`,
        `${count} Desafíos de Uñas de Colores — ¿Cuántos Acertaste?`,
      ];
    } else if (config.titleStyle === 'educational') {
      titleOptions = [
        `Aprender los Colores y Contar del 1 al 5 · ${keyword}`,
        `Aprende ${colorNamesEs.slice(0, 3).join(', ')} Jugando en el Salón de Uñas`,
        `Colores y Números para Niños: ${count} Rondas Divertidas`,
      ];
    } else {
      titleOptions = [
        `Reto del Salón de Uñas Kids (${count} Niveles) · ${keyword}`,
        `Mano Modelo vs Conteo de Colores para Niños`,
        `¡Súper Reto de ${count} Rondas Decorando Uñas!`,
      ];
    }

    const chapters: string[] = [];
    if (settings.introEnabled) {
      chapters.push(`${formatChapterTimestamp(timeline.introStartMs)} Inicio`);
    }
    timeline.rounds.forEach((r, idx) => {
      const colSummary = r.round.colorGroups
        .map((g) => `${g.count}x ${COLOR_LABELS_ES[g.color]}`)
        .join(', ');
      chapters.push(
        `${formatChapterTimestamp(r.startMs)} Ronda ${idx + 1}: ${colSummary}`
      );
    });

    description = [
      `¡Diviértete con ${count} rondas de ${keyword} en ${channel}!`,
      `Un video educativo infantil para practicar los números del 1 al 5 y los colores: ${colorNamesEs.join(', ')}.`,
      '',
      'Capítulos:',
      ...chapters,
      '',
      `¡Comenta tu color favorito y suscríbete a ${channel}!`,
    ].join('\n');

    hashtags = [
      isShort60 ? '#shorts' : '#youtubeshorts',
      '#aprenderloscolores',
      '#videosparaniños',
      '#salondeuñas',
      '#educacioninfantil',
    ].join(' ');

    tagCandidates = [
      keyword,
      'aprender los colores',
      'contar del 1 al 5',
      'videos educativos para niños',
      'salón de uñas infantil',
      ...colorNamesEs.map((c) => `color ${c.toLowerCase()}`),
      channel.replace('@', ''),
    ];

    thumbnailText = [
      `¿CUÁNTOS COLORES?`,
      `${count} RETOS!`,
    ];
  }

  const chosenTitle = titleOptions[0];
  const tags = fitTagsWithin500(tagCandidates);

  const checks: SeoCheckItem[] = computeSeoChecks({
    title: chosenTitle,
    description,
    tags,
    focusKeyword: keyword,
    durationSec,
  });

  return {
    titleOptions,
    title: chosenTitle,
    description,
    hashtags,
    tags,
    thumbnailText,
    checks,
  };
}

export function computeSeoChecks(params: {
  title: string;
  description: string;
  tags: string[];
  focusKeyword: string;
  durationSec: number;
}): SeoCheckItem[] {
  const { title, description, tags, focusKeyword, durationSec } = params;
  const kw = focusKeyword.trim().toLowerCase();
  const tagsStr = tags.join(', ');

  return [
    {
      label: 'Título legível no celular (até 65 caracteres)',
      passed: title.trim().length > 0 && title.trim().length <= 65,
    },
    {
      label: 'Palavra-chave principal no título ou descrição',
      passed:
        !kw ||
        title.toLowerCase().includes(kw) ||
        description.toLowerCase().includes(kw),
    },
    {
      label: 'Capítulos com minutagem na descrição',
      passed: description.includes('00:00'),
    },
    {
      label: 'Tags dentro do limite de 500 caracteres do YouTube',
      passed: tags.length >= 5 && tagsStr.length <= 500,
    },
    {
      label: 'Duração dentro do limite de 2m30s (150s)',
      passed: durationSec <= 150,
    },
  ];
}
