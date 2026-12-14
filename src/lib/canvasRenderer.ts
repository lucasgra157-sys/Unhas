import { COLOR_META } from './nailAssets';
import {
  CompiledTimeline,
  ROUND_PHASES,
  RoundCompiledData,
} from './shortsTimeline';
import {
  BackdropTheme,
  LoadedNailAssets,
  ProjectSettings,
} from '../types/shorts';

const STAGE_W = 720;
const STAGE_H = 1280;
const NAIL_SCALE_K = 1.2;

// Overshoot spring easing matching cubic-bezier(.3, 1.3, .5, 1)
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

function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  theme: BackdropTheme,
  timeMs: number
) {
  const drift = (timeMs * 0.015) % 120;

  if (theme === 'clean-studio') {
    const grad = ctx.createLinearGradient(0, 0, 0, STAGE_H);
    grad.addColorStop(0, '#eef2f6');
    grad.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    return;
  }

  if (theme === 'pastel-dots') {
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
    return;
  }

  if (theme === 'sky-clouds') {
    const grad = ctx.createLinearGradient(0, 0, 0, STAGE_H);
    grad.addColorStop(0, '#bae6fd');
    grad.addColorStop(0.55, '#e0f2fe');
    grad.addColorStop(1, '#fef9c3');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);

    // Soft clouds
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
    return;
  }

  // confetti-party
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
    const py = (((i * 97) + timeMs * 0.03) % (STAGE_H + 60)) - 30;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate((i * 0.7 + timeMs * 0.001));
    ctx.fillStyle = confettiColors[i % confettiColors.length];
    ctx.fillRect(-10, -5, 20, 10);
    ctx.restore();
  }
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

  // Decorative background hand silhouette peeking gently
  const handImg = assets.hands.light;
  const HH = 620;
  const HW = HH * assets.ratio;
  const HL = (STAGE_W - HW) / 2;
  const HT = 520 + (1 - enter) * 140;
  ctx.drawImage(handImg, HL, HT, HW, HH);

  // Sample 5 colorful stickers on intro hand
  const sampleStickers = [0, 3, 6, 7, 12];
  assets.nails.forEach((n, idx) => {
    const st = assets.stickers[sampleStickers[idx]];
    if (!st) return;
    const sx = HL + n.x * HW;
    const sy = HT + n.y * HH;
    const sw = n.l * HH * NAIL_SCALE_K;
    const sh = n.w * HH * NAIL_SCALE_K;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate((n.a * Math.PI) / 180);
    ctx.drawImage(st.image, -sw / 2, -sh / 2, sw, sh);
    ctx.restore();
  });

  // Top Hook Card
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

  // Big thumbs-up / star medallion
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

  // Subscribe CTA pill inside video frame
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

