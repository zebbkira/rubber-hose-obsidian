import { App, PluginSettingTab, Setting } from 'obsidian';
import type RubberHosePlugin from './main';

export interface RubberHoseSettings {
  enablePen: boolean;
  enableInEditor: boolean;
  enableInInputs: boolean;
  enableInkSplash: boolean;
  enableIdleBounce: boolean;
  penScale: number;
  enableToasterNotices: boolean;
  enableCheckboxPops: boolean;
  enableTogglePops: boolean;
  enableBopPops: boolean;
  enableStarPops: boolean;
  enableReadingThermo: boolean;
  readingThermoAlwaysShow: boolean;
  enableLivingTabs: boolean;
  livingTabsAlwaysKick: boolean;
  tabCharacterStyle: 'tv' | 'classic';
  enableSliderPops: boolean;
  enableSelectionTrombone: boolean;
  enableFallbackSkin: boolean;
  enablePaperTexture: boolean;
  enableFilmOverlay: boolean;
  useHandFontInBody: boolean;
}

export const DEFAULT_SETTINGS: RubberHoseSettings = {
  enablePen: true,
  enableInEditor: true,
  enableInInputs: true,
  enableInkSplash: true,
  enableIdleBounce: true,
  penScale: 0.78,
  enableToasterNotices: true,
  enableCheckboxPops: true,
  enableTogglePops: true,
  enableBopPops: true,
  enableStarPops: true,
  enableReadingThermo: true,
  readingThermoAlwaysShow: false,
  enableLivingTabs: true,
  livingTabsAlwaysKick: true,
  tabCharacterStyle: 'tv',
  enableSliderPops: true,
  enableSelectionTrombone: true,
  enableFallbackSkin: true,
  enablePaperTexture: true,
  enableFilmOverlay: false,
  useHandFontInBody: false,
};

export class RubberHoseSettingTab extends PluginSettingTab {
  plugin: RubberHosePlugin;

