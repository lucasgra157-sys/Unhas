import React, { useRef } from 'react';
import { Upload, X } from 'lucide-react';
import { REAL_BACKDROP_PATHS } from '../lib/nailAssets';
import {
  AudioSettings,
  BackdropTheme,
  ExportFps,
  ExportResolution,
  ProjectSettings,
} from '../types/shorts';

interface AudioStylePanelProps {
  settings: ProjectSettings;
  audio: AudioSettings;
  onUpdateSettings: (next: ProjectSettings) => void;
  onUpdateAudio: (next: AudioSettings) => void;
}

const BACKDROP_OPTIONS: {
  id: BackdropTheme;
  label: string;
  swatch: string;
  image?: string;
}[] = [
  {
    id: 'salon',
    label: 'Salão de Beleza',
    swatch: 'linear-gradient(135deg, #fce7f3 0%, #fbcfe8 100%)',
    image: REAL_BACKDROP_PATHS.salon,
  },
  {
    id: 'vanity',
    label: 'Penteadeira',
    swatch: 'linear-gradient(135deg, #fef3c7 0%, #fce7f3 100%)',
    image: REAL_BACKDROP_PATHS.vanity,
  },
  {
    id: 'beach',
    label: 'Praia Ensolarada',
    swatch: 'linear-gradient(180deg, #7dd3fc 0%, #fde68a 100%)',
    image: REAL_BACKDROP_PATHS.beach,
  },
  {
    id: 'christmas',
    label: 'Natal Desfocado',
    swatch: 'linear-gradient(180deg, #7f1d1d 0%, #fef2f2 100%)',
    image: REAL_BACKDROP_PATHS.christmas,
  },
  {
    id: 'pastel-dots',
    label: 'Bolinhas Pastel',
    swatch: 'linear-gradient(135deg, #fff1f5 0%, #fefce8 50%, #f0f9ff 100%)',
  },
  {
    id: 'sky-clouds',
    label: 'Céu e Nuvens',
    swatch: 'linear-gradient(180deg, #bae6fd 0%, #e0f2fe 65%, #fef9c3 100%)',
  },
  {
    id: 'confetti-party',
    label: 'Festa Confete',
    swatch: 'linear-gradient(135deg, #fef3c7 0%, #fce7f3 50%, #e0e7ff 100%)',
  },
  {
    id: 'clean-studio',
    label: 'Estúdio Neutro',
    swatch: 'linear-gradient(180deg, #eef2f6 0%, #e2e8f0 100%)',
  },
];

