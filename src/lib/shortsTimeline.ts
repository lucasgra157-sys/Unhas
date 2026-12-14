import {
  LoadedNailAssets,
  ProjectSettings,
  RoundConfig,
} from '../types/shorts';

export interface ScatteredStickerItem {
  stickerIndex: number;
  x: number;
  y: number;
  angle: number;
  appearDelayMs: number;
  assignedNailIdx: number | null; // 0..4 if part of the 5 target nails
  stepOrder: number; // 0..4 execution order
}

export interface SparkleParticle {
  originX: number;
  originY: number;
  angle: number;
  distance: number;
  hue: number;
  startMs: number;
  durationMs: number;
}

export interface RoundCompiledData {
  round: RoundConfig;
  startMs: number;
  endMs: number;
  durationMs: number;
  items: ScatteredStickerItem[];
  nailOrder: number[]; // order of nails 0..4
  sparkles: SparkleParticle[];
  cues: AudioCue[];
}

export interface AudioCue {
  id: string;
  timeMs: number;
  type: 'pop' | 'land' | 'success' | 'voice';
  stepIndex?: number;
  text?: string;
}

export interface CompiledTimeline {
  totalDurationMs: number;
  introStartMs: number;
  introEndMs: number;
  rounds: RoundCompiledData[];
  outroStartMs: number;
  outroEndMs: number;
  allCues: AudioCue[];
}

