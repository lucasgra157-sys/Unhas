import React, { useEffect, useRef } from 'react';
import {
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { renderShortsFrame } from '../lib/canvasRenderer';
import { CompiledTimeline } from '../lib/shortsTimeline';
import { LoadedNailAssets, ProjectSettings } from '../types/shorts';

interface ShortsPreviewStageProps {
  timeline: CompiledTimeline;
  assets: LoadedNailAssets;
  settings: ProjectSettings;
  currentMs: number;
  isPlaying: boolean;
  isExporting: boolean;
  exportPercent: number;
  onTogglePlay: () => void;
  onRestart: () => void;
  onSeek: (ms: number) => void;
  onSpeedChange: (speed: 1 | 1.25 | 1.5) => void;
  onToggleSafeZone: () => void;
}

function formatTime(ms: number): string {
  const totalSec = Math.max(0, ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = (totalSec % 60).toFixed(1).padStart(4, '0');
  return `${String(mins).padStart(2, '0')}:${secs}`;
}

export const ShortsPreviewStage: React.FC<ShortsPreviewStageProps> = ({
  timeline,
  assets,
  settings,
  currentMs,
  isPlaying,
  isExporting,
  exportPercent,
  onTogglePlay,
  onRestart,
  onSeek,
  onSpeedChange,
  onToggleSafeZone,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    renderShortsFrame(
      ctx,
      canvas.width,
      canvas.height,
      timeline,
      assets,
      settings,
      currentMs,
      { includeSafeZone: true }
    );
  }, [timeline, assets, settings, currentMs]);

  return (
    <section className="flex flex-col items-center justify-between h-full min-h-0 px-4 py-4 bg-slate-100/70">
      {/* Quiet metadata header above stage (no pills) */}
      <div className="w-full max-w-[460px] flex items-center justify-between gap-4 mb-2 text-xs text-slate-500">
        <div className="flex items-center gap-2 truncate tabular-nums">
          <span>Vertical 9:16</span>
          <span aria-hidden="true">·</span>
          <span>{settings.resolution.replace('x', '×')}</span>
          <span aria-hidden="true">·</span>
          <span>{settings.fps} FPS</span>
        </div>

        <button
          type="button"
          onClick={onToggleSafeZone}
          className={`inline-flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            settings.showSafeZone
              ? 'bg-rose-50 text-rose-700 border border-rose-200'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
          }`}
          title="Exibir guias da interface do YouTube Shorts"
        >
          {settings.showSafeZone ? (
            <Eye className="w-3.5 h-3.5" />
          ) : (
            <EyeOff className="w-3.5 h-3.5" />
          )}
          <span>Área Segura</span>
        </button>
      </div>

      {/* Centered 9:16 Stage Canvas */}
      <div className="relative flex-1 min-h-0 w-full flex items-center justify-center">
        <div
          className="relative h-full max-h-[660px] aspect-[9/16] bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
        >
          <canvas
            ref={canvasRef}
            width={720}
            height={1280}
            onClick={onTogglePlay}
            className="w-full h-full block cursor-pointer"
          />

          {isExporting && (
            <div className="absolute inset-0 bg-slate-900/70 flex flex-col items-center justify-center px-6 text-center text-white">
              <p className="font-display text-lg font-bold mb-1">
                Renderizando Short...
              </p>
              <p className="text-sm text-slate-200 mb-4 tabular-nums">
                {exportPercent}% concluído · Gravando áudio e vídeo
              </p>
              <div className="w-full max-w-[220px] h-2 bg-white/20 rounded-full overflow-hidden">
                <div
                  className="h-full bg-rose-500 transition-[width] duration-150"
                  style={{ width: `${exportPercent}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Transport & Scrubber Bar */}
      <div className="w-full max-w-[460px] mt-3 bg-white border border-slate-200 rounded-xl px-3.5 py-2.5">
        <div className="flex items-center gap-3 mb-2">
          <input
            type="range"
            aria-label="Linha do tempo do vídeo"
            min={0}
            max={Math.max(100, timeline.totalDurationMs)}
            step={20}
            value={Math.min(currentMs, timeline.totalDurationMs)}
            onChange={(e) => onSeek(Number(e.target.value))}
            disabled={isExporting}
            className="w-full accent-rose-600 cursor-pointer h-1.5"
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onTogglePlay}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pausar</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Reproduzir</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onRestart}
              disabled={isExporting}
              aria-label="Reiniciar do começo"
              title="Reiniciar do começo"
              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <span className="font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
            {formatTime(currentMs)} / {formatTime(timeline.totalDurationMs)}
          </span>

          {/* Speed Segmented Control */}
          <div
            role="group"
            aria-label="Velocidade da animação"
            className="flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-lg"
          >
            {([1, 1.25, 1.5] as const).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => onSpeedChange(spd)}
                className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                  settings.speed === spd
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {String(spd).replace('.', ',')}×
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
