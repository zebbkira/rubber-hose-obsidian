// Interactive Pop-Out Cartoon Reactions bound to REAL Markdown & Obsidian elements:
// 1. Markdown Task Checkboxes (- [ ] / - [x], BOTH Live Preview & Reading View) -> Checkbox Character (SPLAT! / puff)
// 2. Folding Headings, Lists, Callouts, Properties & Settings Switches -> Lightbulb Toggle (CLICK!)
// 3. Code Block Copy Buttons (.copy-code-button) & CTA Buttons -> Red Dome Bop (BOP!)
// 4. Tags, Internal TOC Anchor Links & Tab Switches -> Kicking Yellow Star (POP!)
// 5. Range Sliders -> Trombone Slider (notes + TOOT!)
// Drawing formulas ported from finktheartist/rubber-hose-ui (MIT License).
import {
  FPS,
  INK,
  TAU,
  arm,
  beat,
  burst,
  clamp,
  ease,
  getArt,
  hand,
  hash,
  hose,
  leg,
  lerp,
  place,
  reach,
  ring,
  sfx,
  ticks,
  write,
} from './hose-drawing';
import type { RubberHoseSettings } from './settings';

interface CheckboxPop {
  kind: 'checkbox';
  x: number;
  y: number;
  on: boolean;
  start: number;
  life: number;
}

interface TogglePop {
  kind: 'toggle';
  x: number;
  y: number;
  on: boolean;
  start: number;
  life: number;
}

interface BopPop {
  kind: 'bop';
  x: number;
  y: number;
  start: number;
  life: number;
  seed: number;
}

interface StarPop {
  kind: 'star';
  x: number;
  y: number;
  start: number;
  life: number;
  seed: number;
}

interface TromboneState {
  source: 'range' | 'selection';
  selectionOrigin?: 'editor' | 'dom';
  el: HTMLInputElement | null;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  shown: number;
  target: number;
  speed: number;
  toot: number;
  lastNote: number;
  bornAt: number;
  lastActive: number;
  holdDuration: number;
  dragging: boolean;
  label: string;
  notes: Array<{ t: number; s: number; flip: boolean }>;
}

type PopEffect = CheckboxPop | TogglePop | BopPop | StarPop;

const GOLD = '#f0b02c';
const LITE = '#ffdf85';

export class WidgetPopOverlay {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private getSettings: () => RubberHoseSettings;
  private onCopyButtonClick?: (rect: DOMRect) => void;

  private rafId = 0;
  private lastMs = -1;
  private now = 0;

  private pops: PopEffect[] = [];
  private trombone: TromboneState | null = null;
  private isPointerDown = false;
  private lastSelectionKey = '';

  private lastCheckboxEventMs = 0;
  private lastCopyEventMs = 0;
  private lastToggleEventMs = 0;
  private lastBopEventMs = 0;
  private lastStarEventMs = 0;
  private bopCounter = 1;

  private boundResize: () => void;
  private boundPointerDown: (e: PointerEvent) => void;
  private boundClick: (e: MouseEvent) => void;
  private boundChange: (e: Event) => void;
  private boundInput: (e: Event) => void;
  private boundPointerUp: () => void;
  private boundSelectionChange: () => void;

  constructor(
    getSettings: () => RubberHoseSettings,
    onCopyButtonClick?: (rect: DOMRect) => void
  ) {
    this.getSettings = getSettings;
    this.onCopyButtonClick = onCopyButtonClick;

    this.canvas = document.body.createEl('canvas', {
      cls: 'rubber-hose-pop-canvas rubber-hose-canvas-idle',
      attr: { 'aria-hidden': 'true' },
    });
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Rubber Hose UI: Failed to create pop canvas context');
    this.ctx = ctx;

    this.boundResize = () => this.resize();
    this.boundPointerDown = (e: PointerEvent) => this.handlePointerDown(e);
    this.boundClick = (e: MouseEvent) => this.handleClick(e);
    this.boundChange = (e: Event) => this.handleChange(e);
    this.boundInput = (e: Event) => this.handleRangeInput(e);
    this.boundPointerUp = () => {
      this.isPointerDown = false;
      if (this.trombone) {
        this.trombone.dragging = false;
        this.trombone.lastActive = this.now;
      }
    };
    this.boundSelectionChange = () => this.handleDomSelectionChange();

    this.resize();
    window.addEventListener('resize', this.boundResize);
    // Capture pointerdown so we catch Live Preview task checkboxes BEFORE CodeMirror replaces the DOM!
    document.addEventListener('pointerdown', this.boundPointerDown, true);
    document.addEventListener('click', this.boundClick, true);
    document.addEventListener('change', this.boundChange, true);
    document.addEventListener('input', this.boundInput, true);
    document.addEventListener('selectionchange', this.boundSelectionChange);
    window.addEventListener('pointerup', this.boundPointerUp, true);
    window.addEventListener('pointercancel', this.boundPointerUp, true);
  }

  public destroy(): void {
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    window.removeEventListener('resize', this.boundResize);
    document.removeEventListener('pointerdown', this.boundPointerDown, true);
    document.removeEventListener('click', this.boundClick, true);
    document.removeEventListener('change', this.boundChange, true);
    document.removeEventListener('input', this.boundInput, true);
    document.removeEventListener('selectionchange', this.boundSelectionChange);
    window.removeEventListener('pointerup', this.boundPointerUp, true);
    window.removeEventListener('pointercancel', this.boundPointerUp, true);
    this.canvas.remove();
  }

