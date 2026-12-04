// Living Rubber Hose Tabs Overlay:
// Attaches waving gloved fists to the sides and kicking legs + cream shoes underneath
// Obsidian's real active document tab (.mod-root .workspace-tab-header.is-active),
// with cartoon puff clouds and POP! whenever you switch tabs!
// Ported from finktheartist/rubber-hose-ui/tabs/tabs.js (MIT License).
import {
  FPS,
  INK,
  arm,
  beat,
  burst,
  clamp,
  getArt,
  isImageReady,
  leg,
  ring,
  sfx,
} from './hose-drawing';
import type { RubberHoseSettings } from './settings';

interface TabSnapshot {
  left: number;
  right: number;
  top: number;
  bottom: number;
  cx: number;
  width: number;
}

export class TabCharacterOverlay {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private getSettings: () => RubberHoseSettings;

  private rafId = 0;
  private lastMs = -1;
  private now = 0;

  private activeTabEl: HTMLElement | null = null;
  private prevRect: TabSnapshot | null = null;
  private switchAt = -99;
  private switchSeed = 1;
  private alpha = 0;

  private boundResize: () => void;

  constructor(getSettings: () => RubberHoseSettings) {
    this.getSettings = getSettings;

    this.canvas = document.body.createEl('canvas', {
      cls: 'rubber-hose-tab-canvas rubber-hose-canvas-idle',
      attr: { 'aria-hidden': 'true' },
    });
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Rubber Hose UI: Failed to create tab character canvas');
    this.ctx = ctx;

    this.boundResize = () => this.resize();
    this.resize();
    window.addEventListener('resize', this.boundResize);

    // Initial scan after layout settles
    window.setTimeout(() => this.syncActiveTab(false), 180);
  }

  public notifyTabChange(): void {
    window.requestAnimationFrame(() => this.syncActiveTab(true));
  }

  public onSettingsChanged(): void {
    const s = this.getSettings();
    if (!s.enableLivingTabs) {
      this.alpha = 0;
      this.clearCanvas();
    } else {
      this.syncActiveTab(false);
    }
  }

  public destroy(): void {
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    window.removeEventListener('resize', this.boundResize);
    this.canvas.remove();
  }

  private findActiveRootTab(): HTMLElement | null {
    // Prefer the active tab in the currently focused root split
    const focused = document.querySelector(
      '.mod-root .workspace-tabs.mod-active .workspace-tab-header.is-active'
    );
    if (focused?.instanceOf(HTMLElement)) return focused;
    const fallback = document.querySelector('.mod-root .workspace-tab-header.is-active');
    return fallback?.instanceOf(HTMLElement) ? fallback : null;
  }

  private snapshot(el: HTMLElement | null): TabSnapshot | null {
    if (!el || !el.isConnected) return null;
    const r = el.getBoundingClientRect();
    if (r.width < 16 || r.height < 12) return null;
    return {
      left: r.left,
      right: r.right,
      top: r.top,
      bottom: r.bottom,
      cx: r.left + r.width / 2,
      width: r.width,
    };
  }

  private syncActiveTab(triggerPop: boolean): void {
    const s = this.getSettings();
    if (!s.enableLivingTabs) return;

    const nextEl = this.findActiveRootTab();
    if (!nextEl) return;

    if (nextEl !== this.activeTabEl) {
      if (this.activeTabEl) {
        this.prevRect = this.snapshot(this.activeTabEl);
      }
      this.activeTabEl = nextEl;
      if (triggerPop) {
        this.switchAt = this.now;
        this.switchSeed++;
      }
    }
    this.ensureRunning();
  }

  private boxLeft = 0;
  private boxW = 300;
  private boxH = 140;

  private resize(): void {
    const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
    this.canvas.width = Math.round(this.boxW * dpr);
    this.canvas.height = Math.round(this.boxH * dpr);
    this.canvas.setCssStyles({
      left: `${this.boxLeft}px`,
      top: '0px',
      width: `${this.boxW}px`,
      height: `${this.boxH}px`,
    });
    this.ctx.setTransform(dpr, 0, 0, dpr, -this.boxLeft * dpr, 0);
  }

  private clearCanvas(): void {
    this.ctx.clearRect(this.boxLeft, 0, this.boxW, this.boxH);
    this.canvas.addClass('rubber-hose-canvas-idle');
  }

  private ensureRunning(): void {
    if (!this.rafId) {
      this.lastMs = -1;
      this.rafId = window.requestAnimationFrame((ms) => this.tick(ms));
    }
  }

