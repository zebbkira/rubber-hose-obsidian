// Rubber Hose Toaster Notice overlay:
// - Global Obsidian Notices -> compact toaster at bottom-right (164x115px)
// - Code block Copy button -> mini toaster popping right near the clicked button (144x101px)
// Faithfully ported from finktheartist/rubber-hose-ui/toast/toast.js (MIT License)
import {
  FPS,
  arm,
  beat,
  clamp,
  ease,
  getArt,
  hash,
  lerp,
  place,
  ring,
  setType,
  sfx,
  ticks,
  write,
} from './hose-drawing';
import type { RubberHoseSettings } from './settings';

const W = 300;
const H = 210;
const CX = 150;
const BOT = 206;
const TW = 168;
const TH = (TW * 343) / 460;
const SLOT_X = 0.456;
const SLOT_Y = 0.118;
const SW = 86;
const SH = (SW * 393) / 380;
const SHOW = 0.84;
const WIND = 10;
const RISE = 8;

const CORNER_W = 164;
const CORNER_H = 115;
const ANCHOR_W = 144;
const ANCHOR_H = 101;

function condenseToastLabel(message: string): string {
  const clean = message.replace(/\s+/g, ' ').trim();
  if (!clean) return 'Saved!';
  if (/已开启|enabled|开启/i.test(clean) && clean.length > 8) return '已开启!';
  if (/已关闭|disabled|关闭/i.test(clean) && clean.length > 8) return '已关闭!';
  if (/复制|copied/i.test(clean)) return 'Copied!';
  if (/保存|saved/i.test(clean)) return 'Saved!';
  if (/同步|sync/i.test(clean)) return 'Synced!';
  const hasCJK = /[\u4e00-\u9fff]/.test(clean);
  if (hasCJK) {
    return clean.length <= 7 ? clean : clean.slice(0, 6) + '…';
  }
  const words = clean.split(' ');
  if (clean.length <= 14) return clean;
  if (words.length >= 2 && (words[0] + ' ' + words[1]).length <= 15) {
    return words[0] + ' ' + words[1];
  }
  return clean.slice(0, 12) + '…';
}

export class ToasterNoticeOverlay {
  private wrap: HTMLDivElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private getSettings: () => RubberHoseSettings;

  private observer: MutationObserver | null = null;
  private rafId = 0;
  private lastMs = -1;
  private now = 0;

  private up = false;
  private at = -99;
  private downAt = -99;
  private duration = 3.2;
  private lines: string[] = ['Saved!'];
  private fontSize = 22;
  private lastAnchoredMs = 0;

  constructor(getSettings: () => RubberHoseSettings) {
    this.getSettings = getSettings;

    this.wrap = document.createElement('div');
    this.wrap.className = 'rubber-hose-toaster-wrap';
    this.wrap.setAttribute('aria-hidden', 'true');

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'rubber-hose-toaster-canvas';
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Rubber Hose UI: Failed to create toaster canvas context');
    this.ctx = ctx;

    this.wrap.appendChild(this.canvas);
    document.body.appendChild(this.wrap);

    this.wrap.addEventListener('click', () => this.hide());
    this.setupCanvasSize();
    this.placeAtCorner();
    this.startObserver();
  }

  /** Pop compact toaster at the bottom-right corner for global Obsidian notices */
  public show(message: string, brief?: string): void {
    const s = this.getSettings();
    if (!s.enableToasterNotices) return;

    this.placeAtCorner();
    this.duration = 3.2;
    this.trigger(brief ?? condenseToastLabel(message));
  }

  /** Pop mini toaster right near a clicked control (e.g., code block Copy button!) */
  public showNear(rect: DOMRect, message = 'Copied!', brief?: string): void {
    const s = this.getSettings();
    if (!s.enableToasterNotices) return;

    this.lastAnchoredMs = performance.now();
    this.duration = 2.3;

    const left = clamp(
      rect.left + rect.width / 2 - ANCHOR_W / 2,
      12,
      window.innerWidth - ANCHOR_W - 12
    );
    // Prefer popping just above the copy button; if near top edge, pop just below it
    const preferTop = rect.top - ANCHOR_H + 8;
    const top =
      preferTop >= 40
        ? preferTop
        : clamp(rect.bottom + 4, 40, window.innerHeight - ANCHOR_H - 12);

    this.wrap.style.width = `${ANCHOR_W}px`;
    this.wrap.style.height = `${ANCHOR_H}px`;
    this.wrap.style.left = `${Math.round(left)}px`;
    this.wrap.style.top = `${Math.round(top)}px`;
    this.wrap.style.right = 'auto';
    this.wrap.style.bottom = 'auto';

    this.trigger(brief ?? condenseToastLabel(message));
  }

  public hide(): void {
    if (!this.up) return;
    this.up = false;
    this.downAt = this.now;
    this.wrap.classList.remove('is-active');
    this.ensureRunning();
  }

  public destroy(): void {
    this.observer?.disconnect();
    this.observer = null;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    this.wrap.remove();
  }

  private placeAtCorner(): void {
    this.wrap.style.width = `${CORNER_W}px`;
    this.wrap.style.height = `${CORNER_H}px`;
    this.wrap.style.left = 'auto';
    this.wrap.style.top = 'auto';
    this.wrap.style.right = '16px';
    this.wrap.style.bottom = '42px';
  }

  private trigger(label: string): void {
    [this.lines, this.fontSize] = setType(label, SW * 0.74, 23, 2, 11);
    this.at = this.now;
    this.up = true;
    this.wrap.classList.add('is-active');
    this.ensureRunning();
  }

