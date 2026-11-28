// 12fps vintage 1930s film grain, dust & scratch overlay ported from gallery/index.html
import { hash } from './hose-drawing';

export class FilmOverlay {
  private container: HTMLDivElement;
  private grainEl: HTMLDivElement;
  private dustCanvas: HTMLCanvasElement;
  private flickEl: HTMLDivElement;
  private dg: CanvasRenderingContext2D;

  private active = false;
  private rafId = 0;
  private lastStep = -1;
  private scratch: { x: number; life: number; dark: boolean } | null = null;
  private boundResize: () => void;

  constructor() {
    this.container = document.createElement('div');
    this.container.className = 'rubber-hose-film-layer';
    this.container.setAttribute('aria-hidden', 'true');

    this.grainEl = document.createElement('div');
    this.grainEl.className = 'rh-film-grain';

    this.dustCanvas = document.createElement('canvas');
    this.dustCanvas.className = 'rh-film-dust';

    this.flickEl = document.createElement('div');
    this.flickEl.className = 'rh-film-flick';

    this.container.append(this.grainEl, this.dustCanvas, this.flickEl);

    const ctx = this.dustCanvas.getContext('2d');
    if (!ctx) throw new Error('Rubber Hose UI: Failed to get film dust context');
    this.dg = ctx;

    // Pre-generate 220x220 warm grain tile (same algorithm as gallery/index.html)
    const tile = document.createElement('canvas');
    tile.width = 220;
    tile.height = 220;
    const tctx = tile.getContext('2d');
    if (tctx) {
      const imgData = tctx.createImageData(220, 220);
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        const v = 196 + Math.random() * 59;
        data[i] = v;
        data[i + 1] = v * 0.98;
        data[i + 2] = v * 0.94;
        data[i + 3] = 255;
      }
      tctx.putImageData(imgData, 0, 0);
      this.grainEl.style.backgroundImage = `url(${tile.toDataURL('image/png')})`;
    }

    this.boundResize = () => this.resize();
  }

  public setEnabled(enabled: boolean): void {
    if (enabled === this.active) return;
    this.active = enabled;

    if (enabled) {
      document.body.appendChild(this.container);
      this.resize();
      window.addEventListener('resize', this.boundResize);
      this.lastStep = -1;
      this.rafId = requestAnimationFrame((ms) => this.tick(ms));
    } else {
      this.stop();
    }
  }

  public destroy(): void {
    this.stop();
  }

  private stop(): void {
    this.active = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    window.removeEventListener('resize', this.boundResize);
    this.container.remove();
  }

  private resize(): void {
    this.dustCanvas.width = window.innerWidth;
    this.dustCanvas.height = window.innerHeight;
  }

  private tick(ms: number): void {
    if (!this.active) return;
    this.rafId = requestAnimationFrame((nextMs) => this.tick(nextMs));

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      this.dg.clearRect(0, 0, this.dustCanvas.width, this.dustCanvas.height);
      this.flickEl.style.opacity = '0';
      return;
    }

    const k = Math.floor((ms / 1000) * 12);
    if (k === this.lastStep) return;
    this.lastStep = k;

    this.grainEl.style.backgroundPosition = `${Math.floor(hash(k * 1.7) * 220)}px ${Math.floor(hash(k * 2.9) * 220)}px`;
    this.flickEl.style.opacity = (
      hash(k * 8.7) < 0.2 ? 0.02 + hash(k * 3.3) * 0.035 : 0
    ).toFixed(3);

    const W = this.dustCanvas.width;
    const H = this.dustCanvas.height;
    const dg = this.dg;
    dg.clearRect(0, 0, W, H);

    if (!this.scratch && hash(k * 5.9) < 0.05) {
      this.scratch = {
        x: hash(k * 7.7) * W,
        life: 3 + Math.floor(hash(k) * 8),
        dark: hash(k * 2.2) < 0.6,
      };
    }
    if (this.scratch) {
      this.scratch.x += (hash(k * 9.9) - 0.5) * 5;
      dg.strokeStyle = this.scratch.dark ? 'rgba(60,40,25,.32)' : 'rgba(255,250,235,.42)';
      dg.lineWidth = 1;
      dg.beginPath();
      dg.moveTo(this.scratch.x, 0);
      dg.lineTo(this.scratch.x + (hash(k * 1.3) - 0.5) * 6, H);
      dg.stroke();
      if (--this.scratch.life <= 0) this.scratch = null;
    }

    const n = hash(k * 3.9) < 0.45 ? 1 + Math.floor(hash(k * 6.1) * 3) : 0;
    dg.fillStyle = 'rgba(50,34,20,.45)';
    dg.strokeStyle = 'rgba(50,34,20,.4)';
    dg.lineWidth = 1.1;
    for (let i = 0; i < n; i++) {
      const px = hash(k * 2.3 + i * 7.1) * W;
      const py = hash(k * 5.1 + i * 3.3) * H;
      const r = 0.8 + hash(k + i * 9.7) * 2.0;
      if (hash(k * 1.1 + i) < 0.25) {
        dg.beginPath();
        dg.moveTo(px, py);
        dg.quadraticCurveTo(
          px + 14 * (hash(i + k) - 0.5),
          py + 9,
          px + 18 * (hash(i * 2 + k) - 0.5),
          py + 22
        );
        dg.stroke();
      } else {
        dg.beginPath();
        dg.ellipse(px, py, r, r * (0.6 + hash(i * 4 + k) * 0.8), hash(i + k * 2) * 3, 0, Math.PI * 2);
        dg.fill();
      }
    }
  }
}
