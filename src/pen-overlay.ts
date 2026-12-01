import {
  getNativeInputCaretCoords,
  getContentEditableCaretCoords,
  isTrackableNativeInput,
  isTrackableContentEditable,
  destroyCaretMirror,
  type CaretCoords,
} from './caret-tracker';
import {
  drawPenCharacter,
  lerp,
  type InkSplash,
} from './hose-drawing';
import type { RubberHoseSettings } from './settings';

type ActiveSource = 'none' | 'editor' | 'input' | 'editable';

export class PenOverlay {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private getSettings: () => RubberHoseSettings;
  private isThemeActive: () => boolean;

  private rafId = 0;
  private lastMs = -1;
  private now = 0;
  private topOffset = 0;

  private activeSource: ActiveSource = 'none';
  private activeEl: HTMLElement | null = null;
  private targetX: number | null = null;
  private targetY: number | null = null;
  private x: number | null = null;
  private y: number | null = null;
  private walked = 0;
  private lastTyped = -9;
  private alpha = 0;
  private splashes: InkSplash[] = [];

  private reducedMotion = false;
  private mq: MediaQueryList | null = null;

  private boundResize: () => void;
  private boundFocusIn: (e: FocusEvent) => void;
  private boundFocusOut: () => void;
  private boundInput: (e: Event) => void;
  private boundCaretMove: () => void;
  private boundScroll: () => void;
  private boundMqChange: () => void;

  constructor(getSettings: () => RubberHoseSettings, isThemeActive: () => boolean) {
    this.getSettings = getSettings;
    this.isThemeActive = isThemeActive;

    this.canvas = document.body.createEl('canvas', {
      cls: 'rubber-hose-pen-canvas rubber-hose-canvas-idle',
      attr: { 'aria-hidden': 'true' },
    });
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Rubber Hose UI: Failed to get 2D canvas context');
    this.ctx = ctx;

    this.mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    this.reducedMotion = !!this.mq && this.mq.matches;

    this.boundResize = () => this.resize();
    this.boundFocusIn = (e: FocusEvent) => this.handleFocusIn(e);
    this.boundFocusOut = () => this.handleFocusOut();
    this.boundInput = (e: Event) => this.handleNativeInput(e);
    this.boundCaretMove = () => this.refreshNativeCaret();
    this.boundScroll = () => this.refreshNativeCaret();
    this.boundMqChange = () => {
      this.reducedMotion = !!this.mq && this.mq.matches;
    };

    this.resize();
    window.addEventListener('resize', this.boundResize);
    document.addEventListener('focusin', this.boundFocusIn, true);
    document.addEventListener('focusout', this.boundFocusOut, true);
    document.addEventListener('input', this.boundInput, true);
    document.addEventListener('keyup', this.boundCaretMove, true);
    document.addEventListener('mouseup', this.boundCaretMove, true);
    document.addEventListener('selectionchange', this.boundCaretMove);
    document.addEventListener('scroll', this.boundScroll, true);
    this.mq?.addEventListener?.('change', this.boundMqChange);

    if (document.activeElement?.instanceOf(HTMLElement)) {
      this.attachElement(document.activeElement);
    }
  }

  public destroy(): void {
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    window.removeEventListener('resize', this.boundResize);
    document.removeEventListener('focusin', this.boundFocusIn, true);
    document.removeEventListener('focusout', this.boundFocusOut, true);
    document.removeEventListener('input', this.boundInput, true);
    document.removeEventListener('keyup', this.boundCaretMove, true);
    document.removeEventListener('mouseup', this.boundCaretMove, true);
    document.removeEventListener('selectionchange', this.boundCaretMove);
    document.removeEventListener('scroll', this.boundScroll, true);
    this.mq?.removeEventListener?.('change', this.boundMqChange);
    this.canvas.remove();
    destroyCaretMirror();
  }

