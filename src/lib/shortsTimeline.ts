import {
  CharacterHand,
  LoadedNailAssets,
  NailSlot,
  ProjectSettings,
  RoundConfig,
} from '../types/shorts';

export const STAGE_W = 720;
export const STAGE_H = 1280;
export const NAIL_SCALE_K = 1.2;

export interface HandNailGeometry {
  x: number;
  y: number;
  w: number;
  h: number;
  a: number;
}

export interface HandLayoutSpec {
  hands: {
    x: number;
    y: number;
    w: number;
    h: number;
    flipX?: boolean;
  }[];
  nails: HandNailGeometry[];
  avgW: number;
  avgH: number;
}

// Kitty paw normalized nail coordinates (matching 5 cute kitty claws)
const KITTY_NAILS: NailSlot[] = [
  { x: 0.14, y: 0.34, l: 0.052, w: 0.032, a: 55 },
  { x: 0.31, y: 0.16, l: 0.056, w: 0.035, a: 80 },
  { x: 0.50, y: 0.11, l: 0.058, w: 0.036, a: 90 },
  { x: 0.69, y: 0.16, l: 0.056, w: 0.035, a: 100 },
  { x: 0.86, y: 0.34, l: 0.052, w: 0.032, a: -55 },
];

export function computeHandLayout(
  characterHand: CharacterHand,
  ratio: number,
  baseNails: NailSlot[]
): HandLayoutSpec {
  if (characterHand === 'two-hands') {
    const HH = 560;
    const HW = HH * ratio;
    const HT = 385;
    const leftX = 360 - HW - 18;
    const rightX = 360 + 18;

    const leftNails: HandNailGeometry[] = baseNails.map((n) => ({
      x: leftX + n.x * HW,
      y: HT + n.y * HH,
      w: n.l * HH * NAIL_SCALE_K,
      h: n.w * HH * NAIL_SCALE_K,
      a: n.a,
    }));

    // Mirrored right hand nails
    const rightNails: HandNailGeometry[] = baseNails.map((n) => ({
      x: rightX + (1 - n.x) * HW,
      y: HT + n.y * HH,
      w: n.l * HH * NAIL_SCALE_K,
      h: n.w * HH * NAIL_SCALE_K,
      a: -n.a,
    }));

    const nails = [...leftNails, ...rightNails];
    const avgW = nails.reduce((s, q) => s + q.w, 0) / nails.length;
    const avgH = nails.reduce((s, q) => s + q.h, 0) / nails.length;

    return {
      hands: [
        { x: leftX, y: HT, w: HW, h: HH, flipX: false },
        { x: rightX, y: HT, w: HW, h: HH, flipX: true },
      ],
      nails,
      avgW,
      avgH,
    };
  }

  if (characterHand === 'kitty') {
    const HH = 640;
    const HW = 470;
    const HL = (STAGE_W - HW) / 2;
    const HT = 320;
    const nails = KITTY_NAILS.map((n) => ({
      x: HL + n.x * HW,
      y: HT + n.y * HH,
      w: n.l * HH * 1.35,
      h: n.w * HH * 1.35,
      a: n.a,
    }));
    const avgW = nails.reduce((s, q) => s + q.w, 0) / nails.length;
    const avgH = nails.reduce((s, q) => s + q.h, 0) / nails.length;

    return {
      hands: [{ x: HL, y: HT, w: HW, h: HH }],
      nails,
      avgW,
      avgH,
    };
  }

  const isBaby = characterHand === 'baby';
  const HH = isBaby ? 690 : 780;
  const HW = HH * ratio * (isBaby ? 1.14 : 1);
  const HL = (STAGE_W - HW) / 2;
  const HT = isBaby ? 315 : 255;

  const nails = baseNails.map((n) => ({
    x: HL + n.x * HW,
    y: HT + n.y * HH,
    w: n.l * HH * NAIL_SCALE_K * (isBaby ? 1.05 : 1),
    h: n.w * HH * NAIL_SCALE_K * (isBaby ? 1.12 : 1),
    a: n.a,
  }));

  const avgW = nails.reduce((s, q) => s + q.w, 0) / nails.length;
  const avgH = nails.reduce((s, q) => s + q.h, 0) / nails.length;

  return {
    hands: [{ x: HL, y: HT, w: HW, h: HH }],
    nails,
    avgW,
    avgH,
  };
}

export interface ScatteredStickerItem {
  stickerIndex: number;
  x: number;
  y: number;
  angle: number;
  appearDelayMs: number;
  assignedNailIdx: number | null;
  stepOrder: number;
  isWrongReplacement?: boolean;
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

export interface AudioCue {
  id: string;
  timeMs: number;
  type: 'pop' | 'land' | 'success' | 'voice';
  stepIndex?: number;
  text?: string;
}

export interface RoundCompiledData {
  round: RoundConfig;
  startMs: number;
  endMs: number;
  durationMs: number;
  layout: HandLayoutSpec;
  items: ScatteredStickerItem[];
  nailOrder: number[];
  stepDurationMs: number;
  flyDurationMs: number;
  wrongCheckStartMs: number | null;
  wrongFixStartMs: number | null;
  sparkles: SparkleParticle[];
  cues: AudioCue[];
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

export const MAX_VIDEO_DURATION_MS = 150_000;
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
    const rand = createRng(
      `${round.id}_${round.collection}_${round.characterHand}_${round.plan.join('-')}`
    );
    const startMs = cursorMs;
    const durationMs = BASE_ROUND_MS * scale;
    const endMs = startMs + durationMs;
    cursorMs = endMs;

    const layout = computeHandLayout(
      round.characterHand,
      assets.ratio,
      assets.nails
    );
    const nailCount = layout.nails.length;
    const stickerPool = assets.collections[round.collection];

