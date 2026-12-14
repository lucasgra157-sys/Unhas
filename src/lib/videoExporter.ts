import { KidsAudioEngine } from './audioEngine';
import { renderShortsFrame } from './canvasRenderer';
import { CompiledTimeline } from './shortsTimeline';
import {
  ExportedVideo,
  LoadedNailAssets,
  ProjectSettings,
} from '../types/shorts';

export interface ExportProgress {
  percent: number;
  currentMs: number;
  totalMs: number;
}

function pickSupportedMimeType(): { mimeType: string; ext: string } {
  const candidates = [
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
    { mimeType: 'video/mp4', ext: 'mp4' },
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: 'video/webm', ext: 'webm' };
}

export async function recordShortsVideo(params: {
  timeline: CompiledTimeline;
  assets: LoadedNailAssets;
  settings: ProjectSettings;
  audio: KidsAudioEngine;
  onProgress: (p: ExportProgress) => void;
  signal: AbortSignal;
}): Promise<ExportedVideo> {
  const { timeline, assets, settings, audio, onProgress, signal } = params;

  const [width, height] =
    settings.resolution === '1080x1920' ? [1080, 1920] : [720, 1280];

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Contexto Canvas 2D indisponível neste navegador.');
  }

  // Render first frame before capture starts
  renderShortsFrame(ctx, width, height, timeline, assets, settings, 0, {
    includeSafeZone: false,
  });

  const videoStream = canvas.captureStream(settings.fps);
  const audioTrack = audio.getRecordingAudioTrack();
  const combinedStream = new MediaStream();

  videoStream.getVideoTracks().forEach((t) => combinedStream.addTrack(t));
  if (audioTrack) {
    combinedStream.addTrack(audioTrack);
  }

  const { mimeType, ext } = pickSupportedMimeType();
  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: settings.resolution === '1080x1920' ? 6_000_000 : 3_800_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  return new Promise<ExportedVideo>((resolve, reject) => {
    let rafId = 0;
    const firedCues = new Set<string>();

    const cleanup = () => {
      cancelAnimationFrame(rafId);
      audio.stopMusic();
      videoStream.getTracks().forEach((t) => t.stop());
    };

    const onAbort = () => {
      cleanup();
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
      reject(new Error('Exportação cancelada.'));
    };

    signal.addEventListener('abort', onAbort, { once: true });

    recorder.onerror = () => {
      signal.removeEventListener('abort', onAbort);
      cleanup();
      reject(new Error('Erro durante a gravação do vídeo.'));
    };

    recorder.onstop = () => {
      signal.removeEventListener('abort', onAbort);
      cleanup();
      if (signal.aborted) return;

      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const stamp = new Date().toISOString().slice(11, 19).replace(/:/g, '');
      resolve({
        id: `exp_${Date.now()}`,
        filename: `shorts-estudio-unhas-${stamp}.${ext}`,
        url,
        mimeType,
        sizeBytes: blob.size,
        durationSec: timeline.totalDurationMs / 1000,
        resolution: settings.resolution,
        createdAt: Date.now(),
      });
    };

    audio.startMusic(true); // route into MediaStream without blasting speakers
    recorder.start(200);

    const startPerf = performance.now();

    const step = (now: number) => {
      if (signal.aborted) return;
      const elapsedMs = now - startPerf;

      // Trigger SFX cues synced to elapsed video timestamp
      for (const cue of timeline.allCues) {
        if (cue.timeMs <= elapsedMs && !firedCues.has(cue.id)) {
          firedCues.add(cue.id);
          if (cue.type === 'pop') audio.playPop();
          else if (cue.type === 'land') audio.playLand(cue.stepIndex ?? 0);
          else if (cue.type === 'success') audio.playSuccess();
        }
      }

      const clampedMs = Math.min(elapsedMs, timeline.totalDurationMs);
      renderShortsFrame(
        ctx,
        width,
        height,
        timeline,
        assets,
        settings,
        clampedMs,
        { includeSafeZone: false }
      );

      onProgress({
        percent: Math.min(100, Math.round((clampedMs / timeline.totalDurationMs) * 100)),
        currentMs: clampedMs,
        totalMs: timeline.totalDurationMs,
      });

      if (elapsedMs < timeline.totalDurationMs) {
        rafId = requestAnimationFrame(step);
      } else {
        // Brief tail frame so final audio settles
        setTimeout(() => {
          if (recorder.state !== 'inactive') {
            recorder.stop();
          }
        }, 120);
      }
    };

    rafId = requestAnimationFrame(step);
  });
}