  public onSettingsChanged(): void {
    const s = this.getSettings();
    if (!s.enablePen) {
      this.clearTarget();
      this.alpha = 0;
      this.clearCanvas();
      return;
    }
    if (this.activeSource === 'editor' && !s.enableInEditor) {
      this.clearTarget();
    } else if ((this.activeSource === 'input' || this.activeSource === 'editable') && !s.enableInInputs) {
      this.clearTarget();
    } else {
      this.ensureRunning();
    }
  }

  public updateFromEditor(coords: CaretCoords | null, typed: boolean): void {
    const s = this.getSettings();
    if (!s.enablePen || !s.enableInEditor) {
      if (this.activeSource === 'editor') this.clearTarget();
      return;
    }

    if (!coords) {
      if (this.activeSource === 'editor') this.clearTarget();
      return;
    }

    const wasOtherSource = this.activeSource !== 'editor';
    this.activeSource = 'editor';
    this.activeEl = null;
    this.setTarget(coords.x, coords.y, wasOtherSource);
    if (typed) {
      this.triggerType(coords.x, coords.y);
    }
  }

  public clearEditorFocus(): void {
    if (this.activeSource === 'editor') {
      this.clearTarget();
    }
  }

  private handleFocusIn(e: FocusEvent): void {
    const target = e.target;
    if (target instanceof HTMLElement) {
      this.attachElement(target);
    }
  }

  private attachElement(el: HTMLElement): void {
    const s = this.getSettings();
    if (!s.enablePen) return;
    if (el.closest('.cm-editor')) return;

    if (!s.enableInInputs) {
      if (this.activeSource === 'input' || this.activeSource === 'editable') {
        this.clearTarget();
      }
      return;
    }

    if (isTrackableNativeInput(el)) {
      const switched = this.activeEl !== el;
      this.activeSource = 'input';
      this.activeEl = el;
      const coords = getNativeInputCaretCoords(el);
      if (coords) this.setTarget(coords.x, coords.y, switched);
      else this.clearTarget();
    } else if (isTrackableContentEditable(el)) {
      const switched = this.activeEl !== el;
      this.activeSource = 'editable';
      this.activeEl = el;
      const coords = getContentEditableCaretCoords(el);
      if (coords) this.setTarget(coords.x, coords.y, switched);
      else this.clearTarget();
    }
  }

  private handleFocusOut(): void {
    window.setTimeout(() => {
      const ae = document.activeElement;
      if (
        !ae ||
        (ae instanceof HTMLElement &&
          !ae.closest('.cm-editor') &&
          !isTrackableNativeInput(ae) &&
          !isTrackableContentEditable(ae))
      ) {
        this.clearTarget();
      }
    }, 30);
  }

  private handleNativeInput(e: Event): void {
    const s = this.getSettings();
    if (!s.enablePen || !s.enableInInputs) return;
    const target = e.target;
    if (!(target instanceof HTMLElement)) return;
    if (target.closest('.cm-editor')) return;

    if (isTrackableNativeInput(target)) {
      this.activeSource = 'input';
      this.activeEl = target;
      const coords = getNativeInputCaretCoords(target);
      if (coords) {
        this.setTarget(coords.x, coords.y, false);
        this.triggerType(coords.x, coords.y);
      }
    } else if (isTrackableContentEditable(target)) {
      this.activeSource = 'editable';
      this.activeEl = target;
      const coords = getContentEditableCaretCoords(target);
      if (coords) {
        this.setTarget(coords.x, coords.y, false);
        this.triggerType(coords.x, coords.y);
      }
    }
  }

  private refreshNativeCaret(): void {
    const s = this.getSettings();
    if (!s.enablePen || !s.enableInInputs) return;
    if (!this.activeEl || !this.activeEl.isConnected) {
      if (this.activeSource === 'input' || this.activeSource === 'editable') {
        this.clearTarget();
      }
      return;
    }

    if (this.activeSource === 'input' && isTrackableNativeInput(this.activeEl)) {
      const coords = getNativeInputCaretCoords(this.activeEl);
      if (coords) this.setTarget(coords.x, coords.y, false);
      else this.clearTarget();
    } else if (this.activeSource === 'editable' && isTrackableContentEditable(this.activeEl)) {
      const coords = getContentEditableCaretCoords(this.activeEl);
      if (coords) this.setTarget(coords.x, coords.y, false);
      else this.clearTarget();
    }
  }