// Seeded PRNG so each round renders identically when scrubbed or exported
function createRng(seedStr: string) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(arr: T[], rand: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const MAX_VIDEO_DURATION_MS = 150_000; // 2 minutos e 30 segundos
export const BASE_INTRO_MS = 2000;
export const BASE_ROUND_MS = 8400;
export const BASE_OUTRO_MS = 2600;

export function estimateTotalDurationMs(
  roundCount: number,
  settings: ProjectSettings
): number {
  const scale = 1 / settings.speed;
  const intro = settings.introEnabled ? BASE_INTRO_MS * scale : 0;
  const outro = settings.outroEnabled ? BASE_OUTRO_MS * scale : 0;
  return intro + roundCount * BASE_ROUND_MS * scale + outro;
}

export function computeMaxRoundsForSettings(settings: ProjectSettings): number {
  const scale = 1 / settings.speed;
  const intro = settings.introEnabled ? BASE_INTRO_MS * scale : 0;
  const outro = settings.outroEnabled ? BASE_OUTRO_MS * scale : 0;
  const available = Math.max(0, MAX_VIDEO_DURATION_MS - intro - outro);
  return Math.max(1, Math.floor(available / (BASE_ROUND_MS * scale)));
}

export const ROUND_PHASES = {
  CARD_IN_END: 480,
  HOLD_END: 1800,
  NAIL_START: 1800,
  NAIL_STEP_MS: 850,
  NAIL_FLY_MS: 600,
  COMPLETE_START: 6050,
  FADE_START: 8000,
  DURATION: BASE_ROUND_MS,
};

export function compileShortsTimeline(
  rounds: RoundConfig[],
  assets: LoadedNailAssets,
  settings: ProjectSettings
): CompiledTimeline {
  const scale = 1 / settings.speed;
  let cursorMs = 0;

  const introStartMs = 0;
  const introDuration = settings.introEnabled ? BASE_INTRO_MS * scale : 0;
  const introEndMs = cursorMs + introDuration;
  cursorMs = introEndMs;

  const allCues: AudioCue[] = [];
  if (settings.introEnabled && settings.introTitle.trim()) {
    allCues.push({
      id: 'intro_voice',
      timeMs: 120 * scale,
      type: 'voice',
      text: settings.introTitle,
    });
  }

  const compiledRounds: RoundCompiledData[] = rounds.map((round, rIdx) => {
    const rand = createRng(`${round.id}_${round.plan.join('-')}`);
    const startMs = cursorMs;
    const durationMs = BASE_ROUND_MS * scale;
    const endMs = startMs + durationMs;
    cursorMs = endMs;

    // Build tray pool mirroring original HTML logic
    const poolIndices = assets.stickers.map((s) => s.index);
    const needCount: Record<number, number> = {};
    round.plan.forEach((stIdx) => {
      needCount[stIdx] = (needCount[stIdx] || 0) + 1;
    });
    for (const [stIdxStr, qty] of Object.entries(needCount)) {
      const stIdx = Number(stIdxStr);
      for (let q = 1; q < qty; q++) {
        poolIndices.push(stIdx);
      }
    }
    for (let q = 0; q < 10; q++) {
      poolIndices.push(poolIndices[Math.floor(rand() * poolIndices.length)]);
    }

    const shuffledPool = seededShuffle(poolIndices, rand);
    const nailOrder = seededShuffle([0, 1, 2, 3, 4], rand);

    // Match each of the 5 nails to a distinct sticker item in the tray
    const items: ScatteredStickerItem[] = shuffledPool.map((stickerIndex, k) => ({
      stickerIndex,
      x: 72 + rand() * (648 - 72),
      y: 1085 + rand() * (1235 - 1085),
      angle: -180 + rand() * 360,
      appearDelayMs: k * 14,
      assignedNailIdx: null,
      stepOrder: -1,
    }));

    const usedItems = new Set<number>();
    nailOrder.forEach((nailIdx, stepOrder) => {
      const targetSticker = round.plan[nailIdx];
      const foundPos = items.findIndex(
        (it, idx) => !usedItems.has(idx) && it.stickerIndex === targetSticker
      );
      if (foundPos !== -1) {
        usedItems.add(foundPos);
        items[foundPos].assignedNailIdx = nailIdx;
        items[foundPos].stepOrder = stepOrder;
      }
    });

    // Compute nail positions matching original D.ratio geometry
    const HH = 780;
    const HW = HH * assets.ratio;
    const HL = (720 - HW) / 2;
    const HT = 255;
    const nailsGeo = assets.nails.map((n) => ({
      x: HL + n.x * HW,
      y: HT + n.y * HH,
    }));

    const sparkles: SparkleParticle[] = [];
    const roundCues: AudioCue[] = [
      {
        id: `r${rIdx}_pop`,
        timeMs: startMs + 100 * scale,
        type: 'pop',
      },
    ];

    if (round.hookText.trim()) {
      roundCues.push({
        id: `r${rIdx}_voice_hook`,
        timeMs: startMs + 250 * scale,
        type: 'voice',
        text: round.hookText,
      });
    }

    nailOrder.forEach((nailIdx, stepOrder) => {
      const landLocalMs =
        ROUND_PHASES.NAIL_START +
        stepOrder * ROUND_PHASES.NAIL_STEP_MS +
        ROUND_PHASES.NAIL_FLY_MS;
      roundCues.push({
        id: `r${rIdx}_land_${stepOrder}`,
        timeMs: startMs + landLocalMs * scale,
        type: 'land',
        stepIndex: stepOrder,
      });

      const pos = nailsGeo[nailIdx];
      for (let i = 0; i < 8; i++) {
        sparkles.push({
          originX: pos.x,
          originY: pos.y,
          angle: rand() * Math.PI * 2,
          distance: 40 + rand() * 70,
          hue: rand() * 360,
          startMs: landLocalMs,
          durationMs: 650,
        });
      }
    });

    roundCues.push({
      id: `r${rIdx}_success`,
      timeMs: startMs + ROUND_PHASES.COMPLETE_START * scale,
      type: 'success',
    });

    // Big burst at completion
    for (let i = 0; i < 18; i++) {
      sparkles.push({
        originX: HL + HW / 2,
        originY: HT + HH * 0.45,
        angle: rand() * Math.PI * 2,
        distance: 50 + rand() * 140,
        hue: rand() * 360,
        startMs: ROUND_PHASES.COMPLETE_START,
        durationMs: 850,
      });
    }

    allCues.push(...roundCues);

    return {
      round,
      startMs,
      endMs,
      durationMs,
      items,
      nailOrder,
      sparkles,
      cues: roundCues,
    };
  });

  const outroStartMs = cursorMs;
  const outroDuration = settings.outroEnabled ? BASE_OUTRO_MS * scale : 0;
  const outroEndMs = outroStartMs + outroDuration;
  cursorMs = outroEndMs;

  if (settings.outroEnabled && settings.outroTitle.trim()) {
    allCues.push({
      id: 'outro_voice',
      timeMs: outroStartMs + 150 * scale,
      type: 'voice',
      text: settings.outroTitle,
    });
  }

  allCues.sort((a, b) => a.timeMs - b.timeMs);

  return {
    totalDurationMs: Math.max(cursorMs, 1000),
    introStartMs,
    introEndMs,
    rounds: compiledRounds,
    outroStartMs,
    outroEndMs,
    allCues,
  };
}
