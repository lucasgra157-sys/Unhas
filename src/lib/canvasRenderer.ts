import { COLOR_META } from './nailAssets';
import {
  CompiledTimeline,
  ROUND_PHASES,
  RoundCompiledData,
  STAGE_H,
  STAGE_W,
  computeHandLayout,
} from './shortsTimeline';
import {
  BackdropTheme,
  CharacterHand,
  LoadedNailAssets,
  LoadedSticker,
  NailFinish,
  NailShape,
  ProjectSettings,
  SkinTone,
} from '../types/shorts';

// Reusable offscreen scratch canvases for crisp clipping (finishes & mermaid scales)
let nailScratchCanvas: HTMLCanvasElement | null = null;
let handScratchCanvas: HTMLCanvasElement | null = null;

function getScratchCanvas(kind: 'nail' | 'hand', w: number, h: number) {
  if (kind === 'nail') {
    if (!nailScratchCanvas) nailScratchCanvas = document.createElement('canvas');
    if (nailScratchCanvas.width !== w) nailScratchCanvas.width = w;
    if (nailScratchCanvas.height !== h) nailScratchCanvas.height = h;
    return nailScratchCanvas;
  }
  if (!handScratchCanvas) handScratchCanvas = document.createElement('canvas');
  if (handScratchCanvas.width !== w) handScratchCanvas.width = w;
  if (handScratchCanvas.height !== h) handScratchCanvas.height = h;
  return handScratchCanvas;
}

function easeOutBack(t: number): number {
  const c1 = 1.35;
  const c3 = c1 + 1;
  const clamped = Math.max(0, Math.min(1, t));
  return 1 + c3 * Math.pow(clamped - 1, 3) + c1 * Math.pow(clamped - 1, 2);
}

