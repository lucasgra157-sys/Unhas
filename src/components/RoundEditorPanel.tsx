import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Plus,
  Shuffle,
  Trash2,
} from 'lucide-react';
import {
  ALL_COLORS,
  CLASSIC_COLORS,
  COLOR_META,
  MODE_LABELS,
  SKIN_TONE_LABELS,
  createRoundFromMode,
  deriveColorGroupsFromPlan,
} from '../lib/nailAssets';
import {
  ChallengeMode,
  LoadedNailAssets,
  NailColorKey,
  RoundConfig,
  SkinTone,
} from '../types/shorts';

interface RoundEditorPanelProps {
  assets: LoadedNailAssets;
  rounds: RoundConfig[];
  selectedRoundId: string;
  useExtendedColors: boolean;
  totalDurationMs: number;
  maxDurationMs: number;
  canAddMore: boolean;
  onSelectRound: (id: string) => void;
  onJumpToRound: (id: string) => void;
  onAddRound: () => void;
  onRandomizeAll: () => void;
  onApplyDurationPreset: (targetMs: number) => void;
  onTrimToMaxDuration: () => void;
  onUpdateRound: (id: string, next: RoundConfig) => void;
  onDuplicateRound: (id: string) => void;
  onDeleteRound: (id: string) => void;
  onMoveRound: (id: string, dir: -1 | 1) => void;
}

