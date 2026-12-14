export type SkinTone = 'light' | 'tan' | 'brown';

export type CharacterHand =
  | 'standard'
  | 'princess'
  | 'mermaid'
  | 'kitty'
  | 'baby'
  | 'two-hands';

export type NailFinish =
  | 'classic'
  | 'glitter'
  | 'metallic'
  | 'gradient'
  | 'french'
  | 'holographic'
  | 'neon';

export type NailShape =
  | 'original'
  | 'almond'
  | 'stiletto'
  | 'ballerina'
  | 'giant';

export type StickerCollection =
  | 'original'
  | 'natal'
  | 'oceano'
  | 'doces'
  | 'animais'
  | 'frutas'
  | 'espaco'
  | 'escola';

export type ChallengeMode =
  | 'model'
  | 'count'
  | 'single'
  | 'memory'
  | 'find-wrong'
  | 'rainbow'
  | 'mystery'
  | 'look-duel';

export type NailColorKey =
  | 'red'
  | 'orange'
  | 'yellow'
  | 'blue'
  | 'green'
  | 'pink'
  | 'purple'
  | 'teal';

export type BackdropTheme =
  | 'pastel-dots'
  | 'sky-clouds'
  | 'confetti-party'
  | 'clean-studio'
  | 'salon'
  | 'vanity'
  | 'beach'
  | 'christmas';

export type ExportResolution = '720x1280' | '1080x1920';
export type ExportFps = 30 | 60;

export interface NailSlot {
  x: number;
  y: number;
  l: number;
  w: number;
  a: number;
}

export interface RawStickerAsset {
  src: string;
  c: NailColorKey;
}

export interface RawStudioData {
  ratio: number;
  hands: Record<SkinTone, string>;
  nails: NailSlot[];
  st: RawStickerAsset[];
}

export interface LoadedSticker {
  index: number;
  color: NailColorKey;
  src: string;
  image: HTMLImageElement;
  motifLabel?: string;
}

export interface LoadedNailAssets {
  ratio: number;
  nails: NailSlot[];
  hands: Record<SkinTone, HTMLImageElement>;
  handSrcs: Record<SkinTone, string>;
  stickers: LoadedSticker[];
  byColor: Record<NailColorKey, LoadedSticker[]>;
  collections: Record<StickerCollection, LoadedSticker[]>;
  collectionsByColor: Record<
    StickerCollection,
    Record<NailColorKey, LoadedSticker[]>
  >;
  backdrops: Partial<Record<BackdropTheme, HTMLImageElement>>;
}

export interface ColorGroupSpec {
  color: NailColorKey;
  count: number;
}

export interface RoundConfig {
  id: string;
  mode: ChallengeMode;
  skinTone: SkinTone;
  characterHand: CharacterHand;
  nailFinish: NailFinish;
  nailShape: NailShape;
  collection: StickerCollection;
  /** 5 sticker indices (single hand) or 10 sticker indices (two-hands) */
  plan: number[];
  /** Used by 'find-wrong' mode: which nail gets painted wrong first before correction */
  wrongSwap?: {
    nailIdx: number;
    wrongStickerIdx: number;
  };
  /** Used by 'look-duel' mode */
  duelConfig?: {
    labelA: string;
    labelB: string;
    altFinish: NailFinish;
    altPlan: number[];
    winner: 'A' | 'B';
  };
  /** Color distribution used for count/single top card */
  colorGroups: ColorGroupSpec[];
  /** Kid-friendly hook caption shown during the round */
  hookText: string;
  /** Completion badge text */
  completeText: string;
  /** Show educational color + number popups when stickers land */
  showEducationalLabels: boolean;
}

export interface AudioSettings {
  musicEnabled: boolean;
  musicVolume: number;
  musicTempo: 'normal' | 'upbeat';
  sfxEnabled: boolean;
  sfxVolume: number;
  voicePreviewEnabled: boolean;
  customAudioName: string | null;
  customAudioUrl: string | null;
  customAudioVolume: number;
}

export interface ProjectSettings {
  channelName: string;
  introEnabled: boolean;
  introTitle: string;
  introSubtitle: string;
  outroEnabled: boolean;
  outroTitle: string;
  outroSubtitle: string;
  backdrop: BackdropTheme;
  speed: 1 | 1.25 | 1.5;
  useExtendedColors: boolean;
  resolution: ExportResolution;
  fps: ExportFps;
  showSafeZone: boolean;
}

export interface ExportedVideo {
  id: string;
  filename: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  durationSec: number;
  resolution: ExportResolution;
  createdAt: number;
}