  constructor(app: App, plugin: RubberHosePlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    const isRubberHoseTheme = this.plugin.isStandaloneThemeActive();
    new Setting(containerEl)
      .setName('打开全员卡通体验台 (Playground)')
      .setDesc(
        isRubberHoseTheme
          ? '✅ 已检测到正在使用独立主题「Rubber Hose」！所有动效已直接绑定到你的日常 Markdown 笔记操作。'
          : '💡 推荐在「设置 → 外观 → 主题」中切换为独立的「Rubber Hose」主题（支持 Style Settings 精调）。'
      )
      .addButton((btn) =>
        btn
          .setButtonText('打开全员体验台')
          .setCta()
          .onClick(() => this.plugin.openPlayground())
      );

    new Setting(containerEl).setName('1. 钢笔光标特效 (Fountain Pen)').setHeading();

    new Setting(containerEl)
      .setName('启用钢笔光标特效')
      .setDesc('在光标上站立一只 1930s 复古卡通钢笔，随打字跳跃并甩出墨水。')
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.enablePen).onChange(async (value) => {
          this.plugin.settings.enablePen = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName('在 Markdown 正文编辑器中显示')
      .setDesc('通过 CodeMirror 6 实时追踪正文光标。')
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.enableInEditor).onChange(async (value) => {
          this.plugin.settings.enableInEditor = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName('在各类输入框与笔记标题中显示')
      .setDesc('覆盖搜索栏、命令面板、快速切换、设置输入框与右侧 Claudian/Copilot 聊天框。')
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.enableInInputs).onChange(async (value) => {
          this.plugin.settings.enableInInputs = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName('打字飞溅墨水粒子')
      .setDesc('每敲一个字符从笔尖甩出墨水滴。')
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.enableInkSplash).onChange(async (value) => {
          this.plugin.settings.enableInkSplash = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName('待机卡通节拍律动')
      .setDesc('不打字时按 2.1 BPS 复古节拍轻微呼吸晃动与挥手。')
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.enableIdleBounce).onChange(async (value) => {
          this.plugin.settings.enableIdleBounce = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName('钢笔大小缩放')
      .setDesc('拖动此滑块可同步看到长号滑块特效！推荐 0.70–0.90。')
      .addSlider((slider) =>
        slider
          .setLimits(0.45, 1.3, 0.05)
          .setValue(this.plugin.settings.penScale)
          .onChange(async (value) => {
            this.plugin.settings.penScale = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl).setName('2. 真实 Markdown 日常互动特效').setHeading();

    new Setting(containerEl)
      .setName('任务列表复选框 · 自己打勾 (SPLAT!)')
      .setDesc('勾选笔记中任意 - [ ] 任务（实时预览 & 阅读视图均生效），弹出方块小人甩墨打勾。')
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.enableCheckboxPops).onChange(async (value) => {
          this.plugin.settings.enableCheckboxPops = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName('切换阅读/编辑视图 & 开关 · 发光灯泡 (CLICK!)')
      .setDesc('点击笔记右上角「切换阅读/编辑视图」按钮、布尔属性或设置开关时，弹出拉伸发光小灯泡（编辑模式点亮，阅读模式休眠）。')
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.enableTogglePops).onChange(async (value) => {
          this.plugin.settings.enableTogglePops = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName('折叠标题 / 列表 / 属性 / Callout & 主按钮 · 红圆顶砸扁 (BOP!)')
      .setDesc('折叠或展开多级标题、嵌套列表、笔记属性、可折叠 Callout 或点击确认主按钮时，弹出红圆顶被一拳砸扁爆星星！')
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.enableBopPops).onChange(async (value) => {
          this.plugin.settings.enableBopPops = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName('长文阅读进度 · 流汗温度计 (PHEW!)')
      .setDesc('滚动长篇笔记时在左下角浮现复古温度计，随阅读进度涨红流汗，读到底部 100% 欢呼 PHEW!（点击温度计可回到顶部）。')
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.enableReadingThermo).onChange(async (value) => {
          this.plugin.settings.enableReadingThermo = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName('阅读温度计常驻显示')
      .setDesc('默认仅在滚动长文时自动浮现、停滚 2 秒后轻巧隐去；开启后会一直显示在左下角。')
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.readingThermoAlwaysShow).onChange(async (value) => {
          this.plugin.settings.readingThermoAlwaysShow = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName('活体文件夹标签页 (Living Tabs · POP!)')
      .setDesc('让顶部当前激活的标签页长出挥拳白手套小手和在蓝灰轨道下踢腿的小皮鞋，切换标签页时冒烟弹出 POP!。')
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.enableLivingTabs).onChange(async (value) => {
          this.plugin.settings.enableLivingTabs = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName('标签页卡通造型')
      .setDesc('「复古电视机」会把当前标签变成带兔耳朵天线、旋钮与 CRT 屏幕的播映小电视；也可随时切回「经典笑脸头」。')
      .addDropdown((dd) =>
        dd
          .addOption('tv', '📺 复古电视机 (Retro TV)')
          .addOption('classic', '🙂 经典笑脸头 (Classic)')
          .setValue(this.plugin.settings.tabCharacterStyle)
          .onChange(async (value) => {
            this.plugin.settings.tabCharacterStyle = value === 'classic' ? 'classic' : 'tv';
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName('标签页小皮鞋持续踢腿')
      .setDesc('默认持续跟着 1930s 节拍轻快踢腿；关闭后仅在切换标签页时欢呼 2.6 秒后收起手脚。')
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.livingTabsAlwaysKick).onChange(async (value) => {
          this.plugin.settings.livingTabsAlwaysKick = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName('标签 / 目录跳转链接 · 踢腿小黄星 (POP!)')
      .setDesc('点击笔记里的标签或内部目录锚点链接时，跳出一颗欢呼小黄星。')
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.enableStarPops).onChange(async (value) => {
          this.plugin.settings.enableStarPops = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName('系统提示 · 烤面包机通知 (DING!)')
      .setDesc('每当 Obsidian 弹出 Notice 通知（如复制成功、保存完成）时，右下角烤面包机弹出吐司片。')
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.enableToasterNotices).onChange(async (value) => {
          this.plugin.settings.enableToasterNotices = value;
          await this.plugin.saveSettings();
        })
      )
      .addButton((btn) =>
        btn.setButtonText('试烤一片').onClick(() => {
          this.plugin.triggerSampleToast();
        })
      );

    new Setting(containerEl)
      .setName('划词选字 · 吹音符长号 (TOOT!)')
      .setDesc(
        '在笔记中拖选或框选文字时，选区上方浮现复古长号小人，随选取字数伸缩滑管、飘出音符并显示实时字数，松手约 1.8 秒后自动淡出。'
      )
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.enableSelectionTrombone).onChange(async (value) => {
          this.plugin.settings.enableSelectionTrombone = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName('设置滑块 · 吹音符长号 (TOOT!)')
      .setDesc('拖动任意范围滑块时，上方浮现吹音符的长号，快速拖动触发 TOOT!。')
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.enableSliderPops).onChange(async (value) => {
          this.plugin.settings.enableSliderPops = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl).setName('3. 电影覆层与备用皮肤').setHeading();

    new Setting(containerEl)
      .setName('老电影动态胶片颗粒与划痕 (12fps)')
      .setDesc('还原原项目展示页的老电影灰尘、细划痕与微弱闪烁覆层。')
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.enableFilmOverlay).onChange(async (value) => {
          this.plugin.settings.enableFilmOverlay = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName('备用内置羊皮纸皮肤（仅在使用其他主题时生效）')
      .setDesc('若你已启用独立的「Rubber Hose」主题，本选项自动让位给独立主题。')
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.enableFallbackSkin).onChange(async (value) => {
          this.plugin.settings.enableFallbackSkin = value;
          await this.plugin.saveSettings();
        })
      );
  }
}
