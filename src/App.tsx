import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { AudioStylePanel } from './components/AudioStylePanel';
import { ExportsPanel } from './components/ExportsPanel';
import { RoundEditorPanel } from './components/RoundEditorPanel';
import { SeoToolPanel } from './components/SeoToolPanel';
import { ShortsPreviewStage } from './components/ShortsPreviewStage';
import { StudioNavSection, TopBar } from './components/TopBar';
import { KidsAudioEngine } from './lib/audioEngine';
import {
  createDefaultPlaylist,
  createRoundFromMode,
  createSequenceForDuration,
  loadNailStudioAssets,
} from './lib/nailAssets';
import {
  MAX_VIDEO_DURATION_MS,
  compileShortsTimeline,
  computeMaxRoundsForSettings,
  estimateTotalDurationMs,
} from './lib/shortsTimeline';
import { recordShortsVideo } from './lib/videoExporter';
import {
  AudioSettings,
  ChallengeMode,
  CharacterHand,
  ExportedVideo,
  LoadedNailAssets,
  NailFinish,
  NailShape,
  ProjectSettings,
  RoundConfig,
  SkinTone,
  StickerCollection,
} from './types/shorts';

const INITIAL_SETTINGS: ProjectSettings = {
  channelName: '@EstudioKidsOficial',
  introEnabled: true,
  introTitle: 'Desafio das Unhas!',
  introSubtitle: 'Você consegue acertar as cores?',
  outroEnabled: true,
  outroTitle: 'Qual cor foi a sua favorita?',
  outroSubtitle: 'INSCREVA-SE NO CANAL!',
  backdrop: 'salon',
  speed: 1,
  useExtendedColors: false,
  resolution: '720x1280',
  fps: 30,
  showSafeZone: false,
};

const INITIAL_AUDIO: AudioSettings = {
  musicEnabled: true,
  musicVolume: 0.4,
  musicTempo: 'normal',
  sfxEnabled: true,
  sfxVolume: 0.75,
  voicePreviewEnabled: false,
  customAudioName: null,
  customAudioUrl: null,
  customAudioVolume: 0.8,
};

