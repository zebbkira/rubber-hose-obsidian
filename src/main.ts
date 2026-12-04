import { MarkdownView, Notice, Plugin } from 'obsidian';
import { EditorView, ViewPlugin, type ViewUpdate } from '@codemirror/view';
import { PAPER_DATA_URI } from './assets';
import { RubberHosePlaygroundModal } from './demo-modal';
import { FilmOverlay } from './film-overlay';
import { ensureHoseFont, preloadAllArt } from './hose-drawing';
import { PenOverlay } from './pen-overlay';
import { ReadingThermoOverlay } from './reading-thermo';
import {
  DEFAULT_SETTINGS,
  RubberHoseSettingTab,
  type RubberHoseSettings,
} from './settings';
import { TabCharacterOverlay } from './tab-character';
import { ToasterNoticeOverlay } from './toaster-notice';
import { WidgetPopOverlay } from './widget-pops';

interface ObsidianCustomCss {
  theme?: string;
}

export default class RubberHosePlugin extends Plugin {
  settings: RubberHoseSettings = { ...DEFAULT_SETTINGS };
  private penOverlay!: PenOverlay;
  private toasterOverlay!: ToasterNoticeOverlay;
  private widgetPopOverlay!: WidgetPopOverlay;
  private readingThermoOverlay!: ReadingThermoOverlay;
  private tabCharacterOverlay!: TabCharacterOverlay;
  private filmOverlay!: FilmOverlay;
  private leafModes = new WeakMap<HTMLElement, string>();

