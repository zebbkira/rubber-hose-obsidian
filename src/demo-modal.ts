import { App, Modal, Notice } from 'obsidian';
import type RubberHosePlugin from './main';

export class RubberHosePlaygroundModal extends Modal {
  private plugin: RubberHosePlugin;
  private typeTimer = 0;

  constructor(app: App, plugin: RubberHosePlugin) {
    super(app);
    this.plugin = plugin;
  }

  onOpen(): void {
    const { contentEl, modalEl } = this;
    modalEl.addClass('rh-playground-modal');
    contentEl.empty();

    const header = contentEl.createEl('h2', { cls: 'rh-pg-title' });
    header.createEl('span', { text: 'Rubber Hose Cartoon Troupe' });

    contentEl.createEl('p', {
      cls: 'rh-pg-sub',
      text: '全员卡通角色体验台——这些特效也都已经直接绑定到你真实 Markdown 笔记的打字、任务框、折叠标题/属性、代码块复制、长文滚动和标签点击上！',
    });

    // 1. Fountain Pen Input
    const stage = contentEl.createDiv({ cls: 'rh-pg-stage' });
    const input = stage.createEl('input', {
      type: 'text',
      cls: 'rh-pg-input',
      attr: {
        placeholder: 'Type something… 或输入中文试试！',
        maxlength: '48',
        autocomplete: 'off',
        spellcheck: 'false',
      },
    });

    const saidEl = contentEl.createEl('p', { cls: 'rh-pg-said' });

    const say = (text: string) => {
      window.clearInterval(this.typeTimer);
      saidEl.textContent = '';
      let i = 0;
      this.typeTimer = window.setInterval(() => {
        saidEl.textContent = text.slice(0, ++i);
        if (i >= text.length) window.clearInterval(this.typeTimer);
      }, 18);
    };

    const updateLine = () => {
      const n = input.value.length;
      if (n === 0) say('Type something. The pen is standing by.');
      else if (n === 1) say('One letter. He is pacing himself.');
      else if (n >= 48) say(`${n} letters. That is all the ink he has.`);
      else say(`${n} letters. The pen is thrilled.`);
    };

    input.addEventListener('input', updateLine);
    updateLine();

    // 2. Interactive Controls Grid
    const controlsGrid = contentEl.createDiv({ cls: 'rh-pg-controls' });

    // Checkbox demo
    const cbRow = controlsGrid.createDiv({ cls: 'rh-pg-ctrl-card' });
    const cbLabel = cbRow.createEl('label', { cls: 'rh-pg-cb-label' });
    cbLabel.createEl('input', {
      type: 'checkbox',
      cls: 'task-list-item-checkbox rh-demo-checkbox',
    });
    cbLabel.createSpan({ text: ' 任务框 (SPLAT!)' });

    // Lightbulb Toggle demo
    const tgRow = controlsGrid.createDiv({ cls: 'rh-pg-ctrl-card' });
    tgRow.createSpan({ text: '视图/开关灯泡 (CLICK!)' });
    const fakeToggle = tgRow.createDiv({ cls: 'checkbox-container' });
    fakeToggle.addEventListener('click', () => {
      fakeToggle.classList.toggle('is-enabled');
    });

    // Bop Button demo
    const bopRow = controlsGrid.createDiv({ cls: 'rh-pg-ctrl-card' });
    bopRow.createSpan({ text: '折叠标题/主按钮 (BOP!)' });
    bopRow.createEl('button', { cls: 'rh-pill rh-demo-bop', text: '砸一下' });

    // Star Tag demo
    const starRow = controlsGrid.createDiv({ cls: 'rh-pg-ctrl-card' });
    starRow.createSpan({ text: '标签/链接 (POP!)' });
    starRow.createEl('span', { cls: 'rh-pill rh-demo-star', text: '#AI ⭐⭐⭐' });

    // Trombone Slider demo
    const slRow = controlsGrid.createDiv({ cls: 'rh-pg-ctrl-card rh-pg-ctrl-wide' });
    slRow.createSpan({ text: '快速拖动长号滑块 (TOOT!)' });
    slRow.createEl('input', {
      type: 'range',
      attr: { min: '0', max: '100', value: '35', step: '1' },
    });

    // 3. Action pills
    const acts = contentEl.createDiv({ cls: 'rh-pg-acts' });

    const toastBtn = acts.createEl('button', {
      cls: 'rh-pill mod-cta',
      text: '弹出烤面包机通知 (DING!)',
    });
    toastBtn.addEventListener('click', () => {
      new Notice('Saved! 新鲜出炉的复古吐司通知');
    });

    const filmBtn = acts.createEl('button', {
      cls: 'rh-pill',
      text: this.plugin.settings.enableFilmOverlay ? '关闭老电影胶片' : '开启老电影胶片 (12fps)',
    });
    filmBtn.addEventListener('click', () => {
      void (async () => {
        this.plugin.settings.enableFilmOverlay = !this.plugin.settings.enableFilmOverlay;
        await this.plugin.saveSettings();
        filmBtn.textContent = this.plugin.settings.enableFilmOverlay
          ? '关闭老电影胶片'
          : '开启老电影胶片 (12fps)';
      })();
    });

    window.setTimeout(() => input.focus(), 80);
  }

  onClose(): void {
    window.clearInterval(this.typeTimer);
    this.contentEl.empty();
  }
}
