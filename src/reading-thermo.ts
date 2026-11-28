// Long-Note Reading Progress Thermometer:
// Anchors cleanly inside the active Markdown document pane (bottom-right of the page),
// climbs & sweats as you scroll, and cheers PHEW! when you reach the bottom (100%).
// Click to scroll back to top!
// Drawing math ported from finktheartist/rubber-hose-ui/progress/progress.js (MIT License).
import {
  FPS,
  INK,
  arm,
  beat,
  burst,
  clamp,
  getArt,
  hash,
  lerp,
  place,
  ring,
  sfx,
  write,
} from './hose-drawing';
import type { RubberHoseSettings } from './settings';

const W = 300;
const H = 210;
const DISPLAY_W = 160;
const DISPLAY_H = 112;
const G = 194;
const TW = 240;
const TH = (TW * 234) / 760;
const X0 = 32;
const CY = 116;
const TOP = CY - TH / 2;
const IX0 = X0 + TW * 0.292;
const IX1 = X0 + TW * 0.957;
const IY0 = TOP + TH * 0.375;
const IY1 = TOP + TH * 0.655;
const HEAD: [number, number] = [X0 + TW * 0.155, CY];
const RED = '#ee4f31';

export class ReadingThermoOverlay {
  private wrap: HTMLDivElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private getSettings: () => RubberHoseSettings;

  private rafId = 0;
  private lastMs = -1;
  private now = 0;

  private activeScroller: HTMLElement | null = null;
  private targetVal = 0;
  private shownVal = 0;
  private lastScrollAt = -99;
  private doneAt = -99;
  private celebrated = false;
  private alpha = 0;

  private boundScroll: (e: Event) => void;
  private boundResize: () => void;