  private tick(ms: number): void {
    this.rafId = 0;
    const tSec = ms / 1000;
    const dt = this.lastMs < 0 ? 0.016 : Math.min(0.05, Math.max(0, tSec - this.lastMs));
    this.lastMs = tSec;
    this.now += dt;

    const s = this.getSettings();
    if (!s.enableLivingTabs) {
      this.clearCanvas();
      return;
    }

    const snap = this.snapshot(this.activeTabEl);
    if (!snap) {
      const refound = this.findActiveRootTab();
      if (refound) {
        this.activeTabEl = refound;
      } else {
        this.clearCanvas();
        return;
      }
    }

    const activeSnap = this.snapshot(this.activeTabEl);
    const t = this.now;
    const sinceSwitch = t - this.switchAt;
    const shouldBeVisible =
      !!activeSnap && (s.livingTabsAlwaysKick || sinceSwitch < 2.6);

    this.alpha = shouldBeVisible
      ? Math.min(1, this.alpha + dt * 8)
      : Math.max(0, this.alpha - dt * 5);

    if (this.alpha <= 0.01 || !activeSnap) {
      this.clearCanvas();
      return; // Sleep when not visible!
    }

    // Position the compact 260x140 canvas ONLY over the active tab so the rest of the
    // top bar remains 100% uncovered for native Electron window dragging!
    const nextLeft = Math.round(
      clamp(activeSnap.cx - this.boxW / 2, 0, Math.max(0, window.innerWidth - this.boxW))
    );
    if (nextLeft !== this.boxLeft) {
      this.boxLeft = nextLeft;
      this.canvas.setCssStyles({ left: `${this.boxLeft}px` });
    }
    this.canvas.removeClass('rubber-hose-canvas-idle');

    const g = this.ctx;
    const dpr = this.canvas.width / Math.max(1, this.boxW);
    g.setTransform(dpr, 0, 0, dpr, -this.boxLeft * dpr, 0);
    g.clearRect(this.boxLeft, 0, this.boxW, this.boxH);

    const calm = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const k = sinceSwitch * FPS;
    const up = calm ? 1 : clamp(k / 3.5);
    const popBounce = calm ? 0 : ring(k - 2, 12);
    const bob = calm ? 0 : beat(t, 0.3);
    const kick = calm ? 0 : Math.sin(t * Math.PI * 2.1);

    const railY = activeSnap.bottom + 2;
    const cx = activeSnap.cx;
    const isTv = s.tabCharacterStyle !== 'classic';

    g.save();
    g.globalAlpha = this.alpha;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.imageSmoothingQuality = 'high';

    if (isTv) {
      this.drawRetroTvTab(g, activeSnap, t, sinceSwitch, k, up, popBounce, bob, kick, calm, railY, cx);
    } else {
      this.drawClassicHeadTab(g, activeSnap, t, sinceSwitch, k, up, popBounce, bob, kick, calm, railY, cx);
    }

    // Cartoon puffs & POP! burst on tab switch (shared by TV & Classic modes)
    if (!calm && sinceSwitch >= 0 && sinceSwitch < 0.9) {
      burst(g, getArt('puff'), cx, railY, (k - 1) / 10, 2, {
        r0: 20,
        r1: 42,
        size: 22,
        a0: Math.PI * 0.15,
        a1: Math.PI * 0.85,
        seed: this.switchSeed,
        spin: 0.3,
      });
      if (this.prevRect) {
        burst(g, getArt('puff'), this.prevRect.cx, this.prevRect.bottom, k / 8, 1, {
          r0: 4,
          r1: 18,
          size: 18,
          a0: Math.PI * 0.3,
          a1: Math.PI * 0.7,
          seed: this.switchSeed + 2,
        });
      }
      sfx(
        g,
        getArt('sfx-pop'),
        clamp(cx + 38, 60, window.innerWidth - 60),
        railY + 28,
        66,
        Math.floor((k - 2) / 2),
        0.48,
        false,
        -0.06
      );
    }

    g.restore();

    if (shouldBeVisible || this.alpha > 0.01) {
      this.rafId = window.requestAnimationFrame((nextMs) => this.tick(nextMs));
    }
  }