export default function App() {
  const [assets, setAssets] = useState<LoadedNailAssets | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [rounds, setRounds] = useState<RoundConfig[]>([]);
  const [selectedRoundId, setSelectedRoundId] = useState<string>('');
  const [settings, setSettings] = useState<ProjectSettings>(INITIAL_SETTINGS);
  const [audioSettings, setAudioSettings] =
    useState<AudioSettings>(INITIAL_AUDIO);

  const [activeSection, setActiveSection] =
    useState<StudioNavSection>('scenes');
  const [mobileView, setMobileView] = useState<'preview' | StudioNavSection>(
    'preview'
  );
  const [rightTab, setRightTab] = useState<'style-audio' | 'seo' | 'exports'>(
    'style-audio'
  );

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [currentMs, setCurrentMs] = useState<number>(0);

  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportPercent, setExportPercent] = useState<number>(0);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportsList, setExportsList] = useState<ExportedVideo[]>([]);

  const audioEngineRef = useRef<KidsAudioEngine | null>(null);
  if (!audioEngineRef.current) {
    audioEngineRef.current = new KidsAudioEngine();
  }

  const exportAbortRef = useRef<AbortController | null>(null);
  const lastFramePerfRef = useRef<number | null>(null);
  const prevMsRef = useRef<number>(0);
  const musicStartedRef = useRef<boolean>(false);

  const initAssets = useCallback(() => {
    setLoadError(null);
    loadNailStudioAssets()
      .then((loaded) => {
        setAssets(loaded);
        const initial = createDefaultPlaylist(loaded, false);
        setRounds(initial);
        setSelectedRoundId(initial[0].id);
      })
      .catch((err: unknown) => {
        setLoadError(
          err instanceof Error ? err.message : 'Erro ao carregar anexo.'
        );
      });
  }, []);

  useEffect(() => {
    initAssets();
  }, [initAssets]);

  // Sync audio settings with engine
  useEffect(() => {
    void audioEngineRef.current?.updateSettings(audioSettings);
  }, [audioSettings]);

  // Clean up audio & object URLs on unmount
  useEffect(() => {
    const engine = audioEngineRef.current;
    return () => {
      engine?.stopMusic();
    };
  }, []);

  const timeline = useMemo(() => {
    if (!assets || rounds.length === 0) return null;
    return compileShortsTimeline(rounds, assets, settings);
  }, [assets, rounds, settings]);

  // Keep currentMs within timeline bounds if rounds change
  useEffect(() => {
    if (!timeline) return;
    setCurrentMs((prev) =>
      prev > timeline.totalDurationMs ? 0 : prev
    );
  }, [timeline]);

  // Playback animation loop
  useEffect(() => {
    if (!timeline || !isPlaying || isExporting) {
      lastFramePerfRef.current = null;
      return;
    }

    let rafId = 0;

    const tick = (now: number) => {
      if (lastFramePerfRef.current === null) {
        lastFramePerfRef.current = now;
      }
      const delta = Math.min(80, now - lastFramePerfRef.current);
      lastFramePerfRef.current = now;

      setCurrentMs((prev) => {
        const next = prev + delta;
        const total = timeline.totalDurationMs;

        // Fire SFX cues crossed in [prev, next)
        const engine = audioEngineRef.current;
        if (engine && musicStartedRef.current) {
          for (const cue of timeline.allCues) {
            if (cue.timeMs >= prev && cue.timeMs < next) {
              if (cue.type === 'pop') engine.playPop();
              else if (cue.type === 'land') engine.playLand(cue.stepIndex ?? 0);
              else if (cue.type === 'success') engine.playSuccess();
              else if (cue.type === 'voice' && cue.text) {
                engine.speakPreview(cue.text, true);
              }
            }
          }
        }

        if (next >= total) {
          prevMsRef.current = 0;
          return 0;
        }
        prevMsRef.current = next;
        return next;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [timeline, isPlaying, isExporting]);

  const handleTogglePlay = () => {
    const engine = audioEngineRef.current;
    if (!isPlaying) {
      musicStartedRef.current = true;
      engine?.startMusic(false);
      setIsPlaying(true);
    } else {
      engine?.stopMusic();
      musicStartedRef.current = false;
      setIsPlaying(false);
    }
  };

  const handleRestart = () => {
    setCurrentMs(0);
    prevMsRef.current = 0;
    if (!isPlaying) {
      musicStartedRef.current = true;
      audioEngineRef.current?.startMusic(false);
      setIsPlaying(true);
    }
  };

  const handleSeek = (ms: number) => {
    setCurrentMs(ms);
    prevMsRef.current = ms;
  };

  const handleJumpToRound = (roundId: string) => {
    if (!timeline) return;
    const found = timeline.rounds.find((r) => r.round.id === roundId);
    if (found) {
      setCurrentMs(found.startMs + 20);
      prevMsRef.current = found.startMs + 20;
    }
  };

  const canAddMore = useMemo(() => {
    return (
      estimateTotalDurationMs(rounds.length + 1, settings) <=
      MAX_VIDEO_DURATION_MS
    );
  }, [rounds.length, settings]);

  const handleSelectNavSection = (section: StudioNavSection) => {
    setActiveSection(section);
    setMobileView(section);
    if (section === 'style-audio') setRightTab('style-audio');
    if (section === 'seo') setRightTab('seo');
    if (section === 'exports') setRightTab('exports');
  };

  const handleAddRound = () => {
    if (!assets || !canAddMore) return;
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
      'two-hands',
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
    const shapes: NailShape[] = ['original', 'almond', 'stiletto', 'ballerina', 'giant'];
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
    const i = rounds.length;
    const nextRound = createRoundFromMode(
      assets,
      modes[i % modes.length],
      tones[i % tones.length],
      settings.useExtendedColors,
      {
        characterHand: hands[i % hands.length],
        nailFinish: finishes[i % finishes.length],
        nailShape: shapes[i % shapes.length],
        collection: collections[i % collections.length],
      }
    );
    setRounds((prev) => [...prev, nextRound]);
    setSelectedRoundId(nextRound.id);
  };

  const handleApplyDurationPreset = (targetMs: number) => {
    if (!assets) return;
    const generated = createSequenceForDuration(assets, targetMs, {
      speed: settings.speed,
      introEnabled: settings.introEnabled,
      outroEnabled: settings.outroEnabled,
      useExtendedColors: settings.useExtendedColors,
    });
    setRounds(generated);
    if (generated[0]) {
      setSelectedRoundId(generated[0].id);
      setCurrentMs(0);
      prevMsRef.current = 0;
    }
  };

  const handleTrimToMaxDuration = () => {
    const maxRounds = computeMaxRoundsForSettings(settings);
    if (rounds.length <= maxRounds) return;
    const trimmed = rounds.slice(0, maxRounds);
    setRounds(trimmed);
    if (!trimmed.some((r) => r.id === selectedRoundId) && trimmed[0]) {
      setSelectedRoundId(trimmed[0].id);
    }
    setCurrentMs(0);
    prevMsRef.current = 0;
  };

  const handleRandomizeAll = () => {
    if (!assets) return;
    const tones: SkinTone[] = ['light', 'tan', 'brown'];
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
    const hands: CharacterHand[] = [
      'standard',
      'princess',
      'mermaid',
      'kitty',
      'baby',
      'two-hands',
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
    const fresh = rounds.map((_, idx) =>
      createRoundFromMode(
        assets,
        modes[(idx + Math.floor(Math.random() * 3)) % modes.length],
        tones[idx % tones.length],
        settings.useExtendedColors,
        {
          characterHand: hands[idx % hands.length],
          nailFinish: finishes[(idx + 1) % finishes.length],
          nailShape: shapes[idx % shapes.length],
          collection: collections[idx % collections.length],
        }
      )
    );
    setRounds(fresh);
    if (fresh[0]) {
      setSelectedRoundId(fresh[0].id);
      setCurrentMs(0);
    }
  };

  const handleUpdateRound = (id: string, next: RoundConfig) => {
    setRounds((prev) => prev.map((r) => (r.id === id ? next : r)));
  };

  const handleDuplicateRound = (id: string) => {
    if (!canAddMore) return;
    const idx = rounds.findIndex((r) => r.id === id);
    if (idx === -1) return;
    const source = rounds[idx];
    const clone: RoundConfig = {
      ...source,
      id: `round_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      plan: [...source.plan],
      wrongSwap: source.wrongSwap ? { ...source.wrongSwap } : undefined,
      duelConfig: source.duelConfig
        ? { ...source.duelConfig, altPlan: [...source.duelConfig.altPlan] }
        : undefined,
      colorGroups: source.colorGroups.map((g) => ({ ...g })),
    };
    const next = [...rounds];
    next.splice(idx + 1, 0, clone);
    setRounds(next);
    setSelectedRoundId(clone.id);
  };

  const handleDeleteRound = (id: string) => {
    if (rounds.length <= 1) return;
    const next = rounds.filter((r) => r.id !== id);
    setRounds(next);
    if (selectedRoundId === id && next[0]) {
      setSelectedRoundId(next[0].id);
    }
  };

  const handleMoveRound = (id: string, dir: -1 | 1) => {
    const idx = rounds.findIndex((r) => r.id === id);
    if (idx === -1) return;
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= rounds.length) return;
    const next = [...rounds];
    const [removed] = next.splice(idx, 1);
    next.splice(targetIdx, 0, removed);
    setRounds(next);
  };

  const handleStartExport = async () => {
    if (!timeline || !assets || isExporting) return;

    // Pause live preview cleanly before recording
    audioEngineRef.current?.stopMusic();
    musicStartedRef.current = false;
    setIsPlaying(false);
    setExportError(null);
    setExportPercent(0);
    setIsExporting(true);

    const controller = new AbortController();
    exportAbortRef.current = controller;

    try {
      const exported = await recordShortsVideo({
        timeline,
        assets,
        settings,
        audio: audioEngineRef.current!,
        onProgress: (p) => setExportPercent(p.percent),
        signal: controller.signal,
      });

      setExportsList((prev) => [exported, ...prev]);
      setRightTab('exports');
      setActiveSection('exports');
      setMobileView('exports');
    } catch (err: unknown) {
      if (!controller.signal.aborted) {
        setExportError(
          err instanceof Error
            ? err.message
            : 'Não foi possível exportar o vídeo neste navegador.'
        );
      }
    } finally {
      setIsExporting(false);
      exportAbortRef.current = null;
    }
  };

  const handleCancelExport = () => {
    exportAbortRef.current?.abort();
  };

  const handleDeleteExport = (id: string) => {
    setExportsList((prev) => {
      const target = prev.find((v) => v.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((v) => v.id !== id);
    });
  };

  if (loadError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-4">
          <h1 className="font-display text-lg font-bold text-slate-900">
            Erro ao carregar o Estúdio de Unhas
          </h1>
          <p className="text-sm text-slate-600">{loadError}</p>
          <button
            type="button"
            onClick={initAssets}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-rose-600 rounded-lg hover:bg-rose-700 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Tentar novamente</span>
          </button>
        </div>
      </div>
    );
  }

  if (!assets || !timeline) {
    return (
      <div className="h-screen flex flex-col bg-slate-50">
        <div className="h-14 bg-white border-b border-slate-200 px-6 flex items-center">
          <span className="font-display text-lg font-bold text-slate-900">
            Estúdio Shorts Kids
          </span>
        </div>
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center space-y-2">
            <div className="w-8 h-8 border-2 border-slate-200 border-t-rose-600 rounded-full animate-spin mx-auto" />
            <p className="text-sm font-medium text-slate-700">
              Carregando mãos e adesivos do Estúdio de Unhas...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-slate-50 overflow-hidden">
      <TopBar
        activeSection={activeSection}
        onSelectSection={handleSelectNavSection}
        exportsCount={exportsList.length}
        isExporting={isExporting}
        exportPercent={exportPercent}
        onExportClick={handleStartExport}
        onCancelExport={handleCancelExport}
      />

      {exportError && (
        <div className="bg-rose-50 border-b border-rose-200 px-6 py-2 flex items-center justify-between gap-4 text-xs text-rose-800">
          <span>{exportError}</span>
          <button
            type="button"
            onClick={() => setExportError(null)}
            className="font-semibold underline cursor-pointer"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Mobile section switcher */}
      <div className="flex xl:hidden items-center gap-1 p-1.5 bg-white border-b border-slate-200 shrink-0">
        <button
          type="button"
          onClick={() => setMobileView('preview')}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
            mobileView === 'preview'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600'
          }`}
        >
          Prévia
        </button>
        <button
          type="button"
          onClick={() => {
            setMobileView('scenes');
            setActiveSection('scenes');
          }}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
            mobileView === 'scenes'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600'
          }`}
        >
          Cenas
        </button>
        <button
          type="button"
          onClick={() => {
            setMobileView('style-audio');
            setActiveSection('style-audio');
            setRightTab('style-audio');
          }}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
            mobileView === 'style-audio'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600'
          }`}
        >
          Estilo
        </button>
        <button
          type="button"
          onClick={() => {
            setMobileView('seo');
            setActiveSection('seo');
            setRightTab('seo');
          }}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
            mobileView === 'seo'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600'
          }`}
        >
          SEO
        </button>
        <button
          type="button"
          onClick={() => {
            setMobileView('exports');
            setActiveSection('exports');
            setRightTab('exports');
          }}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap tabular-nums ${
            mobileView === 'exports'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600'
          }`}
        >
          Vídeos ({exportsList.length})
        </button>
      </div>

      {/* Main 3-Column Studio Workspace */}
      <main className="flex-1 min-h-0 grid grid-cols-1 xl:grid-cols-[340px_minmax(340px,1fr)_360px]">
        {/* Left: Storyboard & Round Editor */}
        <div
          className={`min-h-0 overflow-hidden ${
            mobileView === 'scenes' ? 'block' : 'hidden xl:block'
          }`}
        >
          <RoundEditorPanel
            assets={assets}
            rounds={rounds}
            selectedRoundId={selectedRoundId}
            useExtendedColors={settings.useExtendedColors}
            totalDurationMs={timeline.totalDurationMs}
            maxDurationMs={MAX_VIDEO_DURATION_MS}
            canAddMore={canAddMore}
            onSelectRound={setSelectedRoundId}
            onJumpToRound={handleJumpToRound}
            onAddRound={handleAddRound}
            onRandomizeAll={handleRandomizeAll}
            onApplyDurationPreset={handleApplyDurationPreset}
            onTrimToMaxDuration={handleTrimToMaxDuration}
            onUpdateRound={handleUpdateRound}
            onDuplicateRound={handleDuplicateRound}
            onDeleteRound={handleDeleteRound}
            onMoveRound={handleMoveRound}
          />
        </div>

        {/* Center: Live 9:16 Shorts Canvas Preview */}
        <div
          className={`min-h-0 overflow-hidden ${
            mobileView === 'preview' ? 'block' : 'hidden xl:block'
          }`}
        >
          <ShortsPreviewStage
            timeline={timeline}
            assets={assets}
            settings={settings}
            currentMs={currentMs}
            isPlaying={isPlaying}
            isExporting={isExporting}
            exportPercent={exportPercent}
            onTogglePlay={handleTogglePlay}
            onRestart={handleRestart}
            onSeek={handleSeek}
            onSpeedChange={(speed) =>
              setSettings((prev) => ({ ...prev, speed }))
            }
            onToggleSafeZone={() =>
              setSettings((prev) => ({
                ...prev,
                showSafeZone: !prev.showSafeZone,
              }))
            }
          />
        </div>

        {/* Right: Style / SEO / Exports Inspector */}
        <aside
          className={`h-full min-h-0 flex-col bg-white border-l border-slate-200 overflow-hidden ${
            mobileView === 'style-audio' ||
            mobileView === 'seo' ||
            mobileView === 'exports'
              ? 'flex'
              : 'hidden xl:flex'
          }`}
        >
          <div className="px-4 pt-3 pb-2 border-b border-slate-200 shrink-0">
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setRightTab('style-audio')}
                className={`py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  rightTab === 'style-audio'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Estilo
              </button>
              <button
                type="button"
                onClick={() => setRightTab('seo')}
                className={`py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  rightTab === 'seo'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                SEO
              </button>
              <button
                type="button"
                onClick={() => setRightTab('exports')}
                className={`py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                  rightTab === 'exports'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Vídeos ({exportsList.length})
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto studio-scroll">
            {rightTab === 'style-audio' ? (
              <AudioStylePanel
                settings={settings}
                audio={audioSettings}
                onUpdateSettings={setSettings}
                onUpdateAudio={setAudioSettings}
              />
            ) : rightTab === 'seo' ? (
              <SeoToolPanel
                rounds={rounds}
                timeline={timeline}
                settings={settings}
              />
            ) : (
              <ExportsPanel
                exportsList={exportsList}
                isExporting={isExporting}
                onStartExport={handleStartExport}
                onDeleteExport={handleDeleteExport}
              />
            )}
          </div>
        </aside>
      </main>
    </div>
  );
}