    // Effective initial plan (swap 1 wrong nail when mode === 'find-wrong')
    const initialPlan = [...round.plan];
    if (round.mode === 'find-wrong' && round.wrongSwap) {
      const targetIdx = round.wrongSwap.nailIdx % nailCount;
      initialPlan[targetIdx] = round.wrongSwap.wrongStickerIdx;
    }

    // Build tray pool
    const poolIndices = stickerPool.map((s) => s.index);
    const needCount: Record<number, number> = {};
    for (let n = 0; n < nailCount; n++) {
      const stIdx = initialPlan[n % initialPlan.length];
      needCount[stIdx] = (needCount[stIdx] || 0) + 1;
    }
    if (round.mode === 'find-wrong' && round.wrongSwap) {
      const rightIdx = round.plan[round.wrongSwap.nailIdx % nailCount];
      needCount[rightIdx] = (needCount[rightIdx] || 0) + 1;
    }

    for (const [stIdxStr, qty] of Object.entries(needCount)) {
      const stIdx = Number(stIdxStr);
      for (let q = 1; q < qty; q++) {
        poolIndices.push(stIdx);
      }
    }
    for (let q = 0; q < 8; q++) {
      poolIndices.push(poolIndices[Math.floor(rand() * poolIndices.length)]);
    }

    const shuffledPool = seededShuffle(poolIndices, rand);
    const nailIndices = Array.from({ length: nailCount }, (_, i) => i);
    const nailOrder =
      round.mode === 'rainbow'
        ? nailIndices
        : seededShuffle(nailIndices, rand);

    const items: ScatteredStickerItem[] = shuffledPool.map(
      (stickerIndex, k) => ({
        stickerIndex,
        x: 72 + rand() * (648 - 72),
        y: 1085 + rand() * (1235 - 1085),
        angle: -180 + rand() * 360,
        appearDelayMs: k * 12,
        assignedNailIdx: null,
        stepOrder: -1,
      })
    );

    const usedItems = new Set<number>();
    nailOrder.forEach((nailIdx, stepOrder) => {
      const targetSticker = initialPlan[nailIdx % initialPlan.length];
      const foundPos = items.findIndex(
        (it, idx) => !usedItems.has(idx) && it.stickerIndex === targetSticker
      );
      if (foundPos !== -1) {
        usedItems.add(foundPos);
        items[foundPos].assignedNailIdx = nailIdx;
        items[foundPos].stepOrder = stepOrder;
      }
    });

    // Timing adjustments for 10 nails or find-wrong correction
    const isFindWrong = round.mode === 'find-wrong' && Boolean(round.wrongSwap);
    const totalWindow = isFindWrong ? 3650 : 4250;
    const stepDurationMs = totalWindow / nailCount;
    const flyDurationMs = Math.min(600, stepDurationMs * 0.72);
    const wrongCheckStartMs = isFindWrong ? 5450 : null;
    const wrongFixStartMs = isFindWrong ? 6050 : null;

    if (isFindWrong && round.wrongSwap) {
      const targetNail = round.wrongSwap.nailIdx % nailCount;
      const rightIdx = round.plan[targetNail];
      const fixPos = items.findIndex(
        (it, idx) => !usedItems.has(idx) && it.stickerIndex === rightIdx
      );
      if (fixPos !== -1) {
        usedItems.add(fixPos);
        items[fixPos].assignedNailIdx = targetNail;
        items[fixPos].isWrongReplacement = true;
      }
    }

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
        ROUND_PHASES.NAIL_START + stepOrder * stepDurationMs + flyDurationMs;
      roundCues.push({
        id: `r${rIdx}_land_${stepOrder}`,
        timeMs: startMs + landLocalMs * scale,
        type: 'land',
        stepIndex: stepOrder,
      });

      const pos = layout.nails[nailIdx];
      for (let i = 0; i < 6; i++) {
        sparkles.push({
          originX: pos.x,
          originY: pos.y,
          angle: rand() * Math.PI * 2,
          distance: 35 + rand() * 65,
          hue: rand() * 360,
          startMs: landLocalMs,
          durationMs: 600,
        });
      }
    });

    if (isFindWrong && round.wrongSwap && wrongFixStartMs !== null) {
      const pos = layout.nails[round.wrongSwap.nailIdx % nailCount];
      roundCues.push({
        id: `r${rIdx}_fix_land`,
        timeMs: startMs + (wrongFixStartMs + 420) * scale,
        type: 'land',
        stepIndex: 4,
      });
      for (let i = 0; i < 10; i++) {
        sparkles.push({
          originX: pos.x,
          originY: pos.y,
          angle: rand() * Math.PI * 2,
          distance: 40 + rand() * 75,
          hue: rand() * 360,
          startMs: wrongFixStartMs + 420,
          durationMs: 600,
        });
      }
    }

    const completeLocalMs = isFindWrong ? 6600 : ROUND_PHASES.COMPLETE_START;
    roundCues.push({
      id: `r${rIdx}_success`,
      timeMs: startMs + completeLocalMs * scale,
      type: 'success',
    });

    for (let i = 0; i < 18; i++) {
      sparkles.push({
        originX: STAGE_W / 2,
        originY: 600,
        angle: rand() * Math.PI * 2,
        distance: 50 + rand() * 140,
        hue: rand() * 360,
        startMs: completeLocalMs,
        durationMs: 850,
      });
    }

    allCues.push(...roundCues);

    return {
      round,
      startMs,
      endMs,
      durationMs,
      layout,
      items,
      nailOrder,
      stepDurationMs,
      flyDurationMs,
      wrongCheckStartMs,
      wrongFixStartMs,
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
