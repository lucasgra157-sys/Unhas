import {
  ChallengeMode,
  ColorGroupSpec,
  LoadedNailAssets,
  LoadedSticker,
  NailColorKey,
  RawStudioData,
  RoundConfig,
  SkinTone,
} from '../types/shorts';

export const ATTACHMENT_PATH = '/assets/aistudio/estudio-de-unhas_2ac4a59b.html';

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

export const MODE_LABELS: Record<ChallengeMode, string> = {
  model: 'Mão modelo',
  count: 'Contagem de cores',
  single: 'Cor única',
};

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Falha ao carregar imagem do anexo.'));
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

    const [lightImg, tanImg, brownImg, ...stickerImages] = await Promise.all([
      loadImage(parsed.hands.light),
      loadImage(parsed.hands.tan),
      loadImage(parsed.hands.brown),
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

export function createRoundFromMode(
  assets: LoadedNailAssets,
  mode: ChallengeMode,
  skinTone: SkinTone,
  useExtendedColors: boolean,
  forcedSingleColor?: NailColorKey
): RoundConfig {
  const palette = useExtendedColors ? ALL_COLORS : CLASSIC_COLORS;
  let plan: [number, number, number, number, number];
  let colorGroups: ColorGroupSpec[] = [];
  let hookText = '';

  if (mode === 'model') {
    const indices = shuffle(assets.stickers.map((s) => s.index)).slice(0, 5);
    plan = indices as [number, number, number, number, number];
    colorGroups = deriveColorGroupsFromPlan(plan, assets.stickers);
    hookText = 'Combine igual à mão modelo!';
  } else if (mode === 'single') {
    const chosenColor = forcedSingleColor ?? pick(palette);
    const pool = shuffle(assets.byColor[chosenColor]);
    const indices = Array.from(
      { length: 5 },
      (_, j) => pool[j % pool.length].index
    );
    plan = shuffle(indices) as [number, number, number, number, number];
    colorGroups = [{ color: chosenColor, count: 5 }];
    hookText = `5 unhas da cor ${COLOR_META[chosenColor].labelPt}!`;
  } else {
    const cols = shuffle(palette);
    const pattern = pick([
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
      const pool = shuffle(assets.byColor[color]);
      return Array.from({ length: count }, (_, j) => pool[j % pool.length].index);
    });
    plan = shuffle(flatIndices) as [number, number, number, number, number];
    hookText = 'Vamos contar e pintar as unhas!';
  }

  return {
    id: `round_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    mode,
    skinTone,
    plan,
    colorGroups,
    hookText,
    completeText: 'Pronto!',
    showEducationalLabels: true,
  };
}

export function createDefaultPlaylist(
  assets: LoadedNailAssets,
  useExtendedColors = false
): RoundConfig[] {
  return [
    createRoundFromMode(assets, 'single', 'light', useExtendedColors, 'pink'),
    createRoundFromMode(assets, 'count', 'tan', useExtendedColors),
    createRoundFromMode(assets, 'model', 'brown', useExtendedColors),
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

  const modes: ChallengeMode[] = ['single', 'count', 'model'];
  const tones: SkinTone[] = ['light', 'tan', 'brown'];
  const palette = options.useExtendedColors ? ALL_COLORS : CLASSIC_COLORS;
  let singleColorCursor = 0;

  return Array.from({ length: count }, (_, idx) => {
    const mode = modes[idx % modes.length];
    const tone = tones[idx % tones.length];
    const forcedColor =
      mode === 'single'
        ? palette[singleColorCursor++ % palette.length]
        : undefined;
    return createRoundFromMode(
      assets,
      mode,
      tone,
      options.useExtendedColors,
      forcedColor
    );
  });
}