  private setupCanvasSize(): void {
    const dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
    this.canvas.width = Math.round(W * dpr);
    this.canvas.height = Math.round(H * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private startObserver(): void {
    this.observer = new MutationObserver((mutations) => {
      if (!this.getSettings().enableToasterNotices) return;
      // Avoid duplicating a corner toaster right after an anchored Copy button toaster fired
      if (performance.now() - this.lastAnchoredMs < 450) return;

      for (const m of mutations) {
        for (const node of Array.from(m.addedNodes)) {
          if (!(node instanceof HTMLElement)) continue;
          if (node.classList.contains('notice')) {
            queueMicrotask(() => {
              if (performance.now() - this.lastAnchoredMs < 450) return;
              const text = node.textContent?.trim() || 'Notice!';
              this.show(text);
            });
          } else if (node.classList.contains('notice-container')) {
            queueMicrotask(() => {
              if (performance.now() - this.lastAnchoredMs < 450) return;
              const notices = node.querySelectorAll('.notice');
              notices.forEach((n) => {
                const text = n.textContent?.trim();
                if (text) this.show(text);
              });
            });
          }
        }
      }
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
  }

  private ensureRunning(): void {
    if (!this.rafId) {
      this.lastMs = -1;
      this.rafId = requestAnimationFrame((ms) => this.tick(ms));
    }
  }

  private tick(ms: number): void {
    this.rafId = 0;
    const tSec = ms / 1000;
    const dt = this.lastMs < 0 ? 0.016 : Math.min(0.05, Math.max(0, tSec - this.lastMs));
    this.lastMs = tSec;
    this.now += dt;

    const calm = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const t = this.now;
    const k = (t - this.at) * FPS - RISE;
    const d = (t - this.downAt) * FPS;
    const f = Math.floor(t * FPS);
    const bob = calm ? 0 : beat(t, 0.7);
    const wind = this.up && k >= 0 && k < WIND && !calm;
    const out = this.up && (calm || k >= WIND);

    if (this.up && t - this.at > this.duration + (RISE + WIND) / FPS) {
      this.hide();
    }

    const g = this.ctx;
    const dpr = this.canvas.width / W;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.imageSmoothingQuality = 'high';

    let off = 0;
    if (this.up) {
      off = calm ? 0 : 1 - ease.back(clamp((k + RISE) / RISE));
    } else {
      off = calm ? 1 : ease.inOut(clamp((d - 5) / 7));
      if (off >= 1) {
        return;
      }
    }

    const kk = k - WIND;
    const pop = calm ? 0 : ring(kk, 14, 0.9, 3.6);
    const shake = wind ? (hash(f * 2.3) - 0.5) * 3 : 0;
    const sy = wind ? 0.9 - 0.04 * Math.sin(k * 2) : 1 + 0.16 * pop + 0.03 * bob;
    const sx = wind ? 1.06 : 1 - 0.08 * pop;
    const rise = out
      ? clamp(calm ? 1 : kk / 3) + (calm ? 0 : Math.max(0, ring(kk - 3, 12, 0.8, 3)) * 0.1)
      : clamp(1 - d / 4);

    const sx0 = CX + shake + (SLOT_X - 0.5) * TW * sx;
    const sy0 = BOT - TH * sy * (1 - SLOT_Y);

    g.save();
    g.translate(0, off * (TH + 36));

    const hx = out ? lerp(110, 104, clamp(kk / 3)) : wind ? 94 : 110;
    const hy =
      BOT -
      TH * 0.5 +
      (out ? -lerp(0, 52, clamp(kk / 3)) - bob * 4 : wind ? 18 : -6 - bob * 3);

    arm(
      g,
      wind ? 'fist' : 'palm',
      CX - TW * 0.34 + shake,
      BOT - TH * 0.34,
      CX - hx + shake,
      hy,
      wind ? 10 : -10,
      { w: 28, turn: wind ? 1 : 0.15 }
    );
    arm(
      g,
      wind ? 'fist' : 'palm',
      CX + TW * 0.3 + shake,
      BOT - TH * 0.3,
      CX + hx + 6 + shake,
      hy,
      wind ? -10 : 10,
      { w: 28, turn: wind ? -1 : -0.15 }
    );

    place(g, getArt(wind ? 'toaster-1' : 'toaster-0'), CX + shake, BOT, TW, { ay: 1, sx, sy });

    if (rise > 0) {
      g.save();
      g.beginPath();
      g.rect(0, -400, W, sy0 + 400);
      g.clip();
      g.translate(sx0, sy0 - SH * SHOW * rise + SH / 2);
      g.rotate(calm ? 0 : Math.sin(t * 2.1) * 0.012);
      place(g, getArt('toast'), 0, 0, SW);
      this.lines.forEach((l, i) =>
        write(g, l, 0, -6 + (i - (this.lines.length - 1) / 2) * this.fontSize * 0.98, this.fontSize, {
          rot: -0.05,
        })
      );
      g.restore();
    }

    if (!calm && out) {
      if (kk < 7) {
        ticks(
          g,
          sx0,
          sy0 - 10,
          7,
          62 + kk * 3,
          74 + kk * 5,
          -Math.PI * 0.9,
          -Math.PI * 0.1,
          2.4,
          Math.floor(kk / 2)
        );
      }
      sfx(g, getArt('sfx-ding'), 252, 38, 82, Math.floor(kk / 2), 0.6, false, 0.08);
    }

    g.restore();

    this.rafId = requestAnimationFrame((nextMs) => this.tick(nextMs));
  }
}