  constructor(getSettings: () => RubberHoseSettings) {
    this.getSettings = getSettings;

    this.wrap = document.createElement('div');
    this.wrap.className = 'rubber-hose-thermo-wrap';
    this.wrap.setAttribute('title', '阅读进度温度计 · 点击回到顶部');

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'rubber-hose-thermo-canvas';
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Rubber Hose UI: Failed to create thermometer canvas context');
    this.ctx = ctx;

    this.wrap.appendChild(this.canvas);
    document.body.appendChild(this.wrap);

    const dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
    this.canvas.width = Math.round(W * dpr);
    this.canvas.height = Math.round(H * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.wrap.addEventListener('click', () => {
      if (this.activeScroller && this.activeScroller.isConnected) {
        this.activeScroller.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    this.boundScroll = (e: Event) => this.handleScroll(e);
    this.boundResize = () => this.repositionInsideNote();
    document.addEventListener('scroll', this.boundScroll, true);
    window.addEventListener('resize', this.boundResize);
  }

  public onSettingsChanged(): void {
    const s = this.getSettings();
    if (!s.enableReadingThermo) {
      this.alpha = 0;
      this.wrap.classList.remove('is-visible');
      this.clearCanvas();
    }
  }

  public destroy(): void {
    document.removeEventListener('scroll', this.boundScroll, true);
    window.removeEventListener('resize', this.boundResize);
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    this.wrap.remove();
  }

  private handleScroll(e: Event): void {
    const s = this.getSettings();
    if (!s.enableReadingThermo) return;
    const el = e.target;
    if (!(el instanceof HTMLElement)) return;

    const isNoteScroller =
      el.classList.contains('cm-scroller') ||
      el.classList.contains('markdown-preview-view');
    if (!isNoteScroller) return;

    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll < 260) return;

    const p = clamp(el.scrollTop / maxScroll, 0, 1);
    const snapped = p >= 0.975 ? 1 : p;

    if (this.activeScroller !== el) {
      this.activeScroller = el;
      this.shownVal = snapped;
      this.celebrated = snapped >= 1;
      this.doneAt = -99;
    }

    this.targetVal = snapped;
    if (snapped < 0.94) {
      this.celebrated = false;
    }
    this.lastScrollAt = this.now;
    this.repositionInsideNote();
    this.ensureRunning();
  }

  /** Keep thermometer cleanly docked inside the bottom-right corner of the active Markdown page */
  private repositionInsideNote(): void {
    if (!this.activeScroller || !this.activeScroller.isConnected) return;
    const leaf =
      this.activeScroller.closest('.workspace-leaf-content') ?? this.activeScroller;
    const rect = leaf.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    // Leave clearance above the bottom status bar if the pane reaches the bottom of the window
    const bottomClearance = rect.bottom > window.innerHeight - 44 ? 44 : 14;
    const left = clamp(
      rect.right - DISPLAY_W - 18,
      Math.max(12, rect.left + 12),
      window.innerWidth - DISPLAY_W - 12
    );
    const top = clamp(
      rect.bottom - DISPLAY_H - bottomClearance,
      Math.max(48, rect.top + 12),
      window.innerHeight - DISPLAY_H - 12
    );

    this.wrap.style.left = `${Math.round(left)}px`;
    this.wrap.style.top = `${Math.round(top)}px`;
  }

  private clearCanvas(): void {
    this.ctx.clearRect(0, 0, W, H);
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

    const s = this.getSettings();
    if (!s.enableReadingThermo) {
      this.wrap.classList.remove('is-visible');
      this.clearCanvas();
      return;
    }

    const calm = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const t = this.now;

    this.shownVal = calm
      ? this.targetVal
      : lerp(this.shownVal, this.targetVal, 1 - Math.exp(-dt * 11));
    if (Math.abs(this.targetVal - this.shownVal) < 0.004) {
      this.shownVal = this.targetVal;
    }

    if (this.shownVal >= 0.995 && !this.celebrated) {
      this.celebrated = true;
      this.doneAt = t;
    }

    const holdTime = this.celebrated && t - this.doneAt < 2.8 ? 3.2 : 2.1;
    const shouldShow =
      this.activeScroller !== null &&
      this.activeScroller.isConnected &&
      (s.readingThermoAlwaysShow || t - this.lastScrollAt < holdTime);

    this.alpha = shouldShow
      ? Math.min(1, this.alpha + dt * 7)
      : Math.max(0, this.alpha - dt * 4.5);

    this.wrap.classList.toggle('is-visible', this.alpha > 0.05);

    const g = this.ctx;
    const dpr = this.canvas.width / W;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);

    if (this.alpha <= 0.01) {
      return;
    }

    // Track pane resizes (e.g., collapsing sidebars) while visible
    this.repositionInsideNote();

    const v = this.shownVal;
    const pct = Math.round(v * 100);
    const f = Math.floor(t * FPS);
    const k = (t - this.doneAt) * FPS;
    const done = v >= 0.995;
    const work = v > 0.01 && !done;
    const bob = calm ? 0 : beat(t, 0.1);
    const shake = work && !calm && t - this.lastScrollAt < 0.5 ? (hash(f * 1.7) - 0.5) * 2.0 : 0;
    const jump = done && !calm ? Math.max(0, ring(k, 12, 0.9, 4)) * 10 : 0;
    const y = -jump - (done ? bob * 3 : bob);

    g.save();
    g.globalAlpha = this.alpha;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.imageSmoothingQuality = 'high';

    g.fillStyle = 'rgba(251, 231, 192, 0.92)';
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.beginPath();
    g.roundRect(10, 56, W - 20, 146, 26);
    g.fill();
    g.stroke();

    const up = done ? (calm ? 1 : clamp(k / 4)) : 0;
    arm(
      g,
      up ? 'fist' : 'glove',
      HEAD[0] - 12 + shake,
      HEAD[1] + 12 + y,
      lerp(HEAD[0] - 32, HEAD[0] - 50, up),
      lerp(G - 10, HEAD[1] - 52 + y, up),
      lerp(-5, -14, up),
      { w: 28, turn: lerp(0.3, 0.2, up) }
    );
    arm(
      g,
      up ? 'fist' : 'glove',
      HEAD[0] + 12 + shake,
      HEAD[1] + 12 + y,
      lerp(HEAD[0] + 30, HEAD[0] + 48, up),
      lerp(G - 10, HEAD[1] - 56 + y, up),
      lerp(5, 14, up),
      { w: 28, turn: lerp(-0.3, -0.2, up) }
    );

    g.save();
    g.translate(shake, y);
    place(g, getArt(done || v < 0.01 ? 'thermo-1' : 'thermo-0'), X0 + TW / 2, CY, TW);

    const h = IY1 - IY0;
    const rx = lerp(IX0, IX1, v);
    const tube = new Path2D();
    tube.roundRect(IX0 - 2, IY0, IX1 - IX0 + 2, h, [0, h / 2, h / 2, 0]);
    if (v > 0.005) {
      g.save();
      g.clip(tube);
      g.fillStyle = RED;
      g.fillRect(IX0 - 4, IY0 - 2, rx - IX0 + 4, h + 4);
      g.fillStyle = 'rgba(255,255,255,.34)';
      g.fillRect(IX0 - 4, IY0 + 2.5, rx - IX0 + 2, 2.6);
      g.strokeStyle = 'rgba(37,29,22,.5)';
      g.lineWidth = 1.4;
      g.beginPath();
      for (let i = 1; i < 10; i++) {
        const sx = lerp(IX0, IX1, i / 10);
        if (sx < rx - 2) {
          g.moveTo(sx, IY0);
          g.lineTo(sx, IY1);
        }
      }
      g.stroke();
      if (!done) {
        g.strokeStyle = INK;
        g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(rx, IY0 - 1);
        g.lineTo(rx, IY1 + 1);
        g.stroke();
      }
      g.restore();
    }
    g.restore();

    write(g, `${pct}%`, 168, CY + 54, 28);

    if (!calm && work && t - this.lastScrollAt < 0.9) {
      burst(g, getArt('drop'), HEAD[0], HEAD[1] - 26, (f % 16) / 16, 3, {
        r0: 22,
        r1: 62,
        size: 15,
        a0: -2.7,
        a1: -0.45,
        seed: Math.floor(f / 16),
        spin: 0.2,
        drop: 22,
      });
    }

    if (!calm && done) {
      burst(g, getArt('puff'), HEAD[0], HEAD[1] - 40, k / 12, 2, {
        r0: 8,
        r1: 44,
        size: 28,
        a0: -2.2,
        a1: -0.9,
        seed: 3,
        spin: 0.2,
      });
      sfx(g, getArt('sfx-phew'), 216, 40, 110, Math.floor(k / 2), 0.75, false, -0.05);
    }

    g.restore();

    this.rafId = requestAnimationFrame((nextMs) => this.tick(nextMs));
  }
}