  private setTarget(nx: number, ny: number, snap: boolean): void {
    const dist =
      this.x !== null && this.y !== null ? Math.hypot(nx - this.x, ny - this.y) : Infinity;
    if (snap || this.x === null || this.y === null || dist > 320) {
      this.x = nx;
      this.y = ny;
    }
    this.targetX = nx;
    this.targetY = ny;
    this.ensureRunning();
  }

  private triggerType(sx: number, sy: number): void {
    this.lastTyped = this.now;
    this.splashes.push({ time: this.now, x: sx, y: sy });
    if (this.splashes.length > 6) {
      this.splashes.shift();
    }
    this.ensureRunning();
  }

  private clearTarget(): void {
    this.activeSource = 'none';
    this.activeEl = null;
    this.targetX = null;
    this.targetY = null;
    if (this.alpha > 0.01) {
      this.ensureRunning();
    }
  }

  private resize(): void {
    const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight - this.topOffset);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.setCssStyles({
      top: `${this.topOffset}px`,
      width: `${w}px`,
      height: `${h}px`,
    });
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, -this.topOffset * dpr);
  }

  private clearCanvas(): void {
    const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, -this.topOffset * dpr);
    this.ctx.clearRect(0, this.topOffset, window.innerWidth, window.innerHeight);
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

    const settings = this.getSettings();
    const hasTarget = settings.enablePen && this.targetX !== null && this.targetY !== null;

    if (hasTarget && this.targetX !== null && this.targetY !== null) {
      this.alpha = Math.min(1, this.alpha + dt * 9);
      if (this.x === null || this.y === null || this.reducedMotion) {
        this.x = this.targetX;
        this.y = this.targetY;
      } else {
        const wasX = this.x;
        const wasY = this.y;
        const k = 1 - Math.exp(-dt * 20);
        this.x = lerp(this.x, this.targetX, k);
        this.y = lerp(this.y, this.targetY, k);
        if (Math.hypot(this.targetX - this.x, this.targetY - this.y) < 0.35) {
          this.x = this.targetX;
          this.y = this.targetY;
        }
        this.walked += Math.hypot(this.x - wasX, this.y - wasY);
      }
    } else {
      this.alpha = Math.max(0, this.alpha - dt * 8);
    }

    if (this.splashes.length > 0) {
      this.splashes = this.splashes.filter((sp) => this.now - sp.time < 0.45);
    }

    if (this.alpha > 0.01 && this.x !== null && this.y !== null) {
      // Keep the top 48px window drag region uncovered whenever typing in the main note body
      const nextTop = this.y > 105 ? 48 : 0;
      if (nextTop !== this.topOffset) {
        this.topOffset = nextTop;
        this.resize();
      }
      this.canvas.removeClass('rubber-hose-canvas-idle');
      this.clearCanvas();

      const darkFallback =
        document.body.classList.contains('theme-dark') &&
        (this.isThemeActive() || !settings.enableFallbackSkin);
      drawPenCharacter(
        this.ctx,
        {
          t: this.now,
          x: this.x,
          y: this.y,
          tx: this.targetX ?? this.x,
          ty: this.targetY ?? this.y,
          walked: this.walked,
          lastTyped: this.lastTyped,
          alpha: this.alpha,
          splashes: this.splashes,
        },
        {
          scale: settings.penScale,
          calm: this.reducedMotion,
          idleBounce: settings.enableIdleBounce,
          inkSplash: settings.enableInkSplash,
          darkFallback,
        }
      );
    } else {
      this.clearCanvas();
      this.canvas.addClass('rubber-hose-canvas-idle');
    }

    const needsNextFrame = hasTarget || this.alpha > 0.01 || this.splashes.length > 0;
    if (needsNextFrame) {
      this.rafId = window.requestAnimationFrame((nextMs) => this.tick(nextMs));
    }
  }
}