function formatMinSec(ms: number): string {
  const totalSec = Math.max(0, Math.round(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const FINGER_NAMES = ['Polegar', 'Indicador', 'Médio', 'Anelar', 'Mindinho'];

export const RoundEditorPanel: React.FC<RoundEditorPanelProps> = ({
  assets,
  rounds,
  selectedRoundId,
  useExtendedColors,
  totalDurationMs,
  maxDurationMs,
  canAddMore,
  onSelectRound,
  onJumpToRound,
  onAddRound,
  onRandomizeAll,
  onApplyDurationPreset,
  onTrimToMaxDuration,
  onUpdateRound,
  onDuplicateRound,
  onDeleteRound,
  onMoveRound,
}) => {
  const [editingNailIdx, setEditingNailIdx] = useState<number | null>(null);
  const selectedRound =
    rounds.find((r) => r.id === selectedRoundId) ?? rounds[0];
  const isOverLimit = totalDurationMs > maxDurationMs;
  const durationPercent = Math.min(100, (totalDurationMs / maxDurationMs) * 100);

  const availableColors = useExtendedColors ? ALL_COLORS : CLASSIC_COLORS;

  const handleModeChange = (mode: ChallengeMode) => {
    if (!selectedRound) return;
    const regenerated = createRoundFromMode(
      assets,
      mode,
      selectedRound.skinTone,
      useExtendedColors
    );
    onUpdateRound(selectedRound.id, {
      ...regenerated,
      id: selectedRound.id,
      showEducationalLabels: selectedRound.showEducationalLabels,
    });
    setEditingNailIdx(null);
  };

  const handleSkinChange = (skinTone: SkinTone) => {
    if (!selectedRound) return;
    onUpdateRound(selectedRound.id, { ...selectedRound, skinTone });
  };

  const handleReshuffleStickers = () => {
    if (!selectedRound) return;
    const regenerated = createRoundFromMode(
      assets,
      selectedRound.mode,
      selectedRound.skinTone,
      useExtendedColors
    );
    onUpdateRound(selectedRound.id, {
      ...regenerated,
      id: selectedRound.id,
      hookText: selectedRound.hookText,
      completeText: selectedRound.completeText,
      showEducationalLabels: selectedRound.showEducationalLabels,
    });
    setEditingNailIdx(null);
  };

  const handleSingleColorPick = (color: NailColorKey) => {
    if (!selectedRound) return;
    const regenerated = createRoundFromMode(
      assets,
      'single',
      selectedRound.skinTone,
      useExtendedColors,
      color
    );
    onUpdateRound(selectedRound.id, {
      ...regenerated,
      id: selectedRound.id,
      showEducationalLabels: selectedRound.showEducationalLabels,
    });
  };

  const handlePickStickerForNail = (nailIdx: number, stickerIndex: number) => {
    if (!selectedRound) return;
    const nextPlan = [...selectedRound.plan] as [
      number,
      number,
      number,
      number,
      number,
    ];
    nextPlan[nailIdx] = stickerIndex;
    const nextGroups = deriveColorGroupsFromPlan(nextPlan, assets.stickers);
    onUpdateRound(selectedRound.id, {
      ...selectedRound,
      plan: nextPlan,
      colorGroups: nextGroups,
    });
    setEditingNailIdx(null);
  };

  return (
    <aside className="h-full min-h-0 flex flex-col bg-white border-r border-slate-200 overflow-hidden">
      {/* Section Header */}
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
        <div>
          <h2 className="font-display text-sm font-bold text-slate-900">
            Roteiro de Cenas
          </h2>
          <p className="text-xs text-slate-500 tabular-nums">
            {rounds.length} {rounds.length === 1 ? 'rodada' : 'rodadas'} na sequência
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onRandomizeAll}
            title="Gerar novas rodadas aleatórias"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Sortear</span>
          </button>
          <button
            type="button"
            onClick={onAddRound}
            disabled={!canAddMore}
            title={
              canAddMore
                ? 'Adicionar nova rodada'
                : 'Limite máximo de 2m30s atingido'
            }
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Cena</span>
          </button>
        </div>
      </div>

      {/* Sequence Duration Meter & Quick Presets (up to 2m30s) */}
      <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50/70 space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-slate-600">Duração total</span>
          <span
            className={`font-mono font-semibold tabular-nums ${
              isOverLimit ? 'text-rose-600' : 'text-slate-900'
            }`}
          >
            {formatMinSec(totalDurationMs)} / {formatMinSec(maxDurationMs)}
          </span>
        </div>

        <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
          <div
            className={`h-full transition-[width] duration-200 ${
              isOverLimit ? 'bg-rose-600' : 'bg-slate-900'
            }`}
            style={{ width: `${durationPercent}%` }}
          />
        </div>

        {isOverLimit && (
          <div className="flex items-center justify-between gap-2 text-[11px] text-rose-700">
            <span>Excede 2m30s na velocidade atual.</span>
            <button
              type="button"
              onClick={onTrimToMaxDuration}
              className="font-semibold underline cursor-pointer whitespace-nowrap"
            >
              Ajustar para 2m30s
            </button>
          </div>
        )}

        <div className="flex items-center justify-between gap-1 pt-0.5">
          {(
            [
              { label: '30s', ms: 30_000 },
              { label: '1m', ms: 60_000 },
              { label: '1m30', ms: 90_000 },
              { label: '2m', ms: 120_000 },
              { label: '2m30', ms: 150_000 },
            ] as const
          ).map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => onApplyDurationPreset(preset.ms)}
              className="flex-1 py-1 text-[11px] font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:border-slate-400 hover:text-slate-900 transition-colors cursor-pointer tabular-nums whitespace-nowrap"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto studio-scroll divide-y divide-slate-200">
        {/* Storyboard List */}
        <div className="divide-y divide-slate-100 max-h-[215px] overflow-y-auto studio-scroll">
          {rounds.map((round, idx) => {
            const isActive = round.id === selectedRound?.id;
            return (
              <div
                key={round.id}
                onClick={() => {
                  onSelectRound(round.id);
                  onJumpToRound(round.id);
                }}
                className={`px-4 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  isActive ? 'bg-rose-50/70' : 'hover:bg-slate-50'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span
                      className={`text-sm font-semibold truncate ${
                        isActive ? 'text-rose-700' : 'text-slate-900'
                      }`}
                    >
                      {MODE_LABELS[round.mode]}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 pl-6 truncate">
                    <span>Pele {SKIN_TONE_LABELS[round.skinTone]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      {round.colorGroups.map((g) => (
                        <span
                          key={g.color}
                          className="inline-block w-2 h-2 rounded-full border border-black/15"
                          style={{ backgroundColor: COLOR_META[g.color].hex }}
                          title={`${g.count}× ${COLOR_META[g.color].labelPt}`}
                        />
                      ))}
                    </span>
                  </div>
                </div>

                <div
                  className="flex items-center gap-0.5 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    aria-label="Mover cena para cima"
                    disabled={idx === 0}
                    onClick={() => onMoveRound(round.id, -1)}
                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-25 rounded cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Mover cena para baixo"
                    disabled={idx === rounds.length - 1}
                    onClick={() => onMoveRound(round.id, 1)}
                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-25 rounded cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Duplicar cena"
                    disabled={!canAddMore}
                    onClick={() => onDuplicateRound(round.id)}
                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-25 rounded cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Remover cena"
                    disabled={rounds.length <= 1}
                    onClick={() => onDeleteRound(round.id)}
                    className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-25 rounded cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Active Round Detail Editor */}
        {selectedRound && (
          <div className="p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Editar Cena Selecionada
              </h3>
              <button
                type="button"
                onClick={handleReshuffleStickers}
                className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Sortear adesivos</span>
              </button>
            </div>

            {/* Challenge Mode */}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Tipo de desafio
              </label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                {(['model', 'count', 'single'] as ChallengeMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleModeChange(m)}
                    className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate cursor-pointer ${
                      selectedRound.mode === m
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {m === 'model'
                      ? 'Mão modelo'
                      : m === 'count'
                        ? 'Contagem'
                        : 'Cor única'}
                  </button>
                ))}
              </div>
            </div>

            {/* Single Color Quick Picker when mode === 'single' */}
            {selectedRound.mode === 'single' && (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Cor principal das 5 unhas
                </label>
                <div className="flex flex-wrap gap-2">
                  {availableColors.map((col) => {
                    const isSelected =
                      selectedRound.colorGroups[0]?.color === col;
                    return (
                      <button
                        key={col}
                        type="button"
                        onClick={() => handleSingleColorPick(col)}
                        title={COLOR_META[col].labelPt}
                        className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                          isSelected
                            ? 'border-slate-900 scale-110'
                            : 'border-white shadow-xs hover:scale-105'
                        }`}
                        style={{ backgroundColor: COLOR_META[col].hex }}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {/* Skin Tone */}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Tom de pele da mão
              </label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                {(['light', 'tan', 'brown'] as SkinTone[]).map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    onClick={() => handleSkinChange(tone)}
                    className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      selectedRound.skinTone === tone
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {SKIN_TONE_LABELS[tone]}
                  </button>
                ))}
              </div>
            </div>

            {/* 5-Nail Visual Sticker Customizer */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-600">
                  Adesivos das 5 unhas (clique para trocar)
                </label>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {selectedRound.plan.map((stIdx, nailIdx) => {
                  const st = assets.stickers[stIdx];
                  const isEditing = editingNailIdx === nailIdx;
                  return (
                    <button
                      key={nailIdx}
                      type="button"
                      onClick={() =>
                        setEditingNailIdx(isEditing ? null : nailIdx)
                      }
                      className={`flex flex-col items-center p-1.5 rounded-lg border transition-colors cursor-pointer ${
                        isEditing
                          ? 'border-rose-600 bg-rose-50'
                          : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                      }`}
                    >
                      {st && (
                        <img
                          src={st.src}
                          alt={FINGER_NAMES[nailIdx]}
                          className="w-7 h-10 object-contain"
                          referrerPolicy="no-referrer"
                        />
                      )}
                      <span className="text-[10px] text-slate-500 mt-1 truncate max-w-full">
                        {FINGER_NAMES[nailIdx]}
                      </span>
                    </button>
                  );
                })}
              </div>

              {editingNailIdx !== null && (
                <div className="mt-2 p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-700">
                      Escolher adesivo · {FINGER_NAMES[editingNailIdx]}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingNailIdx(null)}
                      className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      Fechar
                    </button>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5 max-h-40 overflow-y-auto studio-scroll">
                    {assets.stickers.map((st) => {
                      const active =
                        selectedRound.plan[editingNailIdx] === st.index;
                      return (
                        <button
                          key={st.index}
                          type="button"
                          onClick={() =>
                            handlePickStickerForNail(editingNailIdx, st.index)
                          }
                          title={COLOR_META[st.color].labelPt}
                          className={`p-1 rounded-md border flex items-center justify-center cursor-pointer ${
                            active
                              ? 'border-rose-600 bg-white'
                              : 'border-slate-200 bg-white hover:border-slate-400'
                          }`}
                        >
                          <img
                            src={st.src}
                            alt={COLOR_META[st.color].labelPt}
                            className="w-6 h-8 object-contain"
                            referrerPolicy="no-referrer"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Kid Hook Caption & Badge */}
            <div>
              <label
                htmlFor="round-hook"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Frase chamativa na tela
              </label>
              <input
                id="round-hook"
                type="text"
                maxLength={48}
                value={selectedRound.hookText}
                onChange={(e) =>
                  onUpdateRound(selectedRound.id, {
                    ...selectedRound,
                    hookText: e.target.value,
                  })
                }
                placeholder="Ex: Quantas unhas rosas?"
                className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-rose-500"
              />
            </div>

            <div>
              <label
                htmlFor="round-complete"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Texto de conclusão
              </label>
              <input
                id="round-complete"
                type="text"
                maxLength={24}
                value={selectedRound.completeText}
                onChange={(e) =>
                  onUpdateRound(selectedRound.id, {
                    ...selectedRound,
                    completeText: e.target.value,
                  })
                }
                placeholder="Pronto!"
                className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-rose-500"
              />
            </div>

            <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={selectedRound.showEducationalLabels}
                onChange={(e) =>
                  onUpdateRound(selectedRound.id, {
                    ...selectedRound,
                    showEducationalLabels: e.target.checked,
                  })
                }
                className="rounded border-slate-300 accent-rose-600 w-4 h-4"
              />
              <span>Exibir número e nome da cor ao aplicar cada unha</span>
            </label>
          </div>
        )}
      </div>
    </aside>
  );
};
