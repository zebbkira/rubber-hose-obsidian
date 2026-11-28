// Core drawing primitives ported faithfully from finktheartist/rubber-hose-ui (MIT License)
import { ART_DATA, FONT_DATA_URI, type ArtName } from './assets';

export const TAU = Math.PI * 2;
export const INK = '#251d16';
export const FPS = 24;
export const BPS = 2.1;
export const FACE = '"Hose Hand", "Patrick Hand", "LXGW WenKai", "KaiTi", "PingFang SC", "Microsoft YaHei", cursive';

export const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const ease = {
  out: (t: number): number => 1 - (1 - t) ** 3,
  inOut: (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  back: (t: number): number => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2,
};
export const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const beat = (t: number, ph = 0): number => Math.abs(Math.sin(Math.PI * (t * BPS + ph)));
export const ring = (k: number, life = 14, w = 0.95, d = 3.4): number =>
  k < 0 || k > life ? 0 : Math.exp(-k / d) * Math.cos(k * w);

const imgCache = new Map<ArtName, HTMLImageElement>();
let fontLoaded = false;

export function getArt(name: ArtName): HTMLImageElement {
  let img = imgCache.get(name);
  if (!img) {
    img = new Image();
    img.src = ART_DATA[name];
    imgCache.set(name, img);
  }
  return img;
}

export function preloadAllArt(): void {
  (Object.keys(ART_DATA) as ArtName[]).forEach((k) => getArt(k));
}

export function ensureHoseFont(): void {
  if (fontLoaded) return;
  if (typeof FontFace !== 'undefined' && document.fonts) {
    try {
      const f = new FontFace('Hose Hand', `url(${FONT_DATA_URI}) format("woff2")`);
      document.fonts.add(f);
      f.load().then(
        () => {
          fontLoaded = true;
        },
        () => {}
      );
    } catch {
      // ignore font loading failures
    }
  }
}

export function isImageReady(img: HTMLImageElement | undefined): img is HTMLImageElement {
  return !!img && img.complete && img.naturalWidth > 0;
}

export function place(
  g: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  opts: {
    rot?: number;
    sx?: number;
    sy?: number;
    ax?: number;
    ay?: number;
    flip?: boolean;
  } = {}
): void {
  if (!isImageReady(img)) return;
  const { rot = 0, sx = 1, sy = 1, ax = 0.5, ay = 0.5, flip = false } = opts;
  const h = (w * img.naturalHeight) / img.naturalWidth;
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(flip ? -sx : sx, sy);
  g.drawImage(img, -w * ax, -h * ay, w, h);
  g.restore();
}

export function hose(
  g: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  sag = 0,
  w = 7,
  to?: number,
  strokeColor = INK
): number {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const l = Math.hypot(dx, dy) || 1;
  const cx = (x0 + x1) / 2 - (dy / l) * sag;
  const cy = (y0 + y1) / 2 + (dx / l) * sag;
  const a = to ?? Math.atan2(y1 - cy, x1 - cx);
  const k = Math.max(12, l) * 0.36;
  g.strokeStyle = strokeColor;
  g.lineWidth = w;
  g.beginPath();
  g.moveTo(x0, y0);
  g.bezierCurveTo(
    x0 + (cx - x0) * 0.67,
    y0 + (cy - y0) * 0.67,
    x1 - Math.cos(a) * k,
    y1 - Math.sin(a) * k,
    x1,
    y1
  );
  g.stroke();
  return a;
}

type GloveKind = 'palm' | 'glove' | 'fist' | 'knuckle';
const GLOVES: Record<GloveKind, [number, number, boolean]> = {
  palm: [0.42, 0.9, true],
  glove: [0.42, 0.9, false],
  fist: [0.47, 0.9, true],
  knuckle: [0.42, 0.9, false],
};

export function hand(
  g: CanvasRenderingContext2D,
  kind: GloveKind,
  x: number,
  y: number,
  ang: number,
  w = 30,
  inward = 1
): void {
  const [ax, ay, inside] = GLOVES[kind];
  place(g, getArt(kind), x, y, w, {
    rot: ang + Math.PI / 2,
    ax,
    ay,
    flip: (inward > 0) !== inside,
  });
}

export function reach(
  g: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  sag = 0,
  opts: { w?: number; turn?: number; to?: number; lw?: number; strokeColor?: string } = {}
): number {
  const { w = 30, turn = 0, to, lw, strokeColor = INK } = opts;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const l = Math.hypot(dx, dy) || 1;
  const cx = (x0 + x1) / 2 - (dy / l) * sag;
  const cy = (y0 + y1) / 2 + (dx / l) * sag;
  return hose(
    g,
    x0,
    y0,
    x1,
    y1,
    sag,
    lw ?? clamp(w * 0.25, 3.2, 11),
    to ?? Math.atan2(y1 - cy, x1 - cx) + turn,
    strokeColor
  );
}

export function arm(
  g: CanvasRenderingContext2D,
  kind: GloveKind,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  sag = 0,
  opts: { w?: number; turn?: number; inward?: number; lw?: number; to?: number; strokeColor?: string } = {}
): void {
  const ang = reach(g, x0, y0, x1, y1, sag, opts);
  hand(g, kind, x1, y1, ang, opts.w ?? 30, opts.inward ?? (Math.sign(x0 - x1) || 1));
}

const HOLE = { ax: 0.269, ay: 0.122, rx: 0.132, ry: 0.034 };
export function leg(
  g: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  sag = 0,
  opts: { w?: number; dir?: number; rot?: number; lw?: number } = {}
): void {
  const { w = 36, dir = 1, rot = 0, lw } = opts;
  const hy = y1 - 3;
  const r = rot * dir;
  place(g, getArt('shoe'), x1, hy, w, { ax: HOLE.ax, ay: HOLE.ay, flip: dir < 0, rot: r });
  const mouth = new Path2D();
  const cut = new Path2D();
  mouth.rect(-400, -400, 800, 400);
  mouth.ellipse(0, 0, w * HOLE.rx, w * HOLE.ry, 0, 0, TAU);
  cut.addPath(mouth, new DOMMatrix().translateSelf(x1, hy).rotateSelf((r * 180) / Math.PI));
  g.save();
  g.clip(cut);
  hose(
    g,
    x0,
    y0,
    x1,
    hy + 1,
    sag,
    Math.min(lw ?? clamp(w * 0.2, 4.2, 9), w * HOLE.rx * 2 - 1.6),
    Math.PI / 2 + (x1 - x0) * 0.004
  );
  g.restore();
}

export function ticks(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  n: number,
  r0: number,
  r1: number,
  a0 = 0,
  a1 = TAU,
  lw = 2.4,
  seed = 0,
  strokeColor = INK
): void {
  g.strokeStyle = strokeColor;
  g.lineWidth = lw;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const a =
      lerp(a0, a1, n === 1 ? 0.5 : i / (a1 - a0 >= TAU - 0.01 ? n : n - 1)) +
      (hash(i * 3.7 + seed) - 0.5) * 0.12;
    const k = 0.8 + hash(i * 9.1 + seed) * 0.4;
    g.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
    g.lineTo(x + Math.cos(a) * (r0 + (r1 - r0) * k), y + Math.sin(a) * (r0 + (r1 - r0) * k));
  }
  g.stroke();
}