function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  targetW: number,
  targetH: number
) {
  const imgRatio = img.width / Math.max(1, img.height);
  const targetRatio = targetW / targetH;
  let drawW = targetW;
  let drawH = targetH;
  let dx = 0;
  let dy = 0;

  if (imgRatio > targetRatio) {
    drawH = targetH;
    drawW = targetH * imgRatio;
    dx = (targetW - drawW) / 2;
  } else {
    drawW = targetW;
    drawH = targetW / imgRatio;
    dy = (targetH - drawH) / 2;
  }
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  theme: BackdropTheme,
  assets: LoadedNailAssets,
  timeMs: number,
  isNeonMode: boolean
) {
  const photo = assets.backdrops[theme];
  if (photo && photo.complete && photo.naturalWidth > 0) {
    drawCoverImage(ctx, photo, STAGE_W, STAGE_H);
    // Subtle soft brightening vignette so hands stand out cleanly
    ctx.save();
    const vignette = ctx.createRadialGradient(
      STAGE_W / 2,
      STAGE_H * 0.52,
      120,
      STAGE_W / 2,
      STAGE_H * 0.52,
      680
    );
    vignette.addColorStop(0, 'rgba(255,255,255,0.06)');
    vignette.addColorStop(1, 'rgba(15,23,42,0.18)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    ctx.restore();
  } else {
    const drift = (timeMs * 0.015) % 120;

    if (theme === 'clean-studio' || theme === 'salon' || theme === 'vanity') {
      const grad = ctx.createLinearGradient(0, 0, 0, STAGE_H);
      grad.addColorStop(0, theme === 'salon' ? '#fdf2f8' : '#eef2f6');
      grad.addColorStop(1, theme === 'vanity' ? '#fef3c7' : '#e2e8f0');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    } else if (theme === 'beach') {
      const grad = ctx.createLinearGradient(0, 0, 0, STAGE_H);
      grad.addColorStop(0, '#7dd3fc');
      grad.addColorStop(0.55, '#bae6fd');
      grad.addColorStop(1, '#fde68a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    } else if (theme === 'christmas') {
      const grad = ctx.createLinearGradient(0, 0, 0, STAGE_H);
      grad.addColorStop(0, '#450a0a');
      grad.addColorStop(0.6, '#7f1d1d');
      grad.addColorStop(1, '#fef2f2');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    } else if (theme === 'pastel-dots') {
      const grad = ctx.createLinearGradient(0, 0, 0, STAGE_H);
      grad.addColorStop(0, '#fff1f5');
      grad.addColorStop(0.5, '#fefce8');
      grad.addColorStop(1, '#f0f9ff');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);

      const colors = ['#fbcfe8', '#fde68a', '#bae6fd', '#bbf7d0'];
      ctx.save();
      ctx.globalAlpha = 0.45;
      for (let row = -1; row < 12; row++) {
        for (let col = 0; col < 7; col++) {
          const cx = col * 120 + (row % 2 === 0 ? 30 : 90);
          const cy = row * 120 + drift;
          ctx.fillStyle = colors[(row + col + 4) % colors.length];
          ctx.beginPath();
          ctx.arc(cx, cy, 16, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    } else if (theme === 'sky-clouds') {
      const grad = ctx.createLinearGradient(0, 0, 0, STAGE_H);
      grad.addColorStop(0, '#bae6fd');
      grad.addColorStop(0.55, '#e0f2fe');
      grad.addColorStop(1, '#fef9c3');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);

      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      const cloudOffset = (timeMs * 0.02) % (STAGE_W + 260);
      const drawCloud = (cx: number, cy: number, s: number) => {
        ctx.beginPath();
        ctx.arc(cx, cy, 42 * s, 0, Math.PI * 2);
        ctx.arc(cx + 38 * s, cy - 12 * s, 48 * s, 0, Math.PI * 2);
        ctx.arc(cx + 80 * s, cy, 38 * s, 0, Math.PI * 2);
        ctx.fill();
      };
      drawCloud(cloudOffset - 160, 210, 1.1);
      drawCloud(((cloudOffset + 340) % (STAGE_W + 240)) - 140, 460, 0.85);
      drawCloud(((cloudOffset + 560) % (STAGE_W + 240)) - 140, 920, 0.95);
      ctx.restore();
    } else {
      const grad = ctx.createLinearGradient(0, 0, STAGE_W, STAGE_H);
      grad.addColorStop(0, '#fef3c7');
      grad.addColorStop(0.5, '#fce7f3');
      grad.addColorStop(1, '#e0e7ff');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);

      const confettiColors = ['#f43f5e', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6'];
      ctx.save();
      ctx.globalAlpha = 0.28;
      for (let i = 0; i < 28; i++) {
        const px = ((i * 173) % 680) + 20;
        const py = ((i * 97 + timeMs * 0.03) % (STAGE_H + 60)) - 30;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(i * 0.7 + timeMs * 0.001);
        ctx.fillStyle = confettiColors[i % confettiColors.length];
        ctx.fillRect(-10, -5, 20, 10);
        ctx.restore();
      }
      ctx.restore();
    }
  }

  // UV / Glow-in-the-dark atmosphere for Neon finish
  if (isNeonMode) {
    ctx.save();
    ctx.fillStyle = 'rgba(11, 13, 38, 0.62)';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    ctx.restore();
  }
}

function drawKittyPaw(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  ctx.translate(x, y);

  // Fur cuff / wrist collar
  ctx.fillStyle = '#fda4af';
  drawRoundedRect(ctx, w * 0.24, h * 0.8, w * 0.52, h * 0.2, 24);
  ctx.fill();

  // Golden bell on collar
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.9, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ca8a04';
  ctx.stroke();

  // Fluffy kitty paw palm
  ctx.fillStyle = '#fff7ed';
  ctx.strokeStyle = '#fed7aa';
  ctx.lineWidth = 4;

  // 5 toe digits
  const toes = [
    { cx: 0.14, cy: 0.41, rx: 0.11, ry: 0.16, rot: -0.45 },
    { cx: 0.31, cy: 0.23, rx: 0.11, ry: 0.18, rot: -0.18 },
    { cx: 0.50, cy: 0.18, rx: 0.115, ry: 0.19, rot: 0 },
    { cx: 0.69, cy: 0.23, rx: 0.11, ry: 0.18, rot: 0.18 },
    { cx: 0.86, cy: 0.41, rx: 0.11, ry: 0.16, rot: 0.45 },
  ];

  // Palm base
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.59, w * 0.36, h * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  toes.forEach((t) => {
    ctx.save();
    ctx.translate(w * t.cx, h * t.cy);
    ctx.rotate(t.rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, w * t.rx, h * t.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });

  // Soft pink paw pads (toe beans + main bean)
  ctx.fillStyle = '#fbcfe8';
  toes.forEach((t) => {
    ctx.beginPath();
    ctx.ellipse(w * t.cx, h * (t.cy + 0.08), w * 0.055, h * 0.055, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.62, w * 0.16, h * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCharacterHands(
  ctx: CanvasRenderingContext2D,
  characterHand: CharacterHand,
  skinTone: SkinTone,
  assets: LoadedNailAssets,
  layout: ReturnType<typeof computeHandLayout>,
  globalMs: number
) {
  const handImg = assets.hands[skinTone];

  if (characterHand === 'kitty') {
    const h = layout.hands[0];
    drawKittyPaw(ctx, h.x, h.y, h.w, h.h);
    return;
  }

  for (const h of layout.hands) {
    ctx.save();
    if (h.flipX) {
      ctx.translate(h.x + h.w, h.y);
      ctx.scale(-1, 1);
    } else {
      ctx.translate(h.x, h.y);
    }

    if (characterHand === 'mermaid') {
      // Composite iridescent mermaid scales clipped onto hand silhouette
      const sw = 240;
      const sh = 464;
      const scratch = getScratchCanvas('hand', sw, sh);
      const sctx = scratch.getContext('2d');
      if (sctx) {
        sctx.clearRect(0, 0, sw, sh);
        sctx.globalCompositeOperation = 'source-over';
        sctx.drawImage(handImg, 0, 0, sw, sh);

        sctx.globalCompositeOperation = 'source-atop';
        const grad = sctx.createLinearGradient(0, sh * 0.35, sw, sh);
        grad.addColorStop(0, 'rgba(45, 212, 191, 0.0)');
        grad.addColorStop(0.45, 'rgba(20, 184, 166, 0.38)');
        grad.addColorStop(1, 'rgba(139, 92, 246, 0.58)');
        sctx.fillStyle = grad;
        sctx.fillRect(0, 0, sw, sh);

        // Draw delicate fish scales on lower palm & wrist
        sctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        sctx.lineWidth = 1.6;
        for (let row = 0; row < 12; row++) {
          const sy = sh * 0.48 + row * 19;
          for (let col = -1; col < 10; col++) {
            const sx = col * 28 + (row % 2) * 14;
            sctx.beginPath();
            sctx.arc(sx, sy, 14, 0, Math.PI);
            sctx.stroke();
          }
        }

        // Pearl bracelet
        sctx.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 6; i++) {
          const px = sw * 0.31 + i * 16;
          const py = sh * 0.87 + Math.sin(i * 0.6) * 4;
          sctx.fillStyle = '#fefce8';
          sctx.beginPath();
          sctx.arc(px, py, 6.5, 0, Math.PI * 2);
          sctx.fill();
          sctx.strokeStyle = '#cbd5e1';
          sctx.lineWidth = 1;
          sctx.stroke();
        }
        ctx.drawImage(scratch, 0, 0, h.w, h.h);
      } else {
        ctx.drawImage(handImg, 0, 0, h.w, h.h);
      }
    } else {
      ctx.drawImage(handImg, 0, 0, h.w, h.h);
    }

    // Princess diamond crown ring & golden cuff
    if (characterHand === 'princess') {
      const rx = h.w * 0.635;
      const ry = h.h * 0.31;

      // Golden band
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(rx, ry, 18, 7, 0.08, 0, Math.PI * 2);
      ctx.stroke();

      // Sparkling crown gem
      const twinkle = 1 + Math.sin(globalMs * 0.008) * 0.12;
      ctx.save();
      ctx.translate(rx, ry - 9);
      ctx.scale(twinkle, twinkle);
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(10, 0);
      ctx.lineTo(0, 11);
      ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();

      // Royal pearl cuff
      ctx.fillStyle = '#fde047';
      drawRoundedRect(ctx, h.w * 0.31, h.h * 0.86, h.w * 0.36, 12, 6);
      ctx.fill();
    }

    // Baby pastel ribbon bracelet
    if (characterHand === 'baby') {
      ctx.fillStyle = '#fbcfe8';
      drawRoundedRect(ctx, h.w * 0.3, h.h * 0.85, h.w * 0.38, 16, 8);
      ctx.fill();
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(h.w * 0.49, h.h * 0.86, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function buildNailShapePath(
  ctx: CanvasRenderingContext2D,
  shape: Exclude<NailShape, 'original'>,
  w: number,
  h: number
) {
  ctx.beginPath();
  if (shape === 'almond') {
    ctx.moveTo(w * 0.16, h * 0.9);
    ctx.quadraticCurveTo(w * 0.08, h * 0.45, w * 0.5, h * 0.02);
    ctx.quadraticCurveTo(w * 0.92, h * 0.45, w * 0.84, h * 0.9);
    ctx.quadraticCurveTo(w * 0.5, h * 0.99, w * 0.16, h * 0.9);
  } else if (shape === 'stiletto') {
    ctx.moveTo(w * 0.15, h * 0.9);
    ctx.quadraticCurveTo(w * 0.12, h * 0.45, w * 0.5, h * 0.0);
    ctx.quadraticCurveTo(w * 0.88, h * 0.45, w * 0.85, h * 0.9);
    ctx.quadraticCurveTo(w * 0.5, h * 0.99, w * 0.15, h * 0.9);
  } else if (shape === 'ballerina') {
    ctx.moveTo(w * 0.15, h * 0.9);
    ctx.lineTo(w * 0.28, h * 0.06);
    ctx.quadraticCurveTo(w * 0.5, h * 0.02, w * 0.72, h * 0.06);
    ctx.lineTo(w * 0.85, h * 0.9);
    ctx.quadraticCurveTo(w * 0.5, h * 0.99, w * 0.15, h * 0.9);
  } else {
    // giant comedic nail
    ctx.moveTo(w * 0.12, h * 0.92);
    ctx.quadraticCurveTo(w * 0.04, h * 0.38, w * 0.18, h * 0.06);
    ctx.quadraticCurveTo(w * 0.5, -h * 0.03, w * 0.82, h * 0.06);
    ctx.quadraticCurveTo(w * 0.96, h * 0.38, w * 0.88, h * 0.92);
    ctx.quadraticCurveTo(w * 0.5, h * 1.0, w * 0.12, h * 0.92);
  }
  ctx.closePath();
}

function applyFinishOverlay(
  sctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  finish: NailFinish,
  baseHex: string,
  globalMs: number
) {
  if (finish === 'classic') return;

  if (finish === 'gradient') {
    const grad = sctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.78)');
    grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.0)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0.25)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, w, h);
    return;
  }

  if (finish === 'metallic') {
    const grad = sctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.35)');
    grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.82)');
    grad.addColorStop(0.48, 'rgba(255, 255, 255, 0.1)');
    grad.addColorStop(0.75, 'rgba(15, 23, 42, 0.35)');
    grad.addColorStop(0.9, 'rgba(255, 255, 255, 0.45)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, w, h);
    return;
  }

  if (finish === 'french') {
    // Crisp contrasting pastel/white French tip
    sctx.fillStyle = '#ffffff';
    sctx.beginPath();
    sctx.ellipse(w * 0.5, h * 0.09, w * 0.52, h * 0.17, 0, 0, Math.PI);
    sctx.fill();

    sctx.strokeStyle = baseHex;
    sctx.lineWidth = 4;
    sctx.beginPath();
    sctx.ellipse(w * 0.5, h * 0.09, w * 0.52, h * 0.17, 0, 0.1, Math.PI - 0.1);
    sctx.stroke();
    return;
  }

  if (finish === 'glitter') {
    const specks = [
      [0.25, 0.2], [0.65, 0.16], [0.42, 0.35], [0.75, 0.42],
      [0.22, 0.54], [0.58, 0.62], [0.35, 0.76], [0.72, 0.82],
      [0.5, 0.12], [0.32, 0.46], [0.66, 0.3], [0.48, 0.86],
    ];
    specks.forEach(([px, py], idx) => {
      const pulse = 0.55 + 0.45 * Math.sin(globalMs * 0.01 + idx * 1.4);
      sctx.fillStyle = idx % 2 === 0 ? `rgba(255,255,255,${pulse})` : `rgba(253,224,71,${pulse})`;
      sctx.beginPath();
      sctx.arc(w * px, h * py, idx % 3 === 0 ? 4.5 : 3, 0, Math.PI * 2);
      sctx.fill();
    });
    return;
  }

  if (finish === 'holographic') {
    const shift = ((globalMs * 0.0008) % 1);
    const holo = sctx.createLinearGradient(0, 0, w, h);
    holo.addColorStop(0, `hsla(${(shift * 360) % 360}, 95%, 72%, 0.48)`);
    holo.addColorStop(0.35, `hsla(${(shift * 360 + 90) % 360}, 95%, 72%, 0.48)`);
    holo.addColorStop(0.7, `hsla(${(shift * 360 + 190) % 360}, 95%, 72%, 0.48)`);
    holo.addColorStop(1, `hsla(${(shift * 360 + 280) % 360}, 95%, 72%, 0.48)`);
    sctx.fillStyle = holo;
    sctx.fillRect(0, 0, w, h);

    sctx.fillStyle = 'rgba(255,255,255,0.6)';
    sctx.beginPath();
    sctx.ellipse(w * 0.35, h * 0.3, w * 0.08, h * 0.22, -0.2, 0, Math.PI * 2);
    sctx.fill();
    return;
  }

  if (finish === 'neon') {
    const neonGrad = sctx.createRadialGradient(w * 0.5, h * 0.5, 4, w * 0.5, h * 0.5, w * 0.7);
    neonGrad.addColorStop(0, 'rgba(255,255,255,0.55)');
    neonGrad.addColorStop(1, 'rgba(255,255,255,0.0)');
    sctx.fillStyle = neonGrad;
    sctx.fillRect(0, 0, w, h);
  }
}

function drawStyledSticker(
  ctx: CanvasRenderingContext2D,
  sticker: LoadedSticker,
  x: number,
  y: number,
  w: number,
  h: number,
  angleDeg: number,
  finish: NailFinish,
  shape: NailShape,
  globalMs: number,
  isPlacedOnNail: boolean
) {
  const effectiveH = shape === 'giant' && isPlacedOnNail ? h * 1.85 : h;
  const effectiveW = shape === 'giant' && isPlacedOnNail ? w * 1.25 : w;
  const colHex = COLOR_META[sticker.color]?.hex ?? '#f43f5e';

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((angleDeg * Math.PI) / 180);

  if (finish === 'neon') {
    ctx.shadowColor = colHex;
    ctx.shadowBlur = 22;
  } else {
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
  }

  if (shape === 'original' && finish === 'classic') {
    ctx.drawImage(
      sticker.image,
      -effectiveW / 2,
      -effectiveH / 2,
      effectiveW,
      effectiveH
    );
    ctx.restore();
    return;
  }

  const sw = 136;
  const sh = shape === 'giant' && isPlacedOnNail ? 240 : 196;
  const scratch = getScratchCanvas('nail', sw, sh);
  const sctx = scratch.getContext('2d');

  if (!sctx) {
    ctx.drawImage(
      sticker.image,
      -effectiveW / 2,
      -effectiveH / 2,
      effectiveW,
      effectiveH
    );
    ctx.restore();
    return;
  }

  sctx.clearRect(0, 0, sw, sh);
  sctx.globalCompositeOperation = 'source-over';

  if (shape === 'original') {
    sctx.drawImage(sticker.image, 0, 0, sw, sh);
    sctx.globalCompositeOperation = 'source-atop';
    applyFinishOverlay(sctx, sw, sh, finish, colHex, globalMs);
  } else {
    sctx.save();
    buildNailShapePath(sctx, shape, sw, sh);
    sctx.fillStyle = colHex;
    sctx.fill();
    sctx.clip();

    // Blend sticker artwork centered inside custom shape
    sctx.drawImage(sticker.image, sw * 0.08, sh * 0.14, sw * 0.84, sh * 0.78);
    applyFinishOverlay(sctx, sw, sh, finish, colHex, globalMs);

    // Glossy edge highlight
    sctx.fillStyle = 'rgba(255,255,255,0.34)';
    sctx.beginPath();
    sctx.ellipse(sw * 0.32, sh * 0.38, sw * 0.07, sh * 0.24, -0.1, 0, Math.PI * 2);
    sctx.fill();
    sctx.restore();

    // Crisp cartoon nail rim
    buildNailShapePath(sctx, shape, sw, sh);
    sctx.lineWidth = shape === 'giant' ? 5 : 3.5;
    sctx.strokeStyle = finish === 'neon' ? '#ffffff' : 'rgba(58,42,64,0.38)';
    sctx.stroke();
  }

  ctx.drawImage(
    scratch,
    -effectiveW / 2,
    -effectiveH / 2,
    effectiveW,
    effectiveH
  );
  ctx.restore();
}

function drawChannelWatermark(
  ctx: CanvasRenderingContext2D,
  channelName: string
) {
  const clean = channelName.trim();
  if (!clean) return;
  ctx.save();
  ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.fillText(clean, STAGE_W / 2, STAGE_H - 22);
  ctx.restore();
}

function wrapCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  const offset = ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, idx) => {
    ctx.fillText(line, x, y - offset + idx * lineHeight);
  });
}

function drawIntroFrame(
  ctx: CanvasRenderingContext2D,
  assets: LoadedNailAssets,
  settings: ProjectSettings,
  localMs: number,
  durationMs: number
) {
  const p = Math.min(1, localMs / Math.max(1, durationMs));
  const enter = easeOutBack(Math.min(1, localMs / 480));
  const exit = p > 0.85 ? 1 - (p - 0.85) / 0.15 : 1;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, exit));

  const handImg = assets.hands.light;
  const HH = 620;
  const HW = HH * assets.ratio;
  const HL = (STAGE_W - HW) / 2;
  const HT = 520 + (1 - enter) * 140;
  ctx.drawImage(handImg, HL, HT, HW, HH);

  const sampleStickers = [0, 3, 6, 7, 12];
  assets.nails.forEach((n, idx) => {
    const st = assets.stickers[sampleStickers[idx]];
    if (!st) return;
    const sx = HL + n.x * HW;
    const sy = HT + n.y * HH;
    const sw = n.l * HH * 1.2;
    const sh = n.w * HH * 1.2;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate((n.a * Math.PI) / 180);
    ctx.drawImage(st.image, -sw / 2, -sh / 2, sw, sh);
    ctx.restore();
  });

  ctx.save();
  ctx.translate(STAGE_W / 2, 265);
  ctx.scale(enter, enter);

  ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, -290, -125, 580, 230, 34);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  ctx.lineWidth = 6;
  ctx.strokeStyle = '#f43f5e';
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.font = '800 46px "Plus Jakarta Sans", system-ui, sans-serif';
  wrapCenteredText(ctx, settings.introTitle || 'Desafio das Unhas!', 0, -28, 510, 52);

  if (settings.introSubtitle.trim()) {
    ctx.fillStyle = '#e11d48';
    ctx.font = '700 28px "DM Sans", system-ui, sans-serif';
    ctx.fillText(settings.introSubtitle, 0, 68);
  }
  ctx.restore();
  ctx.restore();
}