  public spawnCheckboxPop(rect: DOMRect, checked: boolean): void {
    if (!this.getSettings().enableCheckboxPops) return;
    const cx = clamp(rect.left + rect.width / 2, 76, window.innerWidth - 76);
    const cy = clamp(rect.top - 8, 108, window.innerHeight - 24);
    this.pops.push({
      kind: 'checkbox',
      x: cx,
      y: cy,
      on: checked,
      start: this.now,
      life: checked ? 1.55 : 1.05,
    });
    this.ensureRunning();
  }

  public spawnTogglePop(rect: DOMRect, enabled: boolean): void {
    if (!this.getSettings().enableTogglePops) return;
    const nowMs = performance.now();
    if (nowMs - this.lastToggleEventMs < 240) return;
    this.lastToggleEventMs = nowMs;
    const cx = clamp(rect.left + rect.width / 2, 92, window.innerWidth - 92);
    // If the button is near the top (e.g. Reading/Editing view toggle in .view-header), pop cleanly below it
    const cy =
      rect.top < 118
        ? clamp(rect.bottom + 94, 118, window.innerHeight - 24)
        : clamp(rect.top - 6, 118, window.innerHeight - 24);
    this.pops.push({
      kind: 'toggle',
      x: cx,
      y: cy,
      on: enabled,
      start: this.now,
      life: 1.4,
    });
    this.ensureRunning();
  }

  public spawnBopPop(rect: DOMRect): void {
    if (!this.getSettings().enableBopPops) return;
    const nowMs = performance.now();
    if (nowMs - this.lastBopEventMs < 240) return;
    this.lastBopEventMs = nowMs;
    const cx = clamp(rect.left + rect.width / 2, 86, window.innerWidth - 86);
    const cy =
      rect.top < 116
        ? clamp(rect.bottom + 92, 116, window.innerHeight - 24)
        : clamp(rect.top - 6, 116, window.innerHeight - 24);
    this.pops.push({
      kind: 'bop',
      x: cx,
      y: cy,
      start: this.now,
      life: 1.75,
      seed: this.bopCounter++,
    });
    this.ensureRunning();
  }

  public spawnStarPop(rect: DOMRect): void {
    if (!this.getSettings().enableStarPops) return;
    const nowMs = performance.now();
    if (nowMs - this.lastStarEventMs < 140) return;
    this.lastStarEventMs = nowMs;
    const cx = clamp(rect.left + rect.width / 2, 64, window.innerWidth - 64);
    const cy = clamp(rect.top - 4, 96, window.innerHeight - 24);
    this.pops.push({
      kind: 'star',
      x: cx,
      y: cy,
      start: this.now,
      life: 1.15,
      seed: Math.random() * 100,
    });
    this.ensureRunning();
  }

  public updateSelectionTrombone(
    anchorX: number,
    anchorTop: number,
    anchorBottom: number,
    charCount: number,
    lineCount: number,
    origin: 'editor' | 'dom'
  ): void {
    if (!this.getSettings().enableSelectionTrombone) return;
    if (charCount < 1) {
      this.clearSelectionTrombone(origin);
      return;
    }

    const selectionKey = `${origin}:${charCount}:${lineCount}`;
    const isExisting = this.trombone !== null && this.trombone.source === 'selection';
    const changed = selectionKey !== this.lastSelectionKey;

    // Do not re-summon a faded-out trombone just because the user scrolled the page
    if (!isExisting && !changed) {
      return;
    }
    this.lastSelectionKey = selectionKey;

    // Soft-saturation curve: feels lively on 5-20 chars and stretches smoothly up to 1000+ chars
    const norm = clamp(charCount / (charCount + 36), 0.05, 1);
    const label = lineCount > 1 ? `${charCount}字·${lineCount}行` : `${charCount} 字`;

    const cx = clamp(anchorX, 102, window.innerWidth - 102);
    // Prefer sitting cleanly above the selection; flip below if selection is near the top bar
    const cy =
      anchorTop < 136
        ? clamp(anchorBottom + 118, 128, window.innerHeight - 22)
        : clamp(anchorTop - 12, 128, window.innerHeight - 22);

    if (this.trombone && this.trombone.source === 'selection') {
      this.trombone.selectionOrigin = origin;
      this.trombone.targetX = cx;
      this.trombone.targetY = cy;
      this.trombone.target = norm;
      this.trombone.label = label;
      this.trombone.dragging = this.isPointerDown;
      if (changed || this.isPointerDown) {
        this.trombone.lastActive = this.now;
      }
      this.trombone.holdDuration = 1.8;
    } else {
      // Start slightly retracted so even a quick double-click slides out with a cheerful musical note!
      const startShown = Math.max(0, norm - 0.18);
      this.trombone = {
        source: 'selection',
        selectionOrigin: origin,
        el: null,
        x: cx,
        y: cy,
        targetX: cx,
        targetY: cy,
        shown: startShown,
        target: norm,
        speed: 0.45,
        toot: -9,
        lastNote: this.now - 0.2,
        bornAt: this.now,
        lastActive: this.now,
        holdDuration: 1.8,
        dragging: this.isPointerDown,
        label,
        notes: [],
      };
    }

    this.ensureRunning();
  }

  public clearSelectionTrombone(origin?: 'editor' | 'dom'): void {
    if (!origin || this.lastSelectionKey.startsWith(`${origin}:`)) {
      this.lastSelectionKey = '';
    }
    if (!this.trombone || this.trombone.source !== 'selection') return;
    if (origin && this.trombone.selectionOrigin && this.trombone.selectionOrigin !== origin) return;

    this.trombone.dragging = false;
    // Gently fade out within ~0.24s once the user clears their selection
    const quickFadeLimit = this.now - (this.trombone.holdDuration - 0.24);
    if (this.trombone.lastActive > quickFadeLimit) {
      this.trombone.lastActive = quickFadeLimit;
    }
  }