  async onload(): Promise<void> {
    await this.loadSettings();

    ensureHoseFont();
    preloadAllArt();
    this.injectPaperTextureVar();

    this.penOverlay = new PenOverlay(
      () => this.settings,
      () => this.isStandaloneThemeActive()
    );
    this.toasterOverlay = new ToasterNoticeOverlay(() => this.settings);
    this.widgetPopOverlay = new WidgetPopOverlay(
      () => this.settings,
      (rect) => this.toasterOverlay.showNear(rect, 'Copied!', 'Copied!')
    );
    this.readingThermoOverlay = new ReadingThermoOverlay(() => this.settings);
    this.tabCharacterOverlay = new TabCharacterOverlay(() => this.settings);
    this.filmOverlay = new FilmOverlay();

    this.registerEvent(
      this.app.workspace.on('css-change', () => {
        this.applyAppearance();
      })
    );
    this.registerEvent(
      this.app.workspace.on('active-leaf-change', () => {
        this.tabCharacterOverlay.notifyTabChange();
        this.syncActiveLeafMode(false);
      })
    );
    this.registerEvent(
      this.app.workspace.on('layout-change', () => {
        this.tabCharacterOverlay.notifyTabChange();
        this.syncActiveLeafMode(true);
      })
    );
    // Snapshot initial mode once workspace layout is ready
    this.app.workspace.onLayoutReady(() => {
      this.syncActiveLeafMode(false);
    });

    const overlay = this.penOverlay;
    const widgetPopOverlay = this.widgetPopOverlay;
    const getSettings = () => this.settings;
    const cmPenPlugin = ViewPlugin.fromClass(
      class {
        private view: EditorView;
        private boundScroll: () => void;
        private rafSync = 0;

        constructor(view: EditorView) {
          this.view = view;
          this.boundScroll = () => this.scheduleSync(false);
          view.scrollDOM.addEventListener('scroll', this.boundScroll, { passive: true });
          if (view.hasFocus) {
            this.scheduleSync(false);
          }
        }

        update(update: ViewUpdate): void {
          if (update.focusChanged && !update.view.hasFocus) {
            overlay.clearEditorFocus();
            widgetPopOverlay.clearSelectionTrombone('editor');
            return;
          }
          if (!update.view.hasFocus) return;

          if (
            update.docChanged ||
            update.selectionSet ||
            update.geometryChanged ||
            update.focusChanged
          ) {
            const isUserTyping =
              update.docChanged &&
              update.transactions.some(
                (tr) =>
                  tr.isUserEvent('input') ||
                  tr.isUserEvent('delete') ||
                  tr.isUserEvent('undo') ||
                  tr.isUserEvent('redo') ||
                  tr.docChanged
              );
            this.scheduleSync(isUserTyping);
          }
        }

        private scheduleSync(typed: boolean): void {
          if (this.rafSync) {
            if (!typed) return;
            window.cancelAnimationFrame(this.rafSync);
          }
          this.rafSync = window.requestAnimationFrame(() => {
            this.rafSync = 0;
            this.syncCaret(typed);
          });
        }

        private syncCaret(typed: boolean): void {
          if (!this.view.hasFocus) return;
          const sel = this.view.state.selection.main;
          const head = sel.head;
          const coords = this.view.coordsAtPos(head);
          if (!coords) {
            overlay.updateFromEditor(null, false);
            widgetPopOverlay.clearSelectionTrombone('editor');
            return;
          }

          const scrollerRect = this.view.scrollDOM.getBoundingClientRect();
          const inside =
            coords.bottom >= scrollerRect.top - 4 &&
            coords.top <= scrollerRect.bottom + 4 &&
            coords.left >= scrollerRect.left - 8 &&
            coords.left <= scrollerRect.right + 8;

          if (!inside) {
            overlay.updateFromEditor(null, false);
            widgetPopOverlay.clearSelectionTrombone('editor');
            return;
          }

          // Selection Trombone: when highlighting text in Live Preview, let the Trombone
          // take center stage and have the Fountain Pen step aside until selection clears!
          if (!sel.empty && !typed) {
            const selectedText = this.view.state.sliceDoc(sel.from, sel.to);
            const nonSpace = selectedText.replace(/\s+/g, '').length;
            const charCount = nonSpace > 0 ? nonSpace : selectedText.replace(/[\r\n]/g, '').length;
            if (charCount >= 1 && getSettings().enableSelectionTrombone) {
              overlay.updateFromEditor(null, false);

              const fromLine = this.view.state.doc.lineAt(sel.from).number;
              const toLine = this.view.state.doc.lineAt(sel.to).number;
              const lineCount = Math.max(1, toLine - fromLine + 1);

              const fromCoords = this.view.coordsAtPos(sel.from);
              const toCoords = this.view.coordsAtPos(sel.to);
              let anchorX = coords.left;
              let anchorTop = coords.top;
              let anchorBottom = coords.bottom;

              if (fromCoords && toCoords && Math.abs(fromCoords.top - toCoords.top) < 12) {
                // Single-line selection: center neatly over the highlighted span
                anchorX = (fromCoords.left + toCoords.right) / 2;
                anchorTop = Math.min(fromCoords.top, toCoords.top);
                anchorBottom = Math.max(fromCoords.bottom, toCoords.bottom);
              } else if (fromCoords && fromCoords.top >= scrollerRect.top + 8 && fromCoords.top <= scrollerRect.bottom) {
                // Multi-line selection: anchor cleanly near the active cursor end or top start
                anchorX = (fromCoords.left + coords.left) / 2;
                anchorTop = Math.min(fromCoords.top, coords.top);
                anchorBottom = Math.max(fromCoords.bottom, coords.bottom);
              }

              widgetPopOverlay.updateSelectionTrombone(
                anchorX,
                anchorTop,
                anchorBottom,
                charCount,
                lineCount,
                'editor'
              );
              return;
            }
          }

          widgetPopOverlay.clearSelectionTrombone('editor');
          overlay.updateFromEditor(
            {
              x: coords.left,
              y: coords.bottom - Math.min(3, (coords.bottom - coords.top) * 0.1),
            },
            typed
          );
        }

        destroy(): void {
          if (this.rafSync) window.cancelAnimationFrame(this.rafSync);
          this.view.scrollDOM.removeEventListener('scroll', this.boundScroll);
        }
      }
    );

    this.registerEditorExtension(cmPenPlugin);

    this.addRibbonIcon('pen-tool', 'Rubber Hose UI 全员体验台', () => {
      this.openPlayground();
    });

    this.addCommand({
      id: 'open-playground',
      name: 'Open Rubber Hose Cartoon Playground (打开全员卡通体验台)',
      callback: () => this.openPlayground(),
    });

    this.addCommand({
      id: 'toggle-pen-effect',
      name: 'Toggle fountain-pen caret effect (开关钢笔光标特效)',
      callback: async () => {
        this.settings.enablePen = !this.settings.enablePen;
        await this.saveSettings();
        new Notice(this.settings.enablePen ? '钢笔光标特效：已开启' : '钢笔光标特效：已关闭');
      },
    });

    this.addCommand({
      id: 'toggle-film-overlay',
      name: 'Toggle 1930s film grain & dust overlay (开关老电影胶片覆层)',
      callback: async () => {
        this.settings.enableFilmOverlay = !this.settings.enableFilmOverlay;
        await this.saveSettings();
        new Notice(
          this.settings.enableFilmOverlay ? '老电影胶片覆层：已开启' : '老电影胶片覆层：已关闭'
        );
      },
    });

    this.addCommand({
      id: 'test-toaster-notice',
      name: 'Pop a Rubber Hose Toaster Notice (烤一片测试吐司通知)',
      callback: () => this.triggerSampleToast(),
    });

    this.addSettingTab(new RubberHoseSettingTab(this.app, this));
    this.applyAppearance();
  }