export function burst(
  g: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  k: number,
  n: number,
  opts: {
    r0?: number;
    r1?: number;
    size?: number;
    a0?: number;
    a1?: number;
    seed?: number;
    spin?: number;
    drop?: number;
  } = {}
): void {
  if (k < 0 || k >= 1) return;
  const { r0 = 14, r1 = 70, size = 24, a0 = -Math.PI, a1 = 0, seed = 0, spin = 1, drop = 0 } = opts;
  for (let j = 0; j < n; j++) {
    const a = lerp(a0, a1, (j + 0.5) / n) + (hash(j * 5.3 + seed) - 0.5) * 0.3;
    const r = lerp(r0, r1 * (0.75 + hash(j * 2.1 + seed) * 0.5), ease.out(k));
    place(
      g,
      img,
      x + Math.cos(a) * r,
      y + Math.sin(a) * r + drop * k * k,
      size * (k < 0.5 ? 1 : 2 - 2 * k),
      { rot: (hash(j + seed) - 0.5 + k * spin) * 1.2 }
    );
  }
}

export function sfx(
  g: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  w: number,
  fr: number,
  hold: number,
  still: boolean,
  rot = 0
): void {
  const n = Math.round(hold * 12);
  if (fr < 0 || fr > n + 2 || !isImageReady(img)) return;
  const s = still
    ? 1
    : fr > n
      ? [0.7, 0.35][fr - n - 1] || 0
      : [1.35, 0.92, 1.06, 1][Math.min(3, fr)];
  const jx = still ? 0 : (hash(fr * 3.1) - 0.5) * 2.4;
  const jy = still ? 0 : (hash(fr * 5.3) - 0.5) * 2.4;
  place(g, img, cx + jx, cy + jy, w * s, { rot });
}

export function write(
  g: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  size: number,
  opts: { align?: CanvasTextAlign; rot?: number; col?: string } = {}
): void {
  const { align = 'center', rot = 0, col = INK } = opts;
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.font = `700 ${size}px ${FACE}`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillStyle = col;
  g.fillText(s, 0, 0);
  g.restore();
}