function drawRoundFrame(
  ctx: CanvasRenderingContext2D,
  compiled: RoundCompiledData,
  assets: LoadedNailAssets,
  settings: ProjectSettings,
  globalMs: number
) {
  const speed = settings.speed;
  const localMs = (globalMs - compiled.startMs) * speed;
  const { round, items, sparkles } = compiled;

  const HH = 780;
  const HW = HH * assets.ratio;
  const HL = (STAGE_W - HW) / 2;
  const HT = 255;

  const SL = assets.nails.map((n) => ({
    x: HL + n.x * HW,
    y: HT + n.y * HH,
    w: n.l * HH * NAIL_SCALE_K,
    h: n.w * HH * NAIL_SCALE_K,
    a: n.a,
  }));

  const PW = SL.reduce((s, q) => s + q.w, 0) / 5;
  const PH = SL.reduce((s, q) => s + q.h, 0) / 5;

  // Fade out at very end of round
  const fadeAlpha =
    localMs >= ROUND_PHASES.FADE_START
      ? Math.max(
          0,
          1 -
            (localMs - ROUND_PHASES.FADE_START) /
              (ROUND_PHASES.DURATION - ROUND_PHASES.FADE_START)
        )
      : 1;

  // 1. Hand illustration (matching original HT=255, HH=780)
  const handImg = assets.hands[round.skinTone];
  ctx.save();
  ctx.drawImage(handImg, HL, HT, HW, HH);
  ctx.restore();

  // 2. Top Challenge Card (model mini-hand OR color counting dots)
  const cardProgress = Math.min(1, localMs / ROUND_PHASES.CARD_IN_END);
  const cardEase = easeOutBack(cardProgress);
  const cardOpacity =
    localMs >= ROUND_PHASES.FADE_START
      ? fadeAlpha
      : Math.min(1, localMs / 240);

  if (cardOpacity > 0.01) {
    ctx.save();
    ctx.globalAlpha = cardOpacity;
    const cardTop = 34 - (1 - cardEase) * 280;

    if (round.mode === 'model') {
      const mhH = 210;
      const mhW = (HW * mhH) / HH;
      const cardW = mhW + 44;
      const cardH = mhH + 32;
      const cardX = (STAGE_W - cardW) / 2;

      ctx.shadowColor = 'rgba(0,0,0,0.18)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = '#ffffff';
      drawRoundedRect(ctx, cardX, cardTop, cardW, cardH, 22);
      ctx.fill();
      ctx.shadowColor = 'transparent';

      const mx = cardX + 22;
      const my = cardTop + 16;
      ctx.drawImage(handImg, mx, my, mhW, mhH);

      assets.nails.forEach((n, j) => {
        const st = assets.stickers[round.plan[j]];
        if (!st) return;
        const sw = n.l * mhH * NAIL_SCALE_K;
        const sh = n.w * mhH * NAIL_SCALE_K;
        ctx.save();
        ctx.translate(mx + n.x * mhW, my + n.y * mhH);
        ctx.rotate((n.a * Math.PI) / 180);
        ctx.drawImage(st.image, -sw / 2, -sh / 2, sw, sh);
        ctx.restore();
      });
    } else {
      const groups = round.colorGroups;
      const dotSize = 68;
      const gap = 28;
      const innerW = groups.length * dotSize + Math.max(0, groups.length - 1) * gap;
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

        // Glossy color dot matching original CSS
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

  // 3. Kid-friendly hook subtitle bar below the card (when provided)
  if (round.hookText.trim() && localMs < ROUND_PHASES.COMPLETE_START + 400) {
    const textAlpha = Math.min(1, localMs / 300) * fadeAlpha;
    ctx.save();
    ctx.globalAlpha = textAlpha;
    ctx.font = '800 26px "Plus Jakarta Sans", system-ui, sans-serif';
    const textW = Math.min(620, ctx.measureText(round.hookText).width + 44);
    const barY = round.mode === 'model' ? 286 : 204;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    drawRoundedRect(ctx, (STAGE_W - textW) / 2, barY, textW, 44, 14);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(round.hookText, STAGE_W / 2, barY + 23);
    ctx.restore();
  }

  // 4. Stickers (tray + flying + placed), sorted so active/placed nails render on top
  const renderOrder = [...items].sort((a, b) => {
    const za = a.stepOrder >= 0 && localMs >= ROUND_PHASES.NAIL_START + a.stepOrder * ROUND_PHASES.NAIL_STEP_MS ? 10 + a.stepOrder : 1;
    const zb = b.stepOrder >= 0 && localMs >= ROUND_PHASES.NAIL_START + b.stepOrder * ROUND_PHASES.NAIL_STEP_MS ? 10 + b.stepOrder : 1;
    return za - zb;
  });

  let activeStepLabel: { text: string; colorHex: string; alpha: number } | null = null;

  for (const item of renderOrder) {
    const sticker = assets.stickers[item.stickerIndex];
    if (!sticker) continue;

    // Appearance animation from tray
    const appearElapsed = Math.max(0, localMs - item.appearDelayMs);
    const appearP = Math.min(1, appearElapsed / 420);
    const appearEase = easeOutBack(appearP);

    let x = item.x;
    let y = item.y + (1 - appearEase) * 120;
    let angle = item.angle;
    let w = PW * (0.2 + 0.8 * appearEase);
    let h = PH * (0.2 + 0.8 * appearEase);
    let opacity = Math.min(1, appearP * 1.4) * fadeAlpha;

    // Flight animation onto assigned nail
    if (item.assignedNailIdx !== null && item.stepOrder >= 0) {
      const flyStart =
        ROUND_PHASES.NAIL_START + item.stepOrder * ROUND_PHASES.NAIL_STEP_MS;
      if (localMs >= flyStart) {
        const flyP = Math.min(1, (localMs - flyStart) / ROUND_PHASES.NAIL_FLY_MS);
        const flyEase = easeOutBack(flyP);
        const target = SL[item.assignedNailIdx];

        x = item.x + (target.x - item.x) * flyEase;
        y = item.y + (target.y - item.y) * flyEase;

        // Shortest angular interpolation
        let dAngle = target.a - item.angle;
        while (dAngle > 180) dAngle -= 360;
        while (dAngle < -180) dAngle += 360;
        angle = item.angle + dAngle * flyEase;

        w = PW + (target.w - PW) * flyEase;
        h = PH + (target.h - PH) * flyEase;

        // Educational popup label while sticker lands
        if (round.showEducationalLabels && localMs < flyStart + ROUND_PHASES.NAIL_STEP_MS + 150) {
          const labelElapsed = localMs - flyStart - 220;
          if (labelElapsed > 0) {
            const labelAlpha =
              labelElapsed < 140
                ? labelElapsed / 140
                : Math.max(0, 1 - (labelElapsed - 420) / 280);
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

    if (opacity <= 0.01) continue;

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(x, y);
    ctx.rotate((angle * Math.PI) / 180);
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
    ctx.drawImage(sticker.image, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  // 5. Educational counting + color callout pill
  if (activeStepLabel && localMs < ROUND_PHASES.COMPLETE_START) {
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

    // Small color dot on left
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

  // 6. Sparkle particles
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

  // 7. Completion Badge ("✓ Pronto!")
  if (localMs >= ROUND_PHASES.COMPLETE_START) {
    const bp = Math.min(1, (localMs - ROUND_PHASES.COMPLETE_START) / 400);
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
  // Right-side YouTube Shorts action stack (Like, Dislike, Comment, Share)
  ctx.strokeStyle = 'rgba(225, 29, 72, 0.55)';
  ctx.fillStyle = 'rgba(225, 29, 72, 0.08)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  drawRoundedRect(ctx, STAGE_W - 108, 610, 88, 430, 18);
  ctx.fill();
  ctx.stroke();

  // Bottom YouTube Shorts title/channel caption zone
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

  ctx.save();
  ctx.scale(scaleX, scaleY);

  // Background
  drawBackdrop(ctx, settings.backdrop, globalMs);

  // Segment dispatch
  if (settings.introEnabled && globalMs < timeline.introEndMs) {
    drawIntroFrame(
      ctx,
      assets,
      settings,
      globalMs - timeline.introStartMs,
      timeline.introEndMs - timeline.introStartMs
    );
  } else if (settings.outroEnabled && globalMs >= timeline.outroStartMs) {
    drawOutroFrame(ctx, settings, globalMs - timeline.outroStartMs);
  } else {
    const activeRound =
      timeline.rounds.find(
        (r) => globalMs >= r.startMs && globalMs < r.endMs
      ) ?? timeline.rounds[timeline.rounds.length - 1];

    if (activeRound) {
      drawRoundFrame(ctx, activeRound, assets, settings, globalMs);
    }
  }

  // Channel handle watermark
  drawChannelWatermark(ctx, settings.channelName);

  // Subtle top progress bar across whole Short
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