  onunload(): void {
    this.penOverlay?.destroy();
    this.toasterOverlay?.destroy();
    this.widgetPopOverlay?.destroy();
    this.readingThermoOverlay?.destroy();
    this.tabCharacterOverlay?.destroy();
    this.filmOverlay?.destroy();
    document.body.setCssProps({ '--rh-plugin-paper-img': '' });
    document.body.classList.remove(
      'rubber-hose-theme',
      'rubber-hose-paper',
      'rubber-hose-hand-body',
      'rh-tab-classic'
    );
  }

  public isStandaloneThemeActive(): boolean {
    const customCss = (this.app as unknown as { customCss?: ObsidianCustomCss }).customCss;
    return customCss?.theme === 'Rubber Hose';
  }

  public openPlayground(): void {
    new RubberHosePlaygroundModal(this.app, this).open();
  }

  public triggerSampleToast(): void {
    new Notice('Saved! 烤面包机向你问好');
  }

  /** Detect Reading <-> Editing view switches from ANY trigger (Ctrl+E hotkey, command palette, or click) */
  private syncActiveLeafMode(triggerPop: boolean): void {
    const view = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (!view) return;
    const contentEl = view.containerEl;
    const mode = contentEl.getAttribute('data-mode') || view.getMode();
    if (!mode) return;

    const prevMode = this.leafModes.get(contentEl);
    this.leafModes.set(contentEl, mode);

    if (triggerPop && prevMode && prevMode !== mode && this.settings.enableTogglePops) {
      const actionBtn =
        contentEl.querySelector(
          '.view-header .view-action:has(svg.lucide-book-open, svg.lucide-edit-3, svg.lucide-pencil)'
        ) ??
        contentEl.querySelector('.view-header .view-action') ??
        contentEl.querySelector('.view-header');

      if (actionBtn instanceof Element) {
        const rect = actionBtn.getBoundingClientRect();
        if (rect.width > 0) {
          this.widgetPopOverlay.spawnTogglePop(rect, mode === 'source');
        }
      }
    }
  }

  async loadSettings(): Promise<void> {
    const raw: unknown = await this.loadData();
    const loaded: Partial<RubberHoseSettings> & { enableVintageSkin?: boolean } =
      raw && typeof raw === 'object' ? (raw as Partial<RubberHoseSettings> & { enableVintageSkin?: boolean }) : {};
    if (typeof loaded.enableVintageSkin === 'boolean' && loaded.enableFallbackSkin === undefined) {
      loaded.enableFallbackSkin = loaded.enableVintageSkin;
    }
    this.settings = Object.assign({}, DEFAULT_SETTINGS, loaded);
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
    this.applyAppearance();
    this.penOverlay?.onSettingsChanged();
    this.readingThermoOverlay?.onSettingsChanged();
    this.tabCharacterOverlay?.onSettingsChanged();
  }

  private injectPaperTextureVar(): void {
    document.body.setCssProps({
      '--rh-plugin-paper-img': `url("${PAPER_DATA_URI}")`,
    });
  }

  private applyAppearance(): void {
    const useFallback = !this.isStandaloneThemeActive() && this.settings.enableFallbackSkin;
    document.body.classList.toggle('rubber-hose-theme', useFallback);
    document.body.classList.toggle(
      'rubber-hose-paper',
      useFallback && this.settings.enablePaperTexture
    );
    document.body.classList.toggle(
      'rubber-hose-hand-body',
      useFallback && this.settings.useHandFontInBody
    );
    document.body.classList.toggle(
      'rh-tab-classic',
      this.settings.tabCharacterStyle === 'classic'
    );
    this.filmOverlay?.setEnabled(this.settings.enableFilmOverlay);
  }
}
