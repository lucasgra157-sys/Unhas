import { buildSeasonalCollection } from './collectionGenerator';
import {
  BackdropTheme,
  ChallengeMode,
  CharacterHand,
  ColorGroupSpec,
  LoadedNailAssets,
  LoadedSticker,
  NailColorKey,
  NailFinish,
  NailShape,
  RawStudioData,
  RoundConfig,
  SkinTone,
  StickerCollection,
} from '../types/shorts';

export const ATTACHMENT_PATH = '/assets/aistudio/estudio-de-unhas_2ac4a59b.html';

export const REAL_BACKDROP_PATHS: Partial<Record<BackdropTheme, string>> = {
  salon: '/src/assets/images/backdrop_salon_916_1797264180339.jpg',
  vanity: '/src/assets/images/backdrop_vanity_916_1797264181903.jpg',
  beach: '/src/assets/images/backdrop_beach_916_1797264181379.jpg',
  christmas: '/src/assets/images/backdrop_christmas_916_1797264182060.jpg',
};

export const COLOR_META: Record<
  NailColorKey,
  { hex: string; labelPt: string; softBg: string }
> = {
  red: { hex: '#ee2d31', labelPt: 'Vermelho', softBg: '#fee2e2' },
  orange: { hex: '#f58426', labelPt: 'Laranja', softBg: '#ffedd5' },
  yellow: { hex: '#fcdc2d', labelPt: 'Amarelo', softBg: '#fef9c3' },
  blue: { hex: '#3b7cbc', labelPt: 'Azul', softBg: '#dbeafe' },
  green: { hex: '#67b64e', labelPt: 'Verde', softBg: '#dcfce7' },
  pink: { hex: '#f48bb4', labelPt: 'Rosa', softBg: '#fce7f3' },
  purple: { hex: '#9b5de5', labelPt: 'Roxo', softBg: '#f3e8ff' },
  teal: { hex: '#14b8a6', labelPt: 'Turquesa', softBg: '#ccfbf1' },
};

export const CLASSIC_COLORS: NailColorKey[] = [
  'red',
  'orange',
  'yellow',
  'blue',
  'green',
  'pink',
];

export const ALL_COLORS: NailColorKey[] = [
  'red',
  'orange',
  'yellow',
  'blue',
  'green',
  'pink',
  'purple',
  'teal',
];

export const SKIN_TONE_LABELS: Record<SkinTone, string> = {
  light: 'Clara',
  tan: 'Morena',
  brown: 'Escura',
};

export const CHARACTER_HAND_LABELS: Record<CharacterHand, string> = {
  standard: 'Mão Clássica',
  princess: 'Princesa com Anel',
  mermaid: 'Sereia com Escamas',
  kitty: 'Patinha de Gatinha',
  baby: 'Mãozinha de Bebê',
  'two-hands': 'Duas Mãos (10 unhas)',
};

export const FINISH_LABELS: Record<NailFinish, string> = {
  classic: 'Liso Clássico',
  glitter: 'Glitter Brilhante',
  metallic: 'Metálico Espelhado',
  gradient: 'Degradê Suave',
  french: 'Francesinha Colorida',
  holographic: 'Holográfico',
  neon: 'Neon Brilha no Escuro',
};

export const SHAPE_LABELS: Record<NailShape, string> = {
  original: 'Original',
  almond: 'Amendoada',
  stiletto: 'Stiletto Fofa',
  ballerina: 'Bailarina',
  giant: 'Gigante Cômica',
};

export const COLLECTION_LABELS: Record<StickerCollection, string> = {
  original: 'Clássica',
  natal: 'Natal',
  oceano: 'Fundo do Mar',
  doces: 'Doces',
  animais: 'Animais',
  frutas: 'Frutas',
  espaco: 'Espaço',
  escola: 'Volta às Aulas',
};

export const MODE_LABELS: Record<ChallengeMode, string> = {
  model: 'Mão modelo',
  count: 'Contagem de cores',
  single: 'Cor única',
  memory: 'Memória',
  'find-wrong': 'Ache a unha errada',
  rainbow: 'Arco-íris educativo',
  mystery: 'Mistério surpresa',
  'look-duel': 'Duelo de looks',
};

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Falha ao carregar imagem.'));
    img.src = src;
  });
}

function loadOptionalImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

let cachedAssetsPromise: Promise<LoadedNailAssets> | null = null;