function drawOutroFrame(
  ctx: CanvasRenderingContext2D,
  settings: ProjectSettings,
  localMs: number
) {
  const enter = easeOutBack(Math.min(1, localMs / 500));
  const pulse = 1 + Math.sin(localMs * 0.008) * 0.035;

  ctx.save();
  ctx.translate(STAGE_W / 2, STAGE_H / 2 - 40);
  ctx.scale(enter, enter);

  ctx.shadowColor = 'rgba(15, 23, 42, 0.18)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, -295, -210, 590, 420, 38);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  ctx.lineWidth = 6;
  ctx.strokeStyle = '#f59e0b';
  ctx.stroke();

  ctx.save();
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#f43f5e';
  ctx.beginPath();
  ctx.arc(0, -100, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 44px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('★', 0, -98);
  ctx.restore();

  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.font = '800 44px "Plus Jakarta Sans", system-ui, sans-serif';
  wrapCenteredText(
    ctx,
    settings.outroTitle || 'Qual cor você mais gostou?',
    0,
    -2,
    500,
    50
  );

  ctx.save();
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e11d48';
  drawRoundedRect(ctx, -195, 92, 390, 68, 34);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.font = '800 30px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(settings.outroSubtitle || 'INSCREVA-SE NO CANAL!', 0, 127);
  ctx.restore();

  ctx.restore();
}

function drawTopChallengeCard(
  ctx: CanvasRenderingContext2D,
  compiled: RoundCompiledData,
  assets: LoadedNailAssets,
  localMs: number,
  cardTop: number,
  cardOpacity: number
) {
  const { round } = compiled;
  const stickerPool = assets.collections[round.collection];
  const handImg = assets.hands[round.skinTone];
  const HW = 780 * assets.ratio;
  const HH = 780;

  ctx.save();
  ctx.globalAlpha = cardOpacity;

  if (round.mode === 'model' || round.mode === 'memory' || round.mode === 'find-wrong') {
    const mhH = 210;
    const mhW = (HW * mhH) / HH;
    const cardW = mhW + 44;
    const cardH = mhH + 32;
    const cardX = (STAGE_W - cardW) / 2;

    // Memory mode flips card hidden during painting, reveals at completion!
    const isMemoryHidden =
      round.mode === 'memory' &&
      localMs >= ROUND_PHASES.NAIL_START &&
      localMs < ROUND_PHASES.COMPLETE_START;

    const flipProgress =
      round.mode === 'memory' &&
      localMs >= ROUND_PHASES.NAIL_START - 180 &&
      localMs < ROUND_PHASES.NAIL_START + 180
        ? Math.abs((localMs - ROUND_PHASES.NAIL_START) / 180)
        : 1;

    ctx.save();
    ctx.translate(STAGE_W / 2, cardTop + cardH / 2);
    ctx.scale(Math.max(0.08, flipProgress), 1);
    ctx.translate(-STAGE_W / 2, -(cardTop + cardH / 2));

    ctx.shadowColor = 'rgba(0,0,0,0.18)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = isMemoryHidden ? '#1e293b' : '#ffffff';
    drawRoundedRect(ctx, cardX, cardTop, cardW, cardH, 22);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    if (isMemoryHidden) {
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 54px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('?', STAGE_W / 2, cardTop + cardH / 2 - 14);
      ctx.font = '700 20px "DM Sans", system-ui, sans-serif';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('Lembra?', STAGE_W / 2, cardTop + cardH / 2 + 34);
    } else {
      const mx = cardX + 22;
      const my = cardTop + 16;
      ctx.drawImage(handImg, mx, my, mhW, mhH);

      assets.nails.forEach((n, j) => {
        const st = stickerPool[round.plan[j % round.plan.length]];
        if (!st) return;
        const sw = n.l * mhH * 1.2;
        const sh = n.w * mhH * 1.2;
        ctx.save();
        ctx.translate(mx + n.x * mhW, my + n.y * mhH);
        ctx.rotate((n.a * Math.PI) / 180);
        ctx.drawImage(st.image, -sw / 2, -sh / 2, sw, sh);
        ctx.restore();
      });
    }
    ctx.restore();
  } else if (round.mode === 'rainbow') {
    const cardW = 460;
    const cardH = 148;
    const cardX = (STAGE_W - cardW) / 2;

    ctx.shadowColor = 'rgba(0,0,0,0.18)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#ffffff';
    drawRoundedRect(ctx, cardX, cardTop, cardW, cardH, 24);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    // Rainbow arc bands
    const arcColors = ['#ee2d31', '#f58426', '#fcdc2d', '#67b64e', '#3b7cbc', '#9b5de5'];
    arcColors.forEach((hex, idx) => {
      ctx.strokeStyle = hex;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(STAGE_W / 2, cardTop + 116, 128 - idx * 10, Math.PI, 0);
      ctx.stroke();
    });
  } else if (round.mode === 'mystery') {
    const boxCount = 5;
    const boxSize = 72;
    const gap = 16;
    const totalW = boxCount * boxSize + (boxCount - 1) * gap;
    const cardW = totalW + 48;
    const cardH = 132;
    const cardX = (STAGE_W - cardW) / 2;

    ctx.shadowColor = 'rgba(0,0,0,0.18)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#ffffff';
    drawRoundedRect(ctx, cardX, cardTop, cardW, cardH, 22);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    const startX = STAGE_W / 2 - totalW / 2;
    for (let i = 0; i < boxCount; i++) {
      const bx = startX + i * (boxSize + gap);
      const by = cardTop + 30;
      const revealAt = ROUND_PHASES.NAIL_START + i * compiled.stepDurationMs + compiled.flyDurationMs;
      const revealed = localMs >= revealAt;
      const st = stickerPool[round.plan[i % round.plan.length]];

      if (revealed && st) {
        ctx.drawImage(st.image, bx + 10, by - 4, boxSize - 20, boxSize + 8);
      } else {
        ctx.fillStyle = '#f43f5e';
        drawRoundedRect(ctx, bx, by, boxSize, boxSize, 16);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.fillRect(bx + boxSize / 2 - 5, by, 10, boxSize);
        ctx.fillRect(bx, by + boxSize / 2 - 5, boxSize, 10);
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 30px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText('?', bx + boxSize / 2, by + boxSize / 2 + 2);
      }
    }
  } else if (round.mode === 'look-duel' && round.duelConfig) {
    const cardW = 540;
    const cardH = 148;
    const cardX = (STAGE_W - cardW) / 2;

    ctx.shadowColor = 'rgba(0,0,0,0.18)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#ffffff';
    drawRoundedRect(ctx, cardX, cardTop, cardW, cardH, 24);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    const stA = stickerPool[round.plan[0]];
    const stB = stickerPool[round.duelConfig.altPlan[0]];
    const won = localMs >= ROUND_PHASES.COMPLETE_START;

    // Look A box
    ctx.fillStyle = won ? '#fff1f2' : '#f8fafc';
    drawRoundedRect(ctx, cardX + 18, cardTop + 18, 212, 112, 16);
    ctx.fill();
    if (won) {
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    if (stA) ctx.drawImage(stA.image, cardX + 34, cardTop + 32, 48, 72);
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'left';
    ctx.font = '800 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(round.duelConfig.labelA, cardX + 94, cardTop + 68);
    if (won) {
      ctx.font = '700 18px "DM Sans", system-ui, sans-serif';
      ctx.fillStyle = '#e11d48';
      ctx.fillText('VENCEU!', cardX + 94, cardTop + 98);
    }

    // VS Center
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(STAGE_W / 2, cardTop + 74, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('VS', STAGE_W / 2, cardTop + 75);

    // Look B box
    ctx.fillStyle = '#f8fafc';
    drawRoundedRect(ctx, cardX + cardW - 230, cardTop + 18, 212, 112, 16);
    ctx.fill();
    if (stB) ctx.drawImage(stB.image, cardX + cardW - 214, cardTop + 32, 48, 72);
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '800 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(round.duelConfig.labelB, cardX + cardW - 154, cardTop + 68);
  } else {
    // 'count' or 'single'
    const groups = round.colorGroups;
    const dotSize = 68;
    const gap = 28;
    const innerW =
      groups.length * dotSize + Math.max(0, groups.length - 1) * gap;
    const cardW = Math.max(150, innerW + 56);
    const cardH = 148;
    const cardX = (STAGE_W - cardW) / 2;

    ctx.shadowColor = 'rgba(0,0,0,0.18)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#ffffff';
    drawRoundedRect(ctx, cardX, cardTop, cardW, cardH, 22);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    const startX = STAGE_W / 2 - innerW / 2 + dotSize / 2;
    groups.forEach((g, idx) => {
      const cx = startX + idx * (dotSize + gap);
      const cy = cardTop + 52;
      const hex = COLOR_META[g.color].hex;

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, dotSize / 2, 0, Math.PI * 2);
      ctx.fillStyle = hex;
      ctx.fill();

      const shine = ctx.createRadialGradient(
        cx - 12,
        cy - 14,
        2,
        cx - 12,
        cy - 14,
        28
      );
      shine.addColorStop(0, 'rgba(255,255,255,0.75)');
      shine.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = shine;
      ctx.fill();

      ctx.lineWidth = 4;
      ctx.strokeStyle = '#3a2a40';
      ctx.stroke();

      ctx.fillStyle = '#3a2a40';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.font = '800 42px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(String(g.count), cx, cy + 40);
      ctx.restore();
    });
  }

  ctx.restore();
}

function drawRoundFrame(
  ctx: CanvasRenderingContext2D,
  compiled: RoundCompiledData,
  assets: LoadedNailAssets,
  settings: ProjectSettings,
  globalMs: number
) {
  const speed = settings.speed;
  const localMs = (globalMs - compiled.startMs) * speed;
  const {
    round,
    layout,
    items,
    sparkles,
    stepDurationMs,
    flyDurationMs,
    wrongCheckStartMs,
    wrongFixStartMs,
  } = compiled;

  const stickerPool = assets.collections[round.collection];
  const PW = layout.avgW;
  const PH = layout.avgH;

  const fadeAlpha =
    localMs >= ROUND_PHASES.FADE_START
      ? Math.max(
          0,
          1 -
            (localMs - ROUND_PHASES.FADE_START) /
              (ROUND_PHASES.DURATION - ROUND_PHASES.FADE_START)
        )
      : 1;

  // 1. Character hand(s)
  drawCharacterHands(
    ctx,
    round.characterHand,
    round.skinTone,
    assets,
    layout,
    globalMs
  );

  // 2. Top Challenge Card
  const cardProgress = Math.min(1, localMs / ROUND_PHASES.CARD_IN_END);
  const cardEase = easeOutBack(cardProgress);
  const cardOpacity =
    localMs >= ROUND_PHASES.FADE_START
      ? fadeAlpha
      : Math.min(1, localMs / 240);

  if (cardOpacity > 0.01) {
    const cardTop = 34 - (1 - cardEase) * 280;
    drawTopChallengeCard(ctx, compiled, assets, localMs, cardTop, cardOpacity);
  }

  // 3. Kid-friendly hook subtitle bar
  const isModelCardHeight =
    round.mode === 'model' || round.mode === 'memory' || round.mode === 'find-wrong';
  const completeThreshold =
    wrongFixStartMs !== null ? wrongFixStartMs + 550 : ROUND_PHASES.COMPLETE_START;

  if (round.hookText.trim() && localMs < completeThreshold + 400) {
    const textAlpha = Math.min(1, localMs / 300) * fadeAlpha;
    ctx.save();
    ctx.globalAlpha = textAlpha;
    ctx.font = '800 25px "Plus Jakarta Sans", system-ui, sans-serif';

    const dynamicHook =
      wrongCheckStartMs !== null &&
      wrongFixStartMs !== null &&
      localMs >= wrongCheckStartMs &&
      localMs < wrongFixStartMs
        ? 'Achei! Essa unha está errada!'
        : round.hookText;

    const textW = Math.min(640, ctx.measureText(dynamicHook).width + 44);
    const barY = isModelCardHeight ? 286 : 204;

    ctx.fillStyle =
      wrongCheckStartMs !== null &&
      wrongFixStartMs !== null &&
      localMs >= wrongCheckStartMs &&
      localMs < wrongFixStartMs
        ? 'rgba(225, 29, 72, 0.92)'
        : 'rgba(15, 23, 42, 0.84)';
    drawRoundedRect(ctx, (STAGE_W - textW) / 2, barY, textW, 44, 14);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(dynamicHook, STAGE_W / 2, barY + 23);
    ctx.restore();
  }

  // 4. Stickers (tray + flying + placed)
  const renderOrder = [...items].sort((a, b) => {
    const za = a.isWrongReplacement
      ? 25
      : a.stepOrder >= 0 &&
          localMs >= ROUND_PHASES.NAIL_START + a.stepOrder * stepDurationMs
        ? 10 + a.stepOrder
        : 1;
    const zb = b.isWrongReplacement
      ? 25
      : b.stepOrder >= 0 &&
          localMs >= ROUND_PHASES.NAIL_START + b.stepOrder * stepDurationMs
        ? 10 + b.stepOrder
        : 1;
    return za - zb;
  });

  let activeStepLabel: { text: string; colorHex: string; alpha: number } | null = null;

  for (const item of renderOrder) {
    const sticker = stickerPool[item.stickerIndex];
    if (!sticker) continue;

    const appearElapsed = Math.max(0, localMs - item.appearDelayMs);
    const appearP = Math.min(1, appearElapsed / 420);
    const appearEase = easeOutBack(appearP);

    let x = item.x;
    let y = item.y + (1 - appearEase) * 120;
    let angle = item.angle;
    let w = PW * (0.2 + 0.8 * appearEase);
    let h = PH * (0.2 + 0.8 * appearEase);
    let opacity = Math.min(1, appearP * 1.4) * fadeAlpha;
    let placed = false;

    // Regular step flight
    if (item.assignedNailIdx !== null && item.stepOrder >= 0 && !item.isWrongReplacement) {
      const flyStart = ROUND_PHASES.NAIL_START + item.stepOrder * stepDurationMs;
      if (localMs >= flyStart) {
        const flyP = Math.min(1, (localMs - flyStart) / flyDurationMs);
        const flyEase = easeOutBack(flyP);
        const target = layout.nails[item.assignedNailIdx];
        placed = true;

        x = item.x + (target.x - item.x) * flyEase;
        y = item.y + (target.y - item.y) * flyEase;

        let dAngle = target.a - item.angle;
        while (dAngle > 180) dAngle -= 360;
        while (dAngle < -180) dAngle += 360;
        angle = item.angle + dAngle * flyEase;

        w = PW + (target.w - PW) * flyEase;
        h = PH + (target.h - PH) * flyEase;

        // If this is the wrong nail in 'find-wrong', pop it out when correction arrives
        if (
          round.mode === 'find-wrong' &&
          round.wrongSwap &&
          item.assignedNailIdx === round.wrongSwap.nailIdx % layout.nails.length &&
          wrongFixStartMs !== null &&
          localMs >= wrongFixStartMs
        ) {
          const outP = Math.min(1, (localMs - wrongFixStartMs) / 280);
          y -= outP * 70;
          opacity *= 1 - outP;
        }

        if (
          round.showEducationalLabels &&
          localMs < flyStart + stepDurationMs + 140
        ) {
          const labelElapsed = localMs - flyStart - flyDurationMs * 0.35;
          if (labelElapsed > 0) {
            const labelAlpha =
              labelElapsed < 120
                ? labelElapsed / 120
                : Math.max(0, 1 - (labelElapsed - 340) / 240);
            if (labelAlpha > 0.02) {
              const colInfo = COLOR_META[sticker.color];
              activeStepLabel = {
                text: `${item.stepOrder + 1} · ${colInfo.labelPt}`,
                colorHex: colInfo.hex,
                alpha: labelAlpha * fadeAlpha,
              };
            }
          }
        }
      }
    }

    // Replacement flight for 'find-wrong'
    if (
      item.isWrongReplacement &&
      item.assignedNailIdx !== null &&
      wrongFixStartMs !== null &&
      localMs >= wrongFixStartMs
    ) {
      const fixP = Math.min(1, (localMs - wrongFixStartMs) / 420);
      const fixEase = easeOutBack(fixP);
      const target = layout.nails[item.assignedNailIdx];
      placed = true;

      x = item.x + (target.x - item.x) * fixEase;
      y = item.y + (target.y - item.y) * fixEase;

      let dAngle = target.a - item.angle;
      while (dAngle > 180) dAngle -= 360;
      while (dAngle < -180) dAngle += 360;
      angle = item.angle + dAngle * fixEase;

      w = PW + (target.w - PW) * fixEase;
      h = PH + (target.h - PH) * fixEase;
    }

    if (opacity <= 0.01) continue;

    ctx.save();
    ctx.globalAlpha = opacity;
    drawStyledSticker(
      ctx,
      sticker,
      x,
      y,
      w,
      h,
      angle,
      round.nailFinish,
      round.nailShape,
      globalMs,
      placed
    );
    ctx.restore();
  }

  // Find-wrong pulsing highlight ring around the wrong nail
  if (
    round.mode === 'find-wrong' &&
    round.wrongSwap &&
    wrongCheckStartMs !== null &&
    wrongFixStartMs !== null &&
    localMs >= wrongCheckStartMs &&
    localMs < wrongFixStartMs + 140
  ) {
    const pos = layout.nails[round.wrongSwap.nailIdx % layout.nails.length];
    const pulse = 1 + Math.sin(localMs * 0.025) * 0.14;
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.scale(pulse, pulse);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(pos.w, pos.h) * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 5. Educational counting + color callout
  if (activeStepLabel && localMs < completeThreshold) {
    ctx.save();
    ctx.globalAlpha = activeStepLabel.alpha;
    ctx.font = '800 32px "Plus Jakarta Sans", system-ui, sans-serif';
    const w = Math.max(210, ctx.measureText(activeStepLabel.text).width + 64);
    const bx = (STAGE_W - w) / 2;
    const by = 965;

    ctx.shadowColor = 'rgba(15, 23, 42, 0.15)';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#ffffff';
    drawRoundedRect(ctx, bx, by, w, 62, 31);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    ctx.lineWidth = 4;
    ctx.strokeStyle = activeStepLabel.colorHex;
    ctx.stroke();

    ctx.fillStyle = activeStepLabel.colorHex;
    ctx.beginPath();
    ctx.arc(bx + 30, by + 31, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(activeStepLabel.text, STAGE_W / 2 + 12, by + 32);
    ctx.restore();
  }

  // 6. Sparkles
  for (const sp of sparkles) {
    if (localMs < sp.startMs || localMs > sp.startMs + sp.durationMs) continue;
    const p = (localMs - sp.startMs) / sp.durationMs;
    const e = easeOutCubic(p);
    const sx = sp.originX + Math.cos(sp.angle) * sp.distance * e;
    const sy = sp.originY + Math.sin(sp.angle) * sp.distance * e;
    const scale = 0.4 + 0.9 * e;

    ctx.save();
    ctx.globalAlpha = (1 - p) * fadeAlpha;
    ctx.translate(sx, sy);
    ctx.scale(scale, scale);
    ctx.fillStyle = `hsl(${sp.hue}, 90%, 55%)`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 28px system-ui, sans-serif';
    ctx.fillText('✦', 0, 0);
    ctx.restore();
  }

  // 7. Completion Badge
  if (localMs >= completeThreshold) {
    const bp = Math.min(1, (localMs - completeThreshold) / 400);
    const bScale = easeOutBack(bp);

    ctx.save();
    ctx.globalAlpha = fadeAlpha;
    ctx.translate(STAGE_W / 2, 990);
    ctx.scale(bScale, bScale);

    const text = `✓ ${round.completeText || 'Pronto!'}`;
    ctx.font = '800 38px "Plus Jakarta Sans", system-ui, sans-serif';
    const bw = Math.max(240, ctx.measureText(text).width + 64);

    ctx.shadowColor = 'rgba(22, 163, 74, 0.3)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#22c55e';
    drawRoundedRect(ctx, -bw / 2, -34, bw, 68, 34);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 2);
    ctx.restore();
  }
}

function drawSafeZoneOverlay(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.strokeStyle = 'rgba(225, 29, 72, 0.55)';
  ctx.fillStyle = 'rgba(225, 29, 72, 0.08)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  drawRoundedRect(ctx, STAGE_W - 108, 610, 88, 430, 18);
  ctx.fill();
  ctx.stroke();

  drawRoundedRect(ctx, 20, STAGE_H - 220, STAGE_W - 140, 185, 18);
  ctx.fill();
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(190, 18, 60, 0.85)';
  ctx.font = '700 18px "DM Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Área de legenda do YouTube Shorts', 36, STAGE_H - 190);
  ctx.restore();
}

export function renderShortsFrame(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  timeline: CompiledTimeline,
  assets: LoadedNailAssets,
  settings: ProjectSettings,
  globalMs: number,
  options?: { includeSafeZone?: boolean }
) {
  const scaleX = canvasWidth / STAGE_W;
  const scaleY = canvasHeight / STAGE_H;

  const isIntro = settings.introEnabled && globalMs < timeline.introEndMs;
  const isOutro = settings.outroEnabled && globalMs >= timeline.outroStartMs;
  const activeRound =
    !isIntro && !isOutro
      ? timeline.rounds.find(
          (r) => globalMs >= r.startMs && globalMs < r.endMs
        ) ?? timeline.rounds[timeline.rounds.length - 1]
      : undefined;

  const isNeonMode = activeRound?.round.nailFinish === 'neon';

  ctx.save();
  ctx.scale(scaleX, scaleY);

  drawBackdrop(ctx, settings.backdrop, assets, globalMs, isNeonMode);

  if (isIntro) {
    drawIntroFrame(
      ctx,
      assets,
      settings,
      globalMs - timeline.introStartMs,
      timeline.introEndMs - timeline.introStartMs
    );
  } else if (isOutro) {
    drawOutroFrame(ctx, settings, globalMs - timeline.outroStartMs);
  } else if (activeRound) {
    drawRoundFrame(ctx, activeRound, assets, settings, globalMs);
  }

  drawChannelWatermark(ctx, settings.channelName);

  const totalP = Math.min(1, Math.max(0, globalMs / timeline.totalDurationMs));
  ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
  ctx.fillRect(0, 0, STAGE_W, 8);
  ctx.fillStyle = '#f43f5e';
  ctx.fillRect(0, 0, STAGE_W * totalP, 8);

  if (options?.includeSafeZone && settings.showSafeZone) {
    drawSafeZoneOverlay(ctx);
  }

  ctx.restore();
}
