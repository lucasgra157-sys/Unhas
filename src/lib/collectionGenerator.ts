import {
  LoadedSticker,
  NailColorKey,
  StickerCollection,
} from '../types/shorts';

const COLOR_HEX: Record<NailColorKey, string> = {
  red: '#ee2d31',
  orange: '#f58426',
  yellow: '#fcdc2d',
  blue: '#3b7cbc',
  green: '#67b64e',
  pink: '#f48bb4',
  purple: '#9b5de5',
  teal: '#14b8a6',
};

const COLLECTION_MOTIFS: Record<
  Exclude<StickerCollection, 'original'>,
  { symbols: string[]; labels: string[] }
> = {
  natal: {
    symbols: ['🎄', '❄️', '🎁', '⭐', '🎅', '🦌', '🔔', '☃️'],
    labels: ['Árvore', 'Floco', 'Presente', 'Estrela', 'Noel', 'Rena', 'Sino', 'Boneco'],
  },
  oceano: {
    symbols: ['🐚', '🐠', '🐙', '🐳', '🦀', '🧜', '🫧', '⭐'],
    labels: ['Concha', 'Peixinho', 'Polvo', 'Baleia', 'Siri', 'Sereia', 'Bolha', 'Estrela'],
  },
  doces: {
    symbols: ['🧁', '🍩', '🍭', '🍓', '🍪', '🍬', '🍦', '💖'],
    labels: ['Cupcake', 'Donut', 'Pirulito', 'Morango', 'Cookie', 'Bala', 'Sorvete', 'Coração'],
  },
  animais: {
    symbols: ['🐱', '🐶', '🦋', '🐞', '🐰', '🐼', '🐝', '🐾'],
    labels: ['Gatinho', 'Cachorro', 'Borboleta', 'Joaninha', 'Coelho', 'Panda', 'Abelha', 'Patinha'],
  },
  frutas: {
    symbols: ['🍓', '🍉', '🍒', '🍍', '🍋', '🍇', '🍑', '🥝'],
    labels: ['Morango', 'Melancia', 'Cereja', 'Abacaxi', 'Limão', 'Uva', 'Pêssego', 'Kiwi'],
  },
  espaco: {
    symbols: ['🚀', '🪐', '🌙', '⭐', '☄️', '👽', '🛸', '✨'],
    labels: ['Foguete', 'Planeta', 'Lua', 'Estrela', 'Cometa', 'ET', 'Nave', 'Brilho'],
  },
  escola: {
    symbols: ['✏️', '🍎', '📚', '🎒', '🖍️', '✂️', '⭐', '🎨'],
    labels: ['Lápis', 'Maçã', 'Livros', 'Mochila', 'Giz', 'Tesoura', 'Nota 10', 'Tinta'],
  },
};

const COLORS_ORDER: NailColorKey[] = [
  'red',
  'orange',
  'yellow',
  'blue',
  'green',
  'pink',
  'purple',
  'teal',
];

function createImageFromDataUrl(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(img);
    img.src = src;
  });
}

function drawSeasonalStickerToDataUrl(
  color: NailColorKey,
  symbol: string,
  variant: number
): string {
  const w = 136;
  const h = 196;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const hex = COLOR_HEX[color];

  // Classic rounded nail sticker silhouette matching attachment proportions
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(w * 0.16, h * 0.84);
  ctx.quadraticCurveTo(w * 0.1, h * 0.42, w * 0.16, h * 0.22);
  ctx.quadraticCurveTo(w * 0.5, h * 0.02, w * 0.84, h * 0.22);
  ctx.quadraticCurveTo(w * 0.9, h * 0.42, w * 0.84, h * 0.84);
  ctx.quadraticCurveTo(w * 0.5, h * 0.96, w * 0.16, h * 0.84);
  ctx.closePath();

  // Base polish fill
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, hex);
  grad.addColorStop(1, hex);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.clip();

  // Subtle variant background pattern inside sticker
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  if (variant === 0) {
    // Polka dots
    for (let ry = 28; ry < h; ry += 38) {
      for (let rx = 24; rx < w; rx += 38) {
        ctx.beginPath();
        ctx.arc(rx + ((ry / 38) % 2) * 14, ry, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (variant === 1) {
    // Diagonal stripes
    ctx.save();
    ctx.rotate(-0.45);
    for (let sx = -100; sx < w + 120; sx += 28) {
      ctx.fillRect(sx, -40, 10, h + 140);
    }
    ctx.restore();
  } else {
    // Soft radial aura
    const rad = ctx.createRadialGradient(w * 0.5, h * 0.45, 8, w * 0.5, h * 0.45, 65);
    rad.addColorStop(0, 'rgba(255,255,255,0.45)');
    rad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);
  }

  // Glossy left highlight
  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  ctx.beginPath();
  ctx.ellipse(w * 0.34, h * 0.32, w * 0.08, h * 0.2, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Crisp themed sticker badge in center
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.54, 34, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '46px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  ctx.fillText(symbol, w * 0.5, h * 0.56);

  ctx.restore();

  // Crisp outline
  ctx.beginPath();
  ctx.moveTo(w * 0.16, h * 0.84);
  ctx.quadraticCurveTo(w * 0.1, h * 0.42, w * 0.16, h * 0.22);
  ctx.quadraticCurveTo(w * 0.5, h * 0.02, w * 0.84, h * 0.22);
  ctx.quadraticCurveTo(w * 0.9, h * 0.42, w * 0.84, h * 0.84);
  ctx.quadraticCurveTo(w * 0.5, h * 0.96, w * 0.16, h * 0.84);
  ctx.closePath();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(58,42,64,0.35)';
  ctx.stroke();

  return canvas.toDataURL('image/png');
}

export async function buildSeasonalCollection(
  collection: Exclude<StickerCollection, 'original'>
): Promise<{
  list: LoadedSticker[];
  byColor: Record<NailColorKey, LoadedSticker[]>;
}> {
  const motifs = COLLECTION_MOTIFS[collection];
  const byColor: Record<NailColorKey, LoadedSticker[]> = {
    red: [],
    orange: [],
    yellow: [],
    blue: [],
    green: [],
    pink: [],
    purple: [],
    teal: [],
  };

  const pending: {
    index: number;
    color: NailColorKey;
    src: string;
    motifLabel: string;
  }[] = [];

  let idx = 0;
  for (let cIdx = 0; cIdx < COLORS_ORDER.length; cIdx++) {
    const color = COLORS_ORDER[cIdx];
    for (let variant = 0; variant < 3; variant++) {
      const motifIdx = (cIdx + variant) % motifs.symbols.length;
      const symbol = motifs.symbols[motifIdx];
      const label = motifs.labels[motifIdx];
      const src = drawSeasonalStickerToDataUrl(color, symbol, variant);
      pending.push({ index: idx++, color, src, motifLabel: label });
    }
  }

  const images = await Promise.all(
    pending.map((p) => createImageFromDataUrl(p.src))
  );

  const list: LoadedSticker[] = pending.map((p, i) => {
    const entry: LoadedSticker = {
      index: p.index,
      color: p.color,
      src: p.src,
      image: images[i],
      motifLabel: p.motifLabel,
    };
    byColor[p.color].push(entry);
    return entry;
  });

  return { list, byColor };
}