export async function loadNailStudioAssets(): Promise<LoadedNailAssets> {
  if (cachedAssetsPromise) return cachedAssetsPromise;

  cachedAssetsPromise = (async () => {
    const res = await fetch(ATTACHMENT_PATH);
    if (!res.ok) {
      throw new Error(`Erro ao carregar ${ATTACHMENT_PATH} (${res.status})`);
    }
    const html = await res.text();
    const startMarker = 'const D=';
    const endMarker = ',$=id=>';
    const startIdx = html.indexOf(startMarker);
    const endIdx = html.indexOf(endMarker, startIdx);

    if (startIdx === -1 || endIdx === -1) {
      throw new Error('Estrutura de dados D não encontrada no HTML em anexo.');
    }

    const rawJson = html.slice(startIdx + startMarker.length, endIdx);
    const parsed = JSON.parse(rawJson) as RawStudioData;

    const [
      lightImg,
      tanImg,
      brownImg,
      salonImg,
      vanityImg,
      beachImg,
      christmasImg,
      ...stickerImages
    ] = await Promise.all([
      loadImage(parsed.hands.light),
      loadImage(parsed.hands.tan),
      loadImage(parsed.hands.brown),
      loadOptionalImage(REAL_BACKDROP_PATHS.salon!),
      loadOptionalImage(REAL_BACKDROP_PATHS.vanity!),
      loadOptionalImage(REAL_BACKDROP_PATHS.beach!),
      loadOptionalImage(REAL_BACKDROP_PATHS.christmas!),
      ...parsed.st.map((item) => loadImage(item.src)),
    ]);

    const byColor: Record<NailColorKey, LoadedSticker[]> = {
      red: [],
      orange: [],
      yellow: [],
      blue: [],
      green: [],
      pink: [],
      purple: [],
      teal: [],
    };

    const stickers: LoadedSticker[] = parsed.st.map((item, index) => {
      const entry: LoadedSticker = {
        index,
        color: item.c,
        src: item.src,
        image: stickerImages[index],
      };
      if (byColor[item.c]) {
        byColor[item.c].push(entry);
      }
      return entry;
    });

    const seasonalKeys: Exclude<StickerCollection, 'original'>[] = [
      'natal',
      'oceano',
      'doces',
      'animais',
      'frutas',
      'espaco',
      'escola',
    ];
    const seasonalResults = await Promise.all(
      seasonalKeys.map((k) => buildSeasonalCollection(k))
    );

    const collections: Record<StickerCollection, LoadedSticker[]> = {
      original: stickers,
      natal: seasonalResults[0].list,
      oceano: seasonalResults[1].list,
      doces: seasonalResults[2].list,
      animais: seasonalResults[3].list,
      frutas: seasonalResults[4].list,
      espaco: seasonalResults[5].list,
      escola: seasonalResults[6].list,
    };

    const collectionsByColor: Record<
      StickerCollection,
      Record<NailColorKey, LoadedSticker[]>
    > = {
      original: byColor,
      natal: seasonalResults[0].byColor,
      oceano: seasonalResults[1].byColor,
      doces: seasonalResults[2].byColor,
      animais: seasonalResults[3].byColor,
      frutas: seasonalResults[4].byColor,
      espaco: seasonalResults[5].byColor,
      escola: seasonalResults[6].byColor,
    };

    const backdrops: Partial<Record<BackdropTheme, HTMLImageElement>> = {};
    if (salonImg) backdrops.salon = salonImg;
    if (vanityImg) backdrops.vanity = vanityImg;
    if (beachImg) backdrops.beach = beachImg;
    if (christmasImg) backdrops.christmas = christmasImg;

    return {
      ratio: parsed.ratio,
      nails: parsed.nails,
      hands: {
        light: lightImg,
        tan: tanImg,
        brown: brownImg,
      },
      handSrcs: {
        light: parsed.hands.light,
        tan: parsed.hands.tan,
        brown: parsed.hands.brown,
      },
      stickers,
      byColor,
      collections,
      collectionsByColor,
      backdrops,
    };
  })();

  return cachedAssetsPromise;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function deriveColorGroupsFromPlan(
  plan: number[],
  stickers: LoadedSticker[]
): ColorGroupSpec[] {
  const map = new Map<NailColorKey, number>();
  for (const idx of plan) {
    const st = stickers[idx];
    if (!st) continue;
    map.set(st.color, (map.get(st.color) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([color, count]) => ({ color, count }));
}

export interface CreateRoundOptions {
  characterHand?: CharacterHand;
  nailFinish?: NailFinish;
  nailShape?: NailShape;
  collection?: StickerCollection;
  forcedSingleColor?: NailColorKey;
}

export function createRoundFromMode(
  assets: LoadedNailAssets,
  mode: ChallengeMode,
  skinTone: SkinTone,
  useExtendedColors: boolean,
  options?: CreateRoundOptions | NailColorKey
): RoundConfig {
  const opts: CreateRoundOptions =
    typeof options === 'string'
      ? { forcedSingleColor: options }
      : options ?? {};

  const characterHand: CharacterHand = opts.characterHand ?? 'standard';
  const nailFinish: NailFinish = opts.nailFinish ?? 'classic';
  const nailShape: NailShape = opts.nailShape ?? 'original';
  const collection: StickerCollection = opts.collection ?? 'original';

  const stickerPool = assets.collections[collection];
  const colorMap = assets.collectionsByColor[collection];
  const nailCount = characterHand === 'two-hands' ? 10 : 5;

  const palette = useExtendedColors ? ALL_COLORS : CLASSIC_COLORS;
  let plan: number[] = [];
  let colorGroups: ColorGroupSpec[] = [];
  let hookText = '';
  let completeText = 'Pronto!';
  let wrongSwap: RoundConfig['wrongSwap'];
  let duelConfig: RoundConfig['duelConfig'];

  if (mode === 'model' || mode === 'memory' || mode === 'find-wrong') {
    const indices = shuffle(stickerPool.map((s) => s.index));
    plan = Array.from({ length: nailCount }, (_, j) => indices[j % indices.length]);
    colorGroups = deriveColorGroupsFromPlan(plan, stickerPool);

    if (mode === 'memory') {
      hookText = 'Memorize as 5 cores antes de sumir!';
      completeText = 'Memória Top!';
    } else if (mode === 'find-wrong') {
      const targetNail = Math.floor(Math.random() * nailCount);
      const rightIdx = plan[targetNail];
      const rightColor = stickerPool[rightIdx]?.color;
      const diffColorPool = stickerPool.filter((s) => s.color !== rightColor);
      const wrongSticker =
        diffColorPool.length > 0 ? pick(diffColorPool) : stickerPool[(rightIdx + 1) % stickerPool.length];
      wrongSwap = {
        nailIdx: targetNail,
        wrongStickerIdx: wrongSticker.index,
      };
      hookText = 'Qual unha está errada?';
      completeText = 'Corrigido!';
    } else {
      hookText =
        nailCount === 10
          ? 'Combine as 10 unhas igual ao modelo!'
          : 'Combine igual à mão modelo!';
    }
  } else if (mode === 'rainbow') {
    const spectrum: NailColorKey[] =
      nailCount === 10
        ? [
            'red',
            'orange',
            'yellow',
            'green',
            'blue',
            'red',
            'orange',
            'yellow',
            'green',
            'purple',
          ]
        : ['red', 'orange', 'yellow', 'green', 'blue'];
    plan = spectrum.map((c) => {
      const candidates = colorMap[c];
      return (candidates.length > 0 ? pick(candidates) : stickerPool[0]).index;
    });
    colorGroups = deriveColorGroupsFromPlan(plan, stickerPool);
    hookText = 'Arco-íris das Unhas: aprenda as cores!';
    completeText = 'Arco-íris!';
  } else if (mode === 'mystery') {
    const indices = shuffle(stickerPool.map((s) => s.index));
    plan = Array.from({ length: nailCount }, (_, j) => indices[j % indices.length]);
    colorGroups = deriveColorGroupsFromPlan(plan, stickerPool);
    hookText = 'O que tem na caixa surpresa?';
    completeText = 'Surpresa!';
  } else if (mode === 'look-duel') {
    const colA = opts.forcedSingleColor ?? pick(palette);
    const colB = pick(palette.filter((c) => c !== colA));
    const poolA = shuffle(colorMap[colA]);
    const poolB = shuffle(colorMap[colB]);

    plan = Array.from(
      { length: nailCount },
      (_, j) => poolA[j % poolA.length].index
    );
    const altPlan = Array.from(
      { length: nailCount },
      (_, j) => poolB[j % poolB.length].index
    );

    const finishB: NailFinish =
      nailFinish === 'glitter'
        ? 'neon'
        : nailFinish === 'neon'
          ? 'holographic'
          : 'glitter';

    duelConfig = {
      labelA: `${COLOR_META[colA].labelPt}`,
      labelB: `${COLOR_META[colB].labelPt}`,
      altFinish: finishB,
      altPlan,
      winner: 'A',
    };
    colorGroups = [{ color: colA, count: nailCount }];
    hookText = `Duelo: ${COLOR_META[colA].labelPt} vs ${COLOR_META[colB].labelPt}!`;
    completeText = `${COLOR_META[colA].labelPt} venceu!`;
  } else if (mode === 'single') {
    const chosenColor = opts.forcedSingleColor ?? pick(palette);
    const pool = shuffle(colorMap[chosenColor]);
    const indices = Array.from(
      { length: nailCount },
      (_, j) => pool[j % pool.length].index
    );
    plan = shuffle(indices);
    colorGroups = [{ color: chosenColor, count: nailCount }];
    hookText = `${nailCount} unhas da cor ${COLOR_META[chosenColor].labelPt}!`;
  } else {
    const cols = shuffle(palette);
    const pattern =
      nailCount === 10
        ? pick([
            [4, 3, 3],
            [5, 3, 2],
            [4, 4, 2],
          ])
        : pick([
            [3, 1, 1],
            [2, 2, 1],
            [4, 1],
            [3, 2],
          ]);
    colorGroups = pattern.map((count, j) => ({
      color: cols[j],
      count,
    }));
    const flatIndices = colorGroups.flatMap(({ color, count }) => {
      const pool = shuffle(colorMap[color]);
      return Array.from({ length: count }, (_, j) => pool[j % pool.length].index);
    });
    plan = shuffle(flatIndices);
    hookText = 'Vamos contar e pintar as unhas!';
  }

  return {
    id: `round_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    mode,
    skinTone,
    characterHand,
    nailFinish,
    nailShape,
    collection,
    plan,
    wrongSwap,
    duelConfig,
    colorGroups,
    hookText,
    completeText,
    showEducationalLabels: true,
  };
}

export function createDefaultPlaylist(
  assets: LoadedNailAssets,
  useExtendedColors = false
): RoundConfig[] {
  return [
    createRoundFromMode(assets, 'single', 'light', useExtendedColors, {
      forcedSingleColor: 'pink',
      nailFinish: 'glitter',
      characterHand: 'princess',
      nailShape: 'almond',
      collection: 'original',
    }),
    createRoundFromMode(assets, 'rainbow', 'tan', useExtendedColors, {
      nailFinish: 'holographic',
      characterHand: 'mermaid',
      nailShape: 'original',
      collection: 'oceano',
    }),
    createRoundFromMode(assets, 'find-wrong', 'brown', useExtendedColors, {
      nailFinish: 'neon',
      characterHand: 'standard',
      nailShape: 'stiletto',
      collection: 'natal',
    }),
  ];
}

export function createSequenceForDuration(
  assets: LoadedNailAssets,
  targetDurationMs: number,
  options: {
    speed: 1 | 1.25 | 1.5;
    introEnabled: boolean;
    outroEnabled: boolean;
    useExtendedColors: boolean;
  }
): RoundConfig[] {
  const scale = 1 / options.speed;
  const introMs = options.introEnabled ? 2000 * scale : 0;
  const outroMs = options.outroEnabled ? 2600 * scale : 0;
  const roundMs = 8400 * scale;
  const cappedTarget = Math.min(150_000, targetDurationMs);
  const count = Math.max(
    1,
    Math.floor(Math.max(roundMs, cappedTarget - introMs - outroMs) / roundMs)
  );

  const modes: ChallengeMode[] = [
    'single',
    'count',
    'model',
    'memory',
    'find-wrong',
    'rainbow',
    'mystery',
    'look-duel',
  ];
  const tones: SkinTone[] = ['light', 'tan', 'brown'];
  const hands: CharacterHand[] = [
    'standard',
    'princess',
    'mermaid',
    'kitty',
    'baby',
    'standard',
  ];
  const finishes: NailFinish[] = [
    'classic',
    'glitter',
    'metallic',
    'gradient',
    'french',
    'holographic',
    'neon',
  ];
  const shapes: NailShape[] = ['original', 'almond', 'stiletto', 'ballerina', 'original'];
  const collections: StickerCollection[] = [
    'original',
    'natal',
    'oceano',
    'doces',
    'animais',
    'frutas',
    'espaco',
    'escola',
  ];

  const palette = options.useExtendedColors ? ALL_COLORS : CLASSIC_COLORS;
  let singleColorCursor = 0;

  return Array.from({ length: count }, (_, idx) => {
    const mode = modes[idx % modes.length];
    const tone = tones[idx % tones.length];
    const forcedColor =
      mode === 'single'
        ? palette[singleColorCursor++ % palette.length]
        : undefined;
    return createRoundFromMode(assets, mode, tone, options.useExtendedColors, {
      forcedSingleColor: forcedColor,
      characterHand: hands[idx % hands.length],
      nailFinish: finishes[idx % finishes.length],
      nailShape: shapes[idx % shapes.length],
      collection: collections[idx % collections.length],
    });
  });
}