  private drawRetroTvTab(
    g: CanvasRenderingContext2D,
    activeSnap: TabSnapshot,
    t: number,
    sinceSwitch: number,
    _k: number,
    _up: number,
    popBounce: number,
    bob: number,
    _kick: number,
    calm: boolean,
    _railY: number,
    cx: number
  ): void {
    // Pure 1930s Retro TV silhouette — no arms or legs! Just bouncy rabbit-ear antennas & signal waves!
    if (activeSnap.top < 14) return;

    const baseY = activeSnap.top + 1;
    const sway = calm ? 0 : Math.sin(t * Math.PI * 2.1) * 2.4;
    const spring = calm ? 0 : popBounce * 5;
    const earTopY = Math.max(5, baseY - 21 - bob * 1.4 - spring * 0.6);

    const leftTipX = cx - 22 + sway - spring;
    const leftTipY = earTopY + Math.max(0, -sway * 0.35);
    const rightTipX = cx + 22 + sway + spring;
    const rightTipY = earTopY + Math.max(0, sway * 0.35);

    // Antenna rods: thick ink outline + warm cream/brass core
    for (const [tx, ty] of [
      [leftTipX, leftTipY],
      [rightTipX, rightTipY],
    ] as const) {
      g.beginPath();
      g.moveTo(cx, baseY - 2);
      g.quadraticCurveTo((cx + tx) / 2, (baseY + ty) / 2 + 2, tx, ty);
      g.strokeStyle = INK;
      g.lineWidth = 4.6;
      g.stroke();
      g.strokeStyle = '#fff3d6';
      g.lineWidth = 1.8;
      g.stroke();

      // Retro ball tip on each antenna
      g.beginPath();
      g.arc(tx, ty, 3.8, 0, Math.PI * 2);
      g.fillStyle = '#e4472c';
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = 1.9;
      g.stroke();
    }

    // Rounded antenna dome base docked onto the top edge of the TV cabinet
    g.beginPath();
    g.ellipse(cx, baseY, 13, 6, 0, Math.PI, Math.PI * 2);
    g.closePath();
    g.fillStyle = '#7d9fae';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 2.2;
    g.stroke();

    // Broadcast signal waves (( )) pulsing on channel switch!
    if (!calm && sinceSwitch >= 0 && sinceSwitch < 1.1) {
      const waveP = clamp(sinceSwitch / 0.85);
      g.save();
      g.strokeStyle = '#e4472c';
      g.lineWidth = 1.9;
      g.globalAlpha = this.alpha * (1 - waveP);
      for (const r of [7 + waveP * 8, 12 + waveP * 11]) {
        g.beginPath();
        g.arc(leftTipX - 1, leftTipY, r, Math.PI * 0.85, Math.PI * 1.35);
        g.stroke();
        g.beginPath();
        g.arc(rightTipX + 1, rightTipY, r, -Math.PI * 0.35, Math.PI * 0.15);
        g.stroke();
      }
      g.restore();
    }
  }

  private drawClassicHeadTab(
    g: CanvasRenderingContext2D,
    activeSnap: TabSnapshot,
    t: number,
    _sinceSwitch: number,
    _k: number,
    up: number,
    popBounce: number,
    bob: number,
    kick: number,
    calm: boolean,
    railY: number,
    cx: number
  ): void {
    const tabImg = getArt('tab-0');
    const headReady = isImageReady(tabImg) && activeSnap.top >= 14;

    const sx = headReady ? tabImg.naturalWidth * 0.165 : 0;
    const sw = headReady ? tabImg.naturalWidth * 0.67 : 280;
    const sh = headReady ? tabImg.naturalHeight * 0.49 : 161;
    const shoulderRatio = 0.345 / 0.49;

    const baseHeadAbove = Math.min(21, Math.max(15, activeSnap.top - 4));
    const headAbove = baseHeadAbove * (1 + 0.13 * popBounce + 0.025 * bob);
    const drawH = headAbove / shoulderRatio;
    const drawW = Math.min(activeSnap.width * 0.68, drawH * (sw / sh));
    const finalDrawH = drawW / (sw / sh);
    const finalHeadAbove = finalDrawH * shoulderRatio;
    const headY = Math.max(2, activeSnap.top + 1.2 - finalHeadAbove);
    const headX = cx - drawW / 2;

    const legSpread = Math.min(15, Math.max(9, drawW * 0.28));

    const leftKick = Math.max(0, kick);
    const rightKick = Math.max(0, -kick);
    leg(
      g,
      cx - legSpread,
      railY - 1,
      cx - legSpread - 6 - leftKick * 8,
      railY + 23 - leftKick * 6,
      -3,
      { dir: -1, w: 22, rot: leftKick * 0.48, lw: 4.4 }
    );
    leg(
      g,
      cx + legSpread,
      railY - 1,
      cx + legSpread + 6 + rightKick * 8,
      railY + 23 - rightKick * 6,
      3,
      { dir: 1, w: 22, rot: rightKick * 0.48, lw: 4.4 }
    );

    const shoulderOffset = Math.min(activeSnap.width * 0.44, drawW * 0.42);
    const shY = activeSnap.top + 2;
    const fistY = Math.max(16, activeSnap.top - 9 - bob * 2.2 + (1 - up) * 14);
    const handReach = shoulderOffset + 23;
    const leftHandX = Math.max(16, cx - handReach);
    const rightHandX = Math.min(window.innerWidth - 16, cx + handReach);

    arm(g, 'fist', cx - shoulderOffset, shY, leftHandX, fistY, -7, {
      w: 18,
      lw: 4.0,
      turn: 0.26,
    });
    arm(g, 'fist', cx + shoulderOffset, shY, rightHandX, fistY, 7, {
      w: 18,
      lw: 4.0,
      turn: -0.26,
    });

    if (headReady) {
      const isDark = document.body.classList.contains('theme-dark');
      g.fillStyle = isDark ? '#2d231b' : '#f8d692';
      g.fillRect(cx - drawW * 0.34, activeSnap.top - 1, drawW * 0.68, 5);

      g.drawImage(tabImg, sx, 0, sw, sh, headX, headY, drawW, finalDrawH);
    }
  }
}