let rulerCtx: CanvasRenderingContext2D | null = null;
function widthOf(s: string, size: number): number {
  if (!rulerCtx) {
    rulerCtx = document.createElement('canvas').getContext('2d');
  }
  if (!rulerCtx) return s.length * size * 0.6;
  rulerCtx.font = `700 ${size}px ${FACE}`;
  return rulerCtx.measureText(s).width;
}

export function setType(text: string, w: number, big: number, max = 2, small = 10): [string[], number] {
  const raw = String(text).trim();
  if (!raw) return [['Saved!'], big];
  // Support both English words and CJK characters cleanly
  const hasSpaces = /\s/.test(raw);
  const tokens = hasSpaces ? raw.split(/\s+/) : [...raw];
  const sep = hasSpaces ? ' ' : '';

  for (let s = big; ; s -= 0.5) {
    const lines: string[] = [];
    let cur = '';
    for (const tk of tokens) {
      const next = cur ? cur + sep + tk : tk;
      if (cur && widthOf(next, s) > w) {
        lines.push(cur);
        cur = tk;
      } else {
        cur = next;
      }
    }
    if (cur) lines.push(cur);
    if (s <= small || (lines.length <= max && lines.every((l) => widthOf(l, s) <= w))) {
      return [lines.slice(0, max), s];
    }
  }
}

/* ---------- Fountain Pen Character Renderer ---------- */
export interface InkSplash {
  time: number;
  x: number;
  y: number;
}

export interface PenRenderState {
  t: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  walked: number;
  lastTyped: number;
  alpha: number;
  splashes: InkSplash[];
}

export interface PenRenderOptions {
  scale: number;
  calm: boolean;
  idleBounce: boolean;
  inkSplash: boolean;
  darkFallback: boolean;
}

export function drawPenCharacter(
  g: CanvasRenderingContext2D,
  state: PenRenderState,
  opts: PenRenderOptions
): void {
  const { scale, calm, idleBounce, inkSplash, darkFallback } = opts;
  const { t, x, y, tx, ty, walked, lastTyped, alpha, splashes } = state;
  if (alpha <= 0.01) return;

  const PH = 98 * scale;
  const PW = (PH * 236) / 520;
  const k = (t - lastTyped) * FPS;
  const bob = calm || !idleBounce ? 0 : beat(t, 0.6);
  const hop = calm ? 0 : Math.max(0, ring(k, 9, 1.1, 2.6));
  const step = Math.sin(walked * 0.32);
  const moving = Math.hypot(tx - x, ty - y) > 1.2;

  const nx = x + 2 * scale;
  const ny =
    y -
    hop * 9 * scale -
    bob * 1.6 * scale -
    (moving ? Math.abs(step) * 3 * scale : 0);
  const rot =
    (calm ? 0 : ring(k, 10, 1.4, 3) * 0.16) +
    (moving ? step * 0.09 : 0);

  const limbColor = darkFallback ? '#f0dec0' : INK;
  const dropColor = darkFallback ? '#f0694f' : INK;

  g.save();
  g.globalAlpha = clamp(alpha, 0, 1);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.imageSmoothingQuality = 'high';

  if (darkFallback) {
    g.shadowColor = 'rgba(251, 231, 192, 0.55)';
    g.shadowBlur = 4;
  }

  g.save();
  g.translate(nx, ny);
  g.rotate(rot);
  g.translate(-nx, -ny);

  arm(
    g,
    'palm',
    nx + 15 * scale,
    ny - 48 * scale,
    nx + 50 * scale,
    ny - (74 + bob * 5 + hop * 6) * scale,
    8 * scale,
    {
      w: 26 * scale,
      lw: clamp(26 * scale * 0.25, 3.2, 10),
      turn: 0.3,
      strokeColor: limbColor,
    }
  );

  place(g, getArt('pen'), nx, ny, PW, { ax: 0.06, ay: 0.985 });
  g.restore();

  if (!calm && inkSplash) {
    g.shadowBlur = 0;
    g.fillStyle = dropColor;
    for (const sp of splashes) {
      const sk = (t - sp.time) * FPS;
      const q = sk / 8;
      if (q < 0 || q >= 1) continue;
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI * (0.15 + hash(i * 3.1 + sp.time) * 0.7);
        const r = (6 + q * (12 + hash(i * 5.7 + sp.time) * 16)) * scale;
        const s = (1.4 + hash(i * 2.3) * 1.8) * (1 - q) * scale;
        if (s <= 0.15) continue;
        g.beginPath();
        g.arc(
          sp.x + 2 * scale + Math.cos(a) * r,
          sp.y + Math.sin(a) * r + q * q * 10 * scale,
          s,
          0,
          TAU
        );
        g.fill();
      }
    }
  }

  g.restore();
}
