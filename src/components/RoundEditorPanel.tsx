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
  CHARACTER_HAND_LABELS,
  CLASSIC_COLORS,
  COLLECTION_LABELS,
  COLOR_META,
  FINISH_LABELS,
  MODE_LABELS,
  SHAPE_LABELS,
  SKIN_TONE_LABELS,
  createRoundFromMode,
  deriveColorGroupsFromPlan,
} from '../lib/nailAssets';
import {
  ChallengeMode,
  CharacterHand,
  LoadedNailAssets,
  NailColorKey,
  NailFinish,
  NailShape,
  RoundConfig,
  SkinTone,
  StickerCollection,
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

const FINGER_NAMES_5 = ['Polegar', 'Indicador', 'Médio', 'Anelar', 'Mindinho'];
const FINGER_NAMES_10 = [
  'E1 Pol.', 'E2 Ind.', 'E3 Méd.', 'E4 Ane.', 'E5 Min.',
  'D1 Pol.', 'D2 Ind.', 'D3 Méd.', 'D4 Ane.', 'D5 Min.',
];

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

  const rebuildRound = (
    overrides: Partial<{
      mode: ChallengeMode;
      skinTone: SkinTone;
      characterHand: CharacterHand;
      nailFinish: NailFinish;
      nailShape: NailShape;
      collection: StickerCollection;
      forcedSingleColor: NailColorKey;
    }>,
    preserveText = false
  ) => {
    if (!selectedRound) return;
    const mode = overrides.mode ?? selectedRound.mode;
    const skinTone = overrides.skinTone ?? selectedRound.skinTone;
    const characterHand = overrides.characterHand ?? selectedRound.characterHand;
    const nailFinish = overrides.nailFinish ?? selectedRound.nailFinish;
    const nailShape = overrides.nailShape ?? selectedRound.nailShape;
    const collection = overrides.collection ?? selectedRound.collection;

    const regenerated = createRoundFromMode(
      assets,
      mode,
      skinTone,
      useExtendedColors,
      {
        characterHand,
        nailFinish,
        nailShape,
        collection,
        forcedSingleColor: overrides.forcedSingleColor,
      }
    );

    onUpdateRound(selectedRound.id, {
      ...regenerated,
      id: selectedRound.id,
      hookText: preserveText ? selectedRound.hookText : regenerated.hookText,
      completeText: preserveText
        ? selectedRound.completeText
        : regenerated.completeText,
      showEducationalLabels: selectedRound.showEducationalLabels,
    });
    setEditingNailIdx(null);
  };

  const handlePickStickerForNail = (nailIdx: number, stickerIndex: number) => {
    if (!selectedRound) return;
    const collectionStickers = assets.collections[selectedRound.collection];
    const nextPlan = [...selectedRound.plan];
    nextPlan[nailIdx] = stickerIndex;
    const nextGroups = deriveColorGroupsFromPlan(nextPlan, collectionStickers);
    onUpdateRound(selectedRound.id, {
      ...selectedRound,
      plan: nextPlan,
      colorGroups: nextGroups,
    });
    setEditingNailIdx(null);
  };

  const activeCollectionStickers = selectedRound
    ? assets.collections[selectedRound.collection]
    : assets.stickers;

  const fingerLabels =
    selectedRound?.characterHand === 'two-hands'
      ? FINGER_NAMES_10
      : FINGER_NAMES_5;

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
        <div className="divide-y divide-slate-100 max-h-[190px] overflow-y-auto studio-scroll">
          {rounds.map((round, idx) => {
            const isActive = round.id === selectedRound?.id;
            return (
              <div
                key={round.id}
                onClick={() => {
                  onSelectRound(round.id);
                  onJumpToRound(round.id);
                }}
                className={`px-4 py-2 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  isActive ? 'bg-rose-50/70' : 'hover:bg-slate-50'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span
                      className={`text-xs font-semibold truncate ${
                        isActive ? 'text-rose-700' : 'text-slate-900'
                      }`}
                    >
                      {MODE_LABELS[round.mode]}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-slate-500 pl-6 truncate">
                    <span>{COLLECTION_LABELS[round.collection]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{FINISH_LABELS[round.nailFinish].split(' ')[0]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-0.5">
                      {round.colorGroups.slice(0, 4).map((g) => (
                        <span
                          key={g.color}
                          className="inline-block w-2 h-2 rounded-full border border-black/15"
                          style={{ backgroundColor: COLOR_META[g.color].hex }}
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
          <div className="p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Editar Cena Selecionada
              </h3>
              <button
                type="button"
                onClick={() => rebuildRound({}, true)}
                className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Sortear adesivos</span>
              </button>
            </div>

            {/* Modo & Coleção */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="round-mode"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Modo do desafio
                </label>
                <select
                  id="round-mode"
                  value={selectedRound.mode}
                  onChange={(e) =>
                    rebuildRound({ mode: e.target.value as ChallengeMode })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-rose-500"
                >
                  {(Object.keys(MODE_LABELS) as ChallengeMode[]).map((m) => (
                    <option key={m} value={m}>
                      {MODE_LABELS[m]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="round-collection"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Coleção temática
                </label>
                <select
                  id="round-collection"
                  value={selectedRound.collection}
                  onChange={(e) =>
                    rebuildRound(
                      { collection: e.target.value as StickerCollection },
                      true
                    )
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-rose-500"
                >
                  {(Object.keys(COLLECTION_LABELS) as StickerCollection[]).map(
                    (c) => (
                      <option key={c} value={c}>
                        {COLLECTION_LABELS[c]}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            {/* Single Color Quick Picker when mode === 'single' */}
            {selectedRound.mode === 'single' && (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Cor principal das unhas
                </label>
                <div className="flex flex-wrap gap-2">
                  {availableColors.map((col) => {
                    const isSelected =
                      selectedRound.colorGroups[0]?.color === col;
                    return (
                      <button
                        key={col}
                        type="button"
                        onClick={() =>
                          rebuildRound({
                            mode: 'single',
                            forcedSingleColor: col,
                          })
                        }
                        title={COLOR_META[col].labelPt}
                        className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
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

            {/* Acabamento & Mão-personagem */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="round-finish"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Acabamento
                </label>
                <select
                  id="round-finish"
                  value={selectedRound.nailFinish}
                  onChange={(e) =>
                    onUpdateRound(selectedRound.id, {
                      ...selectedRound,
                      nailFinish: e.target.value as NailFinish,
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-rose-500"
                >
                  {(Object.keys(FINISH_LABELS) as NailFinish[]).map((f) => (
                    <option key={f} value={f}>
                      {FINISH_LABELS[f]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="round-hand"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Mão-personagem
                </label>
                <select
                  id="round-hand"
                  value={selectedRound.characterHand}
                  onChange={(e) =>
                    rebuildRound(
                      { characterHand: e.target.value as CharacterHand },
                      false
                    )
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-rose-500"
                >
                  {(Object.keys(CHARACTER_HAND_LABELS) as CharacterHand[]).map(
                    (h) => (
                      <option key={h} value={h}>
                        {CHARACTER_HAND_LABELS[h]}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            {/* Formato da Unha */}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Formato das unhas
              </label>
              <div className="grid grid-cols-5 gap-1 p-1 bg-slate-100 rounded-lg">
                {(Object.keys(SHAPE_LABELS) as NailShape[]).map((sh) => (
                  <button
                    key={sh}
                    type="button"
                    onClick={() =>
                      onUpdateRound(selectedRound.id, {
                        ...selectedRound,
                        nailShape: sh,
                      })
                    }
                    title={SHAPE_LABELS[sh]}
                    className={`px-1 py-1 text-[11px] font-medium rounded-md transition-colors truncate cursor-pointer ${
                      selectedRound.nailShape === sh
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {sh === 'original'
                      ? 'Padrão'
                      : sh === 'almond'
                        ? 'Amend.'
                        : sh === 'stiletto'
                          ? 'Stiletto'
                          : sh === 'ballerina'
                            ? 'Bailar.'
                            : 'Gigante'}
                  </button>
                ))}
              </div>
            </div>

            {/* Skin Tone */}
            {selectedRound.characterHand !== 'kitty' && (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Tom de pele
                </label>
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                  {(['light', 'tan', 'brown'] as SkinTone[]).map((tone) => (
                    <button
                      key={tone}
                      type="button"
                      onClick={() =>
                        onUpdateRound(selectedRound.id, {
                          ...selectedRound,
                          skinTone: tone,
                        })
                      }
                      className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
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
            )}

            {/* 5 or 10-Nail Visual Sticker Customizer */}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Adesivos ({selectedRound.plan.length} unhas · clique para trocar)
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {selectedRound.plan.map((stIdx, nailIdx) => {
                  const st = activeCollectionStickers[stIdx];
                  const isEditing = editingNailIdx === nailIdx;
                  return (
                    <button
                      key={nailIdx}
                      type="button"
                      onClick={() =>
                        setEditingNailIdx(isEditing ? null : nailIdx)
                      }
                      className={`flex flex-col items-center p-1 rounded-lg border transition-colors cursor-pointer ${
                        isEditing
                          ? 'border-rose-600 bg-rose-50'
                          : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                      }`}
                    >
                      {st && (
                        <img
                          src={st.src}
                          alt={fingerLabels[nailIdx] ?? `Unha ${nailIdx + 1}`}
                          className="w-6 h-8 object-contain"
                          referrerPolicy="no-referrer"
                        />
                      )}
                      <span className="text-[10px] text-slate-500 mt-0.5 truncate max-w-full">
                        {fingerLabels[nailIdx] ?? `U${nailIdx + 1}`}
                      </span>
                    </button>
                  );
                })}
              </div>

              {editingNailIdx !== null && (
                <div className="mt-2 p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-700">
                      Escolher adesivo · {fingerLabels[editingNailIdx]}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingNailIdx(null)}
                      className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      Fechar
                    </button>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5 max-h-36 overflow-y-auto studio-scroll">
                    {activeCollectionStickers.map((st) => {
                      const active =
                        selectedRound.plan[editingNailIdx] === st.index;
                      return (
                        <button
                          key={st.index}
                          type="button"
                          onClick={() =>
                            handlePickStickerForNail(editingNailIdx, st.index)
                          }
                          title={`${COLOR_META[st.color].labelPt}${st.motifLabel ? ` · ${st.motifLabel}` : ''}`}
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

            {/* Hook & Badge */}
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
                maxLength={54}
                value={selectedRound.hookText}
                onChange={(e) =>
                  onUpdateRound(selectedRound.id, {
                    ...selectedRound,
                    hookText: e.target.value,
                  })
                }
                placeholder="Ex: Qual unha está errada?"
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-rose-500"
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
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-rose-500"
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