  private handleDomSelectionChange(): void {
    if (!this.getSettings().enableSelectionTrombone) return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      this.clearSelectionTrombone('dom');
      return;
    }

    const anchorNode = sel.anchorNode;
    const anchorEl =
      anchorNode instanceof Element ? anchorNode : anchorNode?.parentElement ?? null;
    if (!anchorEl) {
      this.clearSelectionTrombone('dom');
      return;
    }

    // Live Preview (.cm-editor) is tracked directly via CodeMirror 6 ViewPlugin
    if (anchorEl.closest('.cm-editor')) return;

    // Only activate inside Markdown Reading View notes
    if (!anchorEl.closest('.markdown-preview-view, .markdown-rendered')) {
      this.clearSelectionTrombone('dom');
      return;
    }

    const raw = sel.toString();
    const nonSpace = raw.replace(/\s+/g, '').length;
    const charCount = nonSpace > 0 ? nonSpace : raw.replace(/[\r\n]/g, '').length;
    if (charCount < 1) {
      this.clearSelectionTrombone('dom');
      return;
    }

    const lineCount = Math.max(
      1,
      raw.split(/\r?\n/).filter((line) => line.trim().length > 0).length
    );

    const range = sel.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;

    const anchorX = rect.left + rect.width / 2;
    this.updateSelectionTrombone(anchorX, rect.top, rect.bottom, charCount, lineCount, 'dom');
  }

  private handlePointerDown(e: PointerEvent): void {
    if (e.button !== 0) return;
    this.isPointerDown = true;
    const target = e.target;
    if (!(target instanceof Element)) return;

    // 1. Markdown Task Checkboxes (Live Preview + Reading View + Tasks plugin + Playground)
    const cb =
      target instanceof HTMLInputElement && target.type === 'checkbox'
        ? target
        : target.closest('label.task-list-label')?.querySelector('input[type="checkbox"]');

    if (
      cb instanceof HTMLInputElement &&
      (cb.classList.contains('task-list-item-checkbox') ||
        cb.classList.contains('rh-demo-checkbox') ||
        cb.closest('.task-list-item') !== null ||
        cb.closest('.HyperMD-task-line') !== null)
    ) {
      this.lastCheckboxEventMs = performance.now();
      const rect = cb.getBoundingClientRect();
      if (rect.width > 0) {
        // Capture inverted state BEFORE CodeMirror mutates or replaces the DOM node!
        this.spawnCheckboxPop(rect, !cb.checked);
      }
      return;
    }

    // 2. Frontmatter / Properties boolean checkbox -> Lightbulb Toggle!
    if (
      cb instanceof HTMLInputElement &&
      cb.classList.contains('metadata-input-checkbox') &&
      this.getSettings().enableTogglePops
    ) {
      const rect = cb.getBoundingClientRect();
      if (rect.width > 0) {
        this.spawnTogglePop(rect, !cb.checked);
      }
      return;
    }

    // 3. Code block "Copy" button -> catch on pointerdown BEFORE CodeMirror re-renders the icon!
    const copyBtn = target.closest('button.copy-code-button');
    if (copyBtn instanceof Element) {
      this.lastCopyEventMs = performance.now();
      const rect = copyBtn.getBoundingClientRect();
      if (rect.width > 0 && this.onCopyButtonClick) {
        this.onCopyButtonClick(rect);
      }
      return;
    }

    // 4. Folding Headings, Lists, Properties & Callouts -> Red Dome BOP! (captured before CM6 mutates DOM)
    if (this.getSettings().enableBopPops) {
      const foldEl = target.closest(
        '.collapse-indicator, .cm-fold-indicator, .cm-foldPlaceholder, .metadata-properties-heading, .callout.is-collapsible > .callout-title'
      );
      if (foldEl instanceof Element) {
        const rect = foldEl.getBoundingClientRect();
        if (rect.width > 0) {
          this.spawnBopPop(rect);
        }
      }
    }
  }

  private handleChange(e: Event): void {
    // Fallback for keyboard (Spacebar) checkbox toggles
    if (performance.now() - this.lastCheckboxEventMs < 260) return;
    const target = e.target;
    if (!(target instanceof HTMLInputElement) || target.type !== 'checkbox') return;

    if (
      target.classList.contains('task-list-item-checkbox') ||
      target.classList.contains('rh-demo-checkbox') ||
      target.closest('.task-list-item') !== null ||
      target.closest('.HyperMD-task-line') !== null
    ) {
      this.lastCheckboxEventMs = performance.now();
      const rect = target.getBoundingClientRect();
      if (rect.width > 0) {
        this.spawnCheckboxPop(rect, target.checked);
      }
    }
  }

  private handleClick(e: MouseEvent): void {
    const target = e.target;
    // IMPORTANT: Must check `Element` (not `HTMLElement`) because clicks on <svg>/<path>
    // icons inside buttons, fold arrows, and tabs are SVGElement, NOT HTMLElement!
    if (!(target instanceof Element)) return;
    const s = this.getSettings();

    // 1. Code block "Copy" button fallback (keyboard activation / deduped with pointerdown)
    const copyBtn = target.closest('button.copy-code-button');
    if (copyBtn instanceof Element) {
      if (performance.now() - this.lastCopyEventMs >= 300) {
        this.lastCopyEventMs = performance.now();
        const rect = copyBtn.getBoundingClientRect();
        if (rect.width > 0 && this.onCopyButtonClick) {
          this.onCopyButtonClick(rect);
        }
      }
      return;
    }

    // 1b. Primary CTA buttons, fold triggers (keyboard fallback) & demo bop button -> Red Dome BOP!
    if (s.enableBopPops) {
      const bopBtn = target.closest(
        'button.mod-cta, .rh-demo-bop, .collapse-indicator, .cm-fold-indicator, .cm-foldPlaceholder, .metadata-properties-heading, .callout.is-collapsible > .callout-title'
      );
      if (bopBtn instanceof Element) {
        const rect = bopBtn.getBoundingClientRect();
        if (rect.width > 0) {
          this.spawnBopPop(rect);
        }
        return;
      }
    }

    // 2. Settings toggle switch (.checkbox-container) & Reading/Editing view mode toggle -> Lightbulb CLICK!
    if (s.enableTogglePops) {
      const toggleEl = target.closest('.checkbox-container');
      if (toggleEl instanceof Element) {
        const rect = toggleEl.getBoundingClientRect();
        window.requestAnimationFrame(() => {
          if (!toggleEl.isConnected) return;
          this.spawnTogglePop(rect, toggleEl.classList.contains('is-enabled'));
        });
        return;
      }

      // Reading / Editing view switch button in the top-right of every note (.view-action)
      const viewAction = target.closest('.view-header .view-action');
      if (viewAction instanceof Element) {
        const label = viewAction.getAttribute('aria-label') || '';
        const hasModeIcon =
          viewAction.querySelector('svg.lucide-book-open, svg.lucide-edit-3, svg.lucide-pencil') !== null;
        if (hasModeIcon || /阅读|编辑|reading|editing|source/i.test(label)) {
          const rect = viewAction.getBoundingClientRect();
          const leafContent = viewAction.closest('.workspace-leaf-content');
          window.requestAnimationFrame(() => {
            // Lightbulb ON = Editing/Writing mode ("source"), OFF = Reading mode ("preview")
            const mode = leafContent?.getAttribute('data-mode');
            const isEditing = mode ? mode === 'source' : /阅读|reading/i.test(label);
            if (rect.width > 0) {
              this.spawnTogglePop(rect, isEditing);
            }
          });
          return;
        }
      }
    }

    // 4. Tags & Internal TOC Anchor Links -> Kicking Yellow Star POP!
    if (s.enableStarPops) {
      const starEl = target.closest(
        'a.tag, .cm-hashtag, .multi-select-pill-content, a.internal-link, .cm-hmd-internal-link, .rh-demo-star'
      );
      if (starEl instanceof Element) {
        const rect = starEl.getBoundingClientRect();
        if (rect.width > 0) {
          this.spawnStarPop(rect);
        }
      }
    }
  }

  private handleRangeInput(e: Event): void {
    if (!this.getSettings().enableSliderPops) return;
    const target = e.target;
    if (!(target instanceof HTMLInputElement) || target.type !== 'range') return;

    const min = parseFloat(target.min) || 0;
    const max = parseFloat(target.max) || 100;
    const val = parseFloat(target.value);
    const norm = max > min ? clamp((val - min) / (max - min), 0, 1) : 0.5;
    const rect = target.getBoundingClientRect();
    const cx = clamp(rect.left + rect.width / 2, 100, window.innerWidth - 100);
    const cy = clamp(rect.top - 10, 125, window.innerHeight - 24);

    if (this.trombone && this.trombone.source === 'range' && this.trombone.el === target) {
      this.trombone.target = norm;
      this.trombone.x = cx;
      this.trombone.y = cy;
      this.trombone.targetX = cx;
      this.trombone.targetY = cy;
      this.trombone.lastActive = this.now;
      this.trombone.dragging = true;
      this.trombone.label = target.value;
    } else {
      this.trombone = {
        source: 'range',
        el: target,
        x: cx,
        y: cy,
        targetX: cx,
        targetY: cy,
        shown: norm,
        target: norm,
        speed: 0,
        toot: -9,
        lastNote: 0,
        bornAt: this.now,
        lastActive: this.now,
        holdDuration: 0.95,
        dragging: true,
        label: target.value,
        notes: [],
      };
    }
    this.ensureRunning();
  }

  private resize(): void {
    const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
    const topOffset = 38;
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight - topOffset);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.setCssStyles({ top: `${topOffset}px`, width: `${w}px`, height: `${h}px` });
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, -topOffset * dpr);
  }

  private ensureRunning(): void {
    this.canvas.removeClass('rubber-hose-canvas-idle');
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

    const calm = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const g = this.ctx;
    const topOffset = 38;
    const dpr = this.canvas.width / Math.max(1, window.innerWidth);
    g.setTransform(dpr, 0, 0, dpr, 0, -topOffset * dpr);
    g.clearRect(0, topOffset, window.innerWidth, window.innerHeight);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.imageSmoothingQuality = 'high';

    this.pops = this.pops.filter((p) => this.now - p.start < p.life);
    for (const pop of this.pops) {
      const elapsed = this.now - pop.start;
      const fadeIn = clamp(elapsed / 0.08);
      const fadeOut = clamp((pop.life - elapsed) / 0.24);
      const alpha = Math.min(fadeIn, fadeOut);
      if (pop.kind === 'checkbox') {
        this.drawCheckbox(g, pop, elapsed, alpha, calm);
      } else if (pop.kind === 'toggle') {
        this.drawToggle(g, pop, elapsed, alpha, calm);
      } else if (pop.kind === 'bop') {
        this.drawBop(g, pop, elapsed, alpha, calm);
      } else {
        this.drawStar(g, pop, elapsed, alpha, calm);
      }
    }

    if (this.trombone) {
      const tb = this.trombone;
      const idleFor = this.now - tb.lastActive;
      const disconnected = tb.source === 'range' && (!tb.el || !tb.el.isConnected);
      if (disconnected || (!tb.dragging && idleFor > tb.holdDuration)) {
        this.trombone = null;
      } else {
        const fadeIn = clamp((this.now - tb.bornAt) / 0.1);
        const fadeOut = tb.dragging ? 1 : clamp((tb.holdDuration - idleFor) / 0.34);
        const alpha = Math.min(fadeIn, fadeOut);
        this.drawTrombone(g, tb, dt, alpha, calm);
      }
    }

    if (this.pops.length > 0 || this.trombone) {
      this.rafId = window.requestAnimationFrame((nextMs) => this.tick(nextMs));
    } else {
      this.canvas.addClass('rubber-hose-canvas-idle');
    }
  }

  private drawCheckbox(
    g: CanvasRenderingContext2D,
    pop: CheckboxPop,
    elapsed: number,
    alpha: number,
    calm: boolean
  ): void {
    const scale = 0.5;
    const t = this.now;
    const k = elapsed * FPS;
    const on = pop.on;
    const G = 190;
    const CX = 150;
    const BW = 98;
    const bob = calm ? 0 : beat(t, 0.15);
    const hit = calm ? 0 : ring(k - 3, 12);
    const sy = 1 + 0.03 * bob - 0.1 * hit;
    const sx = 1 - 0.01 * bob + 0.07 * hit;
    const foot = G - 8;
    const bot = foot - 26;
    const cy = bot - (BW * sy) / 2;
    const marked = on ? k >= 3 : k < 3;

    g.save();
    g.globalAlpha = alpha;
    g.translate(pop.x - CX * scale, pop.y - G * scale);
    g.scale(scale, scale);

    g.fillStyle = 'rgba(251, 231, 192, 0.9)';
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.beginPath();
    g.ellipse(CX, G - 10, 72, 16, 0, 0, TAU);
    g.fill();
    g.stroke();

    leg(g, CX - 22, bot - 14, CX - 30, foot, -4, { dir: -1, w: 38 });
    leg(g, CX + 22, bot - 14, CX + 30, foot, 4, { dir: 1, w: 38 });

    const sw = on ? clamp(k / 3) : 0;
    const done = on ? clamp((k - 5) / 5) : 0;
    let hx: number;
    let hy: number;
    let sag: number;
    let turn = 0;
    const wipe = on || calm ? 0 : Math.abs(clamp(1 - k / 6) * Math.sin(k * 1.6));
    if (!on && wipe > 0.02) {
      hx = CX + BW / 2 + 4 - wipe * 36;
      hy = cy + 30 - wipe * 18;
      sag = 22;
      turn = -1.6;
    } else if (!on) {
      hx = CX + BW / 2 - 3;
      hy = cy + 32;
      sag = -28;
      turn = 1.3;
    } else if (done > 0) {
      hx = lerp(CX + 24, CX + BW / 2 + 22, ease.out(done));
      hy = lerp(cy + 8, cy - 62 - bob * 4, ease.out(done));
      sag = lerp(-30, 12, done);
    } else {
      hx = lerp(CX + BW / 2 + 40, CX + 24, ease.out(sw));
      hy = lerp(cy - 50, cy + 8, ease.out(sw));
      sag = -30;
      turn = 0.6;
    }

    const R = { w: 27, turn };
    const across = on ? hx < CX + BW / 2 + 8 : wipe > 0.02;
    const lx = CX - BW / 2 + 3;
    const ly = cy + 32;
    const la = reach(g, CX - BW / 2 + 16, cy - 8, lx, ly, 28, { w: 26, turn: -1.3 });
    const ra = across ? 0 : reach(g, CX + BW / 2 - 16, cy - (on ? 4 : 8), hx, hy, sag, R);

    place(g, getArt(on && k >= 3 ? 'box-1' : 'box-0'), CX, bot, BW, { ay: 1, sx, sy });
    if (marked) {
      const s = on
        ? calm
          ? 1
          : [1.4, 0.9, 1.06][Math.min(2, Math.floor(k - 3))] ?? 1
        : 1 - clamp(k / 3) * 0.5;
      place(g, getArt('check'), CX + 4, cy + 12, 84 * s, { rot: -0.06 });
    }
    hand(g, 'knuckle', lx, ly, la, 26, 1);
    if (across) {
      arm(g, 'knuckle', CX + BW / 2 - 1, cy - 4, hx, hy, sag, { ...R, inward: -1 });
    } else {
      hand(g, on ? 'fist' : 'knuckle', hx, hy, ra, 27, -1);
    }

    if (!calm && on) {
      for (let i = 0; i < 8; i++) {
        const q = (k - 3) / 9;
        if (q < 0 || q >= 1) break;
        const a = hash(i * 3.3) * TAU;
        const r = 34 + ease.out(q) * (26 + hash(i * 7.7) * 34);
        const s = (2.2 + hash(i * 1.9) * 3.2) * (1 - q);
        g.fillStyle = INK;
        g.beginPath();
        g.ellipse(
          CX + 4 + Math.cos(a) * r,
          cy + 12 + Math.sin(a) * r * 0.85 + q * q * 16,
          s,
          s * 0.72,
          a,
          0,
          TAU
        );
        g.fill();
      }
      if (k >= 3 && k < 9) {
        ticks(g, CX + 4, cy + 10, 8, 62 + k, 72 + k * 2, 0, TAU, 2.4, Math.floor(k / 2));
      }
      sfx(g, getArt('sfx-splat'), 62, 44, 106, Math.floor((k - 3) / 2), 0.55, false, -0.1);
    }

    if (!calm && !on) {
      burst(g, getArt('puff'), CX + 4, cy + 14, (k - 1) / 9, 3, {
        r0: 6,
        r1: 46,
        size: 34,
        a0: -2.6,
        a1: -0.5,
        seed: 4,
      });
    }

    g.restore();
  }

  private drawToggle(
    g: CanvasRenderingContext2D,
    pop: TogglePop,
    elapsed: number,
    alpha: number,
    calm: boolean
  ): void {
    const scale = 0.48;
    const t = this.now;
    const k = elapsed * FPS;
    const on = pop.on;
    const CX = 150;
    const TY = 132;
    const TW = 224;
    const X0 = CX - 70;
    const X1 = CX + 70;
    const BY = 112;
    const BH = 106;

    const m = clamp(k / 5);
    const e = ease.inOut(m);
    const bob = calm ? 0 : beat(t, on ? 0 : 0.5) * (on ? 1 : 0.35);
    const x = on ? lerp(X0, X1, e) : lerp(X1, X0, e);
    const lit = on ? m > 0.55 : m < 0.45;
    const land = calm ? 0 : ring(k - 5, 12);
    const sx = 1 + 0.55 * Math.sin(Math.PI * m) - 0.1 * land;
    const sy = 1 - 0.16 * Math.sin(Math.PI * m) + 0.12 * land + 0.03 * bob;
    const y = BY - bob * (lit ? 5 : 1.5);
    const tilt = (lit ? 0.14 : -0.16) + (on ? -1 : 1) * 0.25 * Math.sin(Math.PI * m);

    g.save();
    g.globalAlpha = alpha;
    g.translate(pop.x - CX * scale, pop.y - 185 * scale);
    g.scale(scale, scale);

    if (lit) {
      g.fillStyle = 'rgba(255, 208, 82, 0.42)';
      g.beginPath();
      g.arc(x, y - 12, 60 + (calm ? 0 : beat(t) * 3), 0, TAU);
      g.fill();
    }

    place(g, getArt(lit ? 'track-0' : 'track-1'), CX, TY, TW);

    if (lit) {
      const f = calm ? 0 : Math.floor(t * 6) % 2;
      ticks(g, x, y - 12, 9, 58, 70 + f * 4, -Math.PI * 1.08 + f * 0.17, Math.PI * 0.08 + f * 0.17, 2.6, f);
    }

    const up = lit ? clamp((k - 4) / 4) : 0;
    const sh = y + 2;
    if (up > 0) {
      arm(g, 'fist', x - 20, sh, x - lerp(36, 58, up), lerp(sh, y - 62 - bob * 4, up), -10, {
        w: 27,
        turn: 0.2,
      });
      arm(g, 'fist', x + 20, sh, x + lerp(36, 58, up), lerp(sh, y - 62 - bob * 4, up), 10, {
        w: 27,
        turn: -0.2,
      });
    }

    place(g, getArt(lit ? 'bulb-1' : 'bulb-0'), x, y + BH * 0.5, (BH * 320) / 420, {
      ay: 1,
      sx,
      sy,
      rot: tilt,
    });

    if (!calm) {
      sfx(g, getArt('sfx-click'), on ? 70 : 230, 40, 104, Math.floor((k - 4) / 2), 0.55, false, on ? -0.08 : 0.08);
    }

    g.restore();
  }

  private drawBop(
    g: CanvasRenderingContext2D,
    pop: BopPop,
    elapsed: number,
    alpha: number,
    calm: boolean
  ): void {
    // Red dome button flattened by gloved fist with stars, BOP!, and circling birds!
    const scale = 0.48;
    const t = this.now;
    const G = 190;
    const CX = 150;
    const BW = 150;
    const IDLE_H = (BW * 362) / 420;
    const SQ_W = BW * 1.07;
    const SQ_H = (SQ_W * 197) / 420;
    const top = G - SQ_H + 8;

    const a = elapsed * FPS;
    const hold = 0.24;
    const b = (elapsed - hold) * FPS;
    const hit = a >= 2 && b < 1;
    const dazed = !hit && b >= 1;
    const bob = calm ? 0 : beat(t);
    const k = calm ? 0 : ring(b - 1);

    g.save();
    g.globalAlpha = alpha;
    g.translate(pop.x - CX * scale, pop.y - G * scale);
    g.scale(scale, scale);

    // Arms
    for (const side of [-1, 1]) {
      const p = hit ? 1 : 0;
      const sway = dazed && !calm ? Math.sin(t * 2.8 + side * 2) : 0;
      const hx = lerp(102, 114, p) - (dazed ? 8 : 0) + sway * 5;
      const hy = Math.min(G - 4, lerp(G - 6, G - 64, p));
      arm(g, 'palm', CX + side * 44, G - 11, CX + side * hx, hy, -side * (10 + sway * 6), {
        w: 30,
        turn: -side * (lerp(0.55, -0.45, p) + (dazed ? 0.35 + sway * 0.12 : 0)),
      });
    }

    if (hit) {
      place(g, getArt('bop-1'), CX, G, SQ_W, { ay: 1 });
    } else {
      place(g, getArt(dazed ? 'bop-2' : 'bop-0'), CX, G, BW, {
        ay: 1,
        sy: (dazed ? 517 / 536 : 1) * (1 + 0.3 * k + 0.035 * bob * (dazed ? 0.3 : 1)),
        sx: 1 - 0.13 * k - 0.012 * bob,
        rot: dazed && !calm ? Math.sin(t * 3.1) * 0.035 : 0,
      });
    }

    // Circling birds when dazed
    if (dazed) {
      const q = b - 1;
      const s = calm ? 1 : [0.3, 0.8, 1.2, 1][Math.min(3, Math.floor(q / 2))];
      const f = Math.floor(t * FPS);
      const list = [0, 1, 2]
        .map((i) => {
          const an = (calm ? 0.6 : t * 5.2) + (i * TAU) / 3;
          return { i, x: Math.cos(an), y: Math.sin(an) };
        })
        .sort((u, v) => u.y - v.y);
      for (const o of list) {
        place(
          g,
          getArt((Math.floor(f / 3) + o.i) % 2 ? 'bird-1' : 'bird-0'),
          CX + 2 + o.x * 52,
          G - IDLE_H * (1 + 0.3 * k) - 20 + o.y * 10,
          (30 + o.y * 4) * s,
          { flip: o.y > 0, rot: o.x * 0.25 * (o.y > 0 ? -1 : 1) }
        );
      }
    }

    // Giant gloved fist slamming down!
    if (!calm && a >= 0 && b < 4) {
      const fy =
        a < 2
          ? lerp(-70, top - 40, a / 2)
          : b < 0
            ? top - 40 + (a < 4 ? 3 : 0)
            : top - 40 - (b + 1) * 62;
      arm(g, 'fist', CX - 84, -40, CX + 6, fy, 26, { w: 62, to: Math.PI / 2, inward: -1 });
    }

    if (!calm) {
      const sp = (a - 2) / 9;
      burst(g, getArt('spark'), CX, top + 14, sp, 5, {
        r0: 50,
        r1: 112,
        size: 26,
        a0: -Math.PI * 0.94,
        a1: -Math.PI * 0.06,
        seed: pop.seed,
      });
      if (a >= 2 && a < 7) {
        ticks(g, CX, top + 20, 9, 84 + a * 2, 98 + a * 3, -Math.PI * 0.98, -Math.PI * 0.02, 2.4, Math.floor(a / 2));
      }
      sfx(g, getArt('sfx-bop'), 236, 46, 104, Math.floor((a - 2) / 2), 0.55, false, 0.06);
    }

    g.restore();
  }

  private drawStar(
    g: CanvasRenderingContext2D,
    pop: StarPop,
    elapsed: number,
    alpha: number,
    calm: boolean
  ): void {
    // Cheerful kicking chorus-line yellow star + POP!
    const scale = 0.62;
    const t = this.now;
    const k = elapsed * FPS;
    const G = 152;
    const CX = 90;
    const SW = 66;
    const SH = (SW * 288) / 300;
    const CY = 92;

    const bob = calm ? 0 : beat(t, pop.seed);
    const bounce = calm ? 0 : ring(k, 12);
    const kick = calm ? 0 : Math.sin(t * Math.PI * 2.4 + pop.seed);
    const y = CY - bob * 6;
    const s = 1 + 0.34 * bounce;
    const ly = y + SH * 0.17;

    g.save();
    g.globalAlpha = alpha;
    g.translate(pop.x - CX * scale, pop.y - G * scale);
    g.scale(scale, scale);

    leg(g, CX - 9, ly, CX - 13 - Math.max(0, kick) * 14, G - 8 - Math.max(0, kick) * 18, -3, {
      dir: -1,
      w: 24,
      rot: Math.max(0, kick) * 0.6,
    });
    leg(g, CX + 9, ly, CX + 13 + Math.max(0, -kick) * 14, G - 8 - Math.max(0, -kick) * 18, 3, {
      dir: 1,
      w: 24,
      rot: Math.max(0, -kick) * 0.6,
    });
    arm(g, 'fist', CX - SW * 0.22, y - 3, CX - SW * 0.46, y - SH * 0.44 - bob * 4, -4, { w: 19 });
    arm(g, 'fist', CX + SW * 0.22, y - 3, CX + SW * 0.46, y - SH * 0.44 - bob * 4, 4, { w: 19 });
    place(g, getArt('star-0'), CX, y + SH / 2, SW, {
      ay: 1,
      sx: s * (1 - 0.03 * bob),
      sy: s * (1 + 0.04 * bob),
    });

    if (!calm && k >= 0 && k < 8) {
      ticks(g, CX, y, 8, 36 + k, 44 + k * 2, 0, TAU, 2.2, Math.floor(k / 2));
    }
    if (!calm) {
      sfx(g, getArt('sfx-pop'), CX + 44, 30, 86, Math.floor(k / 2), 0.45, false, 0.08);
    }

    g.restore();
  }

  private drawTrombone(
    g: CanvasRenderingContext2D,
    tb: TromboneState,
    dt: number,
    alpha: number,
    calm: boolean
  ): void {
    const scale = 0.56;
    const t = this.now;
    const W = 300;
    const G = 190;
    const BW = 146;
    const BH = (BW * 557) / 620;
    const BX = 4;
    const BY = 30;
    const HOLES: [[number, number], [number, number]] = [
      [0.88, 0.8025],
      [0.876, 0.936],
    ];
    const HOLE = [2.4, 4.9];
    const Y2 = BY + BH * HOLES[1][1];
    const E0 = 178;
    const E1 = 282;
    const BELL = [BX + BW * 0.84, BY + BH * 0.2];

    const was = tb.shown;
    const smoothPos = calm ? 1 : 1 - Math.exp(-dt * 14);
    tb.x = lerp(tb.x, tb.targetX, smoothPos);
    tb.y = lerp(tb.y, tb.targetY, smoothPos);
    tb.shown = calm ? tb.target : lerp(tb.shown, tb.target, 1 - Math.exp(-dt * 24));
    tb.speed = lerp(tb.speed, Math.abs(tb.shown - was) / Math.max(dt, 0.001), 0.3);

    const f = Math.floor(t * FPS);
    const bob = calm ? 0 : beat(t, 0.4);
    const puff = clamp(tb.speed * 0.6);
    const end = lerp(E0, E1, tb.shown);
    const hy = BY - bob * 2;

    const tootThreshold = tb.source === 'selection' ? 0.85 : 1.4;
    if (!calm && tb.speed > tootThreshold && t - tb.toot > 0.8) tb.toot = t;
    if (!calm && tb.speed > 0.08 && t - tb.lastNote > 0.15) {
      tb.lastNote = t;
      tb.notes.push({ t, s: hash(t * 9.1), flip: hash(t * 3.3) < 0.5 });
    }
    tb.notes = tb.notes.filter((n) => t - n.t < 1.1);

    const tube = (p: Path2D, w: number, ink = 2.3) => {
      g.lineCap = 'butt';
      g.strokeStyle = INK;
      g.lineWidth = w;
      g.stroke(p);
      g.strokeStyle = GOLD;
      g.lineWidth = w - ink * 2;
      g.stroke(p);
      g.lineCap = 'round';
    };

    g.save();
    g.globalAlpha = alpha;
    g.translate(tb.x - (W / 2) * scale, tb.y - G * scale);
    g.scale(scale, scale);

    g.fillStyle = 'rgba(251, 231, 192, 0.92)';
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.beginPath();
    g.roundRect(0, 12, W, 192, 24);
    g.fill();
    g.stroke();

    g.strokeStyle = INK;
    g.lineWidth = 2.2;
    g.beginPath();
    for (let i = 0; i <= 10; i++) {
      const sx = lerp(E0, E1, i / 10) - 24;
      g.moveTo(sx, Y2 + 24);
      g.lineTo(sx, Y2 + (i % 5 ? 18 : 13));
    }
    g.stroke();

    leg(g, BX + 44, hy + BH * 0.88, BX + 34, G - 6, -3, { dir: -1, w: 34 });
    leg(g, BX + 76, hy + BH * 0.91, BX + 88, G - 6, 3, { dir: 1, w: 34 });

    const hsx = 1 + 0.035 * puff;
    const hsy = 1 + 0.02 * bob - 0.02 * puff;
    const at = (px: number, py: number): [number, number] => [
      BX + BW / 2 + (px - 0.5) * BW * hsx,
      hy + BH - (1 - py) * BH * hsy,
    ];
    const horn = () => place(g, getArt('trombone'), BX + BW / 2, hy + BH, BW, { ay: 1, sx: hsx, sy: hsy });
    horn();

    const [x1, y1] = at(HOLES[0][0], HOLES[0][1]);
    const [x2, y2] = at(HOLES[1][0], HOLES[1][1]);
    for (const [x, y] of [
      [x1, y1],
      [x2, y2],
    ]) {
      g.save();
      g.beginPath();
      g.ellipse(x, y, HOLE[0], HOLE[1], 0, 0, TAU);
      g.rect(x, y - 12, W, 24);
      g.clip();
      const p = new Path2D();
      p.moveTo(x - HOLE[0] - 1, y);
      p.lineTo(end - 6, y);
      tube(p, 7.6, 1.9);
      g.restore();
    }

    const post = new Path2D();
    post.moveTo(end - 24, y1);
    post.lineTo(end - 24, y1 - 40);
    tube(post, 9);
    g.fillStyle = GOLD;
    g.strokeStyle = INK;
    g.lineWidth = 2.3;
    g.beginPath();
    g.arc(end - 24, y1 - 42, 6.2, 0, TAU);
    g.fill();
    g.stroke();
    g.fillStyle = LITE;
    g.beginPath();
    g.arc(end - 26, y1 - 44, 1.8, 0, TAU);
    g.fill();

    const r = (y2 - y1) / 2;
    const u = new Path2D();
    u.moveTo(end - 42, y1);
    u.lineTo(end, y1);
    u.arc(end, y1 + r, r, -Math.PI / 2, Math.PI / 2);
    u.lineTo(end - 42, y2);
    tube(u, 12.5);

    g.strokeStyle = INK;
    g.lineWidth = 2.4;
    g.beginPath();
    for (const y of [y1, y2]) {
      g.moveTo(end - 42, y - 6.25);
      g.lineTo(end - 42, y + 6.25);
    }
    g.stroke();
    g.strokeStyle = LITE;
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(end - 38, y1 - 2.2);
    g.lineTo(end - 4, y1 - 2.2);
    g.stroke();

    const hx = end - 24;
    const gy = y1 - 22;
    const way = hose(g, BX + BW * 0.27, hy + BH * 0.73, hx - 11, gy, 10 + 3 * tb.shown, 7, -0.16);
    g.save();
    g.beginPath();
    g.arc(BX + BW * 0.28, hy + BH * 0.66, BW * 0.2, 0, TAU);
    g.rect(BX + BW * 0.36, hy + BH * 0.585, BW * 0.285, BH * 0.2);
    g.clip();
    horn();
    g.restore();
    hand(g, 'fist', hx - 11, gy, way, 25, -1);

    if (tb.dragging && !calm) {
      ticks(g, end - 24, y1 - 52, 3, 8, 16, -2.3, -0.85, 2.2, f >> 2);
    }

    for (const n of tb.notes) {
      const k = (t - n.t) / 1.1;
      const kk = Math.floor(k * 13) / 13;
      place(
        g,
        getArt('note'),
        BELL[0] + 22 + kk * (50 + n.s * 60),
        BELL[1] - 8 - kk * (36 + n.s * 30) + Math.sin(kk * 9 + n.s * 6) * 5,
        24 * (kk < 0.6 ? 1 : 2.5 - 2.5 * kk),
        { rot: (n.s - 0.5) * 0.7, flip: n.flip }
      );
    }

    const labelFontSize = tb.label.length > 6 ? 18 : 22;
    const labelX = clamp(end - 24, 152, W - (tb.label.length > 6 ? 58 : 42));
    write(g, tb.label, labelX, Y2 + 40, labelFontSize);
    if (!calm) {
      sfx(g, getArt('sfx-toot'), 236, 34, 96, Math.floor((t - tb.toot) * 12), 0.5, false, -0.05);
    }

    g.restore();
  }
}