export const AudioStylePanel: React.FC<AudioStylePanelProps> = ({
  settings,
  audio,
  onUpdateSettings,
  onUpdateAudio,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleAudioFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (audio.customAudioUrl) {
      URL.revokeObjectURL(audio.customAudioUrl);
    }
    const url = URL.createObjectURL(file);
    onUpdateAudio({
      ...audio,
      customAudioName: file.name,
      customAudioUrl: url,
    });
    e.target.value = '';
  };

  const clearCustomAudio = () => {
    if (audio.customAudioUrl) {
      URL.revokeObjectURL(audio.customAudioUrl);
    }
    onUpdateAudio({
      ...audio,
      customAudioName: null,
      customAudioUrl: null,
    });
  };

  return (
    <div className="divide-y divide-slate-200">
      {/* 1. Cenário & Identidade do Canal */}
      <div className="p-4 space-y-4">
        <h3 className="font-display text-sm font-bold text-slate-900">
          Cenário e Canal Kids
        </h3>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">
            Cenário do Short (9:16)
          </label>
          <div className="grid grid-cols-2 gap-2">
            {BACKDROP_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  onUpdateSettings({ ...settings, backdrop: opt.id })
                }
                className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                  settings.backdrop === opt.id
                    ? 'border-rose-600 bg-rose-50/60 text-slate-900'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                {opt.image ? (
                  <img
                    src={opt.image}
                    alt={opt.label}
                    className="w-6 h-8 rounded object-cover border border-slate-200 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span
                    className="w-6 h-8 rounded border border-slate-200 shrink-0"
                    style={{ background: opt.swatch }}
                  />
                )}
                <span className="text-xs font-medium truncate">
                  {opt.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="channel-handle"
            className="block text-xs font-medium text-slate-600 mb-1"
          >
            Marca d&apos;água do canal
          </label>
          <input
            id="channel-handle"
            type="text"
            maxLength={32}
            value={settings.channelName}
            onChange={(e) =>
              onUpdateSettings({ ...settings, channelName: e.target.value })
            }
            placeholder="@MeuCanalKids"
            className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-rose-500"
          />
        </div>

        <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={settings.useExtendedColors}
            onChange={(e) =>
              onUpdateSettings({
                ...settings,
                useExtendedColors: e.target.checked,
              })
            }
            className="rounded border-slate-300 accent-rose-600 w-4 h-4"
          />
          <span>Incluir cores extras (Roxo e Turquesa) nos sorteios</span>
        </label>
      </div>

      {/* 2. Abertura e Tela Final */}
      <div className="p-4 space-y-3">
        <h3 className="font-display text-sm font-bold text-slate-900">
          Gancho e Chamada Final
        </h3>

        <label className="flex items-center justify-between text-xs font-medium text-slate-700 cursor-pointer">
          <span>Abertura chamativa (2s)</span>
          <input
            type="checkbox"
            checked={settings.introEnabled}
            onChange={(e) =>
              onUpdateSettings({ ...settings, introEnabled: e.target.checked })
            }
            className="rounded border-slate-300 accent-rose-600 w-4 h-4"
          />
        </label>

        {settings.introEnabled && (
          <div className="space-y-2 pl-2 border-l border-slate-200">
            <input
              type="text"
              maxLength={40}
              value={settings.introTitle}
              onChange={(e) =>
                onUpdateSettings({ ...settings, introTitle: e.target.value })
              }
              placeholder="Título da abertura"
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-rose-500"
            />
            <input
              type="text"
              maxLength={40}
              value={settings.introSubtitle}
              onChange={(e) =>
                onUpdateSettings({ ...settings, introSubtitle: e.target.value })
              }
              placeholder="Subtítulo"
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-rose-500"
            />
          </div>
        )}

        <label className="flex items-center justify-between text-xs font-medium text-slate-700 cursor-pointer pt-1">
          <span>Tela final Inscreva-se (2,6s)</span>
          <input
            type="checkbox"
            checked={settings.outroEnabled}
            onChange={(e) =>
              onUpdateSettings({ ...settings, outroEnabled: e.target.checked })
            }
            className="rounded border-slate-300 accent-rose-600 w-4 h-4"
          />
        </label>

        {settings.outroEnabled && (
          <div className="space-y-2 pl-2 border-l border-slate-200">
            <input
              type="text"
              maxLength={45}
              value={settings.outroTitle}
              onChange={(e) =>
                onUpdateSettings({ ...settings, outroTitle: e.target.value })
              }
              placeholder="Pergunta final"
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-rose-500"
            />
            <input
              type="text"
              maxLength={30}
              value={settings.outroSubtitle}
              onChange={(e) =>
                onUpdateSettings({ ...settings, outroSubtitle: e.target.value })
              }
              placeholder="INSCREVA-SE NO CANAL!"
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-rose-500"
            />
          </div>
        )}
      </div>

      {/* 3. Áudio & Música */}
      <div className="p-4 space-y-3">
        <h3 className="font-display text-sm font-bold text-slate-900">
          Trilha e Efeitos Sonoros
        </h3>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={audio.musicEnabled}
                onChange={(e) =>
                  onUpdateAudio({ ...audio, musicEnabled: e.target.checked })
                }
                className="rounded border-slate-300 accent-rose-600 w-4 h-4"
              />
              <span>Música infantil (Marimba)</span>
            </label>

            <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
              {(['normal', 'upbeat'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onUpdateAudio({ ...audio, musicTempo: t })}
                  className={`px-2 py-0.5 text-[11px] font-medium rounded cursor-pointer ${
                    audio.musicTempo === t
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  {t === 'normal' ? 'Suave' : 'Animado'}
                </button>
              ))}
            </div>
          </div>

          <input
            type="range"
            aria-label="Volume da música"
            min={0}
            max={1}
            step={0.05}
            disabled={!audio.musicEnabled}
            value={audio.musicVolume}
            onChange={(e) =>
              onUpdateAudio({ ...audio, musicVolume: Number(e.target.value) })
            }
            className="w-full accent-rose-600 h-1.5 cursor-pointer"
          />
        </div>

        <div className="space-y-1.5">
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={audio.sfxEnabled}
              onChange={(e) =>
                onUpdateAudio({ ...audio, sfxEnabled: e.target.checked })
              }
              className="rounded border-slate-300 accent-rose-600 w-4 h-4"
            />
            <span>Efeitos sonoros (Pop, Sinos, Vitória)</span>
          </label>
          <input
            type="range"
            aria-label="Volume dos efeitos sonoros"
            min={0}
            max={1}
            step={0.05}
            disabled={!audio.sfxEnabled}
            value={audio.sfxVolume}
            onChange={(e) =>
              onUpdateAudio({ ...audio, sfxVolume: Number(e.target.value) })
            }
            className="w-full accent-rose-600 h-1.5 cursor-pointer"
          />
        </div>

        {/* Optional Custom Audio/Voiceover File */}
        <div className="pt-1">
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            onChange={handleAudioFile}
            className="hidden"
          />
          {audio.customAudioName ? (
            <div className="p-2 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-700 truncate">
                  {audio.customAudioName}
                </span>
                <button
                  type="button"
                  onClick={clearCustomAudio}
                  aria-label="Remover áudio importado"
                  className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <input
                type="range"
                aria-label="Volume do áudio importado"
                min={0}
                max={1}
                step={0.05}
                value={audio.customAudioVolume}
                onChange={(e) =>
                  onUpdateAudio({
                    ...audio,
                    customAudioVolume: Number(e.target.value),
                  })
                }
                className="w-full accent-rose-600 h-1.5 cursor-pointer"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-dashed border-slate-300 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Importar narração ou música (.mp3 / .wav)</span>
            </button>
          )}
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={audio.voicePreviewEnabled}
            onChange={(e) =>
              onUpdateAudio({
                ...audio,
                voicePreviewEnabled: e.target.checked,
              })
            }
            className="rounded border-slate-300 accent-rose-600 w-4 h-4"
          />
          <span>Ler frases em voz alta na prévia (Voz do navegador)</span>
        </label>
      </div>

      {/* 4. Export Quality */}
      <div className="p-4 space-y-3">
        <h3 className="font-display text-sm font-bold text-slate-900">
          Qualidade de Exportação
        </h3>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Resolução
            </label>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              {(['720x1280', '1080x1920'] as ExportResolution[]).map((res) => (
                <button
                  key={res}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ ...settings, resolution: res })
                  }
                  className={`px-2 py-1 text-xs font-medium rounded-md cursor-pointer tabular-nums ${
                    settings.resolution === res
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  {res === '720x1280' ? '720p' : '1080p'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Taxa de quadros
            </label>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              {([30, 60] as ExportFps[]).map((fps) => (
                <button
                  key={fps}
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, fps })}
                  className={`px-2 py-1 text-xs font-medium rounded-md cursor-pointer tabular-nums ${
                    settings.fps === fps
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  {fps} FPS
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
