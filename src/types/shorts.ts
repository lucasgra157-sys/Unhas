export type SkinTone = 'light' | 'tan' | 'brown';
export type ChallengeMode = 'model' | 'count' | 'single';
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
  | 'clean-studio';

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
}

export interface LoadedNailAssets {
  ratio: number;
  nails: NailSlot[];
  hands: Record<SkinTone, HTMLImageElement>;
  handSrcs: Record<SkinTone, string>;
  stickers: LoadedSticker[];
  byColor: Record<NailColorKey, LoadedSticker[]>;
}

export interface ColorGroupSpec {
  color: NailColorKey;
  count: number;
}

export interface RoundConfig {
  id: string;
  mode: ChallengeMode;
  skinTone: SkinTone;
  /** Exact 5 sticker indices (thumb/index/middle/ring/pinky matching D.nails order) */
  plan: [number, number, number, number, number];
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
  musicVolume: number; // 0..1
  musicTempo: 'normal' | 'upbeat';
  sfxEnabled: boolean;
  sfxVolume: number; // 0..1
  voicePreviewEnabled: boolean; // browser pt-BR TTS on preview
  customAudioName: string | null;
  customAudioUrl: string | null;
  customAudioVolume: number; // 0..1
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
