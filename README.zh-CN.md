<div align="center">

# 🖋️ Rubber Hose UI · 1930s 复古卡通动效 Obsidian 插件

[English](./README.md) | **简体中文**

[![Obsidian Plugin](https://img.shields.io/badge/Obsidian-动效插件-7c3aed?style=for-the-badge&logo=obsidian&logoColor=white)](https://obsidian.md)
[![Version](https://img.shields.io/badge/Version-1.0.0-e4472c?style=for-the-badge)](https://github.com/zebbkira/rubber-hose-obsidian/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-5a8396?style=for-the-badge)](./LICENSE)

*把 1930 年代橡皮管卡通的生命力直接绑进你每天都在用的 Markdown 操作：打字蹦跳甩墨的钢笔、划词吹音符计字数的长号、复制代码弹吐司的烤面包机、陪读长文的流汗温度计、会举手踢腿的活体标签页，全员到位！*

![Rubber Hose UI 全景动效演示](./assets/hero-showcase.gif)

</div>

> **🎨 推荐搭配独立主题 [Rubber Hose Theme](https://github.com/zebbkira/rubber-hose-theme) 使用**，视觉与动效天衣无缝；本插件同样支持在其他任意 Obsidian 主题下独立开启，且每一项动效都可以在设置里单独开关。

---

## 🎯 全员动效清单 & 触发方式一览

**无需学习任何自定义语法**——每一个卡通角色都直接绑定在你日常写笔记、看文档的自然交互上：

### 1. 🖋️ 钢笔光标小人（打字蹦跳 + 甩墨水）
![钢笔光标打字动效演示](./assets/pen-caret.gif)
- **怎么触发**：在 Markdown 正文（实时预览）或任意输入框（搜索框、命令面板、快速切换、笔记标题、设置输入框、侧边栏聊天框）中点击并敲字。
- **动效亮点**：复古钢笔稳稳站在你的输入光标上，每敲一个字就弹性起跳并从笔尖甩出墨水滴；停笔发呆时，还会跟着 1930s 复古 2.1 BPS 节拍轻轻晃动挥手。

---

### 2. 🎺 划词选字 · 吹音符长号（实时字数 + `TOOT!`）
![划词选字吹音符长号演示](./assets/selection-trombone.gif)
- **怎么触发**：在 **实时预览** 或 **阅读视图** 中，用鼠标拖选、双击选词或按 `Shift + 方向键` 框选任意文字（拖动设置页中的任意滑块也会触发）。
- **动效亮点**：
  - 选区上方平顺滑出吹长号小人，滑管按选中字数自然伸缩（往回缩选区也会跟着收回）；
  - 拖动时不断飘出复古音符 `♪`，快速拉选触发 **`TOOT!`**；
  - 滑管下方实时手绘显示字数统计（单行显示 **`18 字`**，跨多行显示 **`128字·4行`**）；
  - 松开鼠标后停留约 **1.8 秒**自动轻巧淡出，不挡正文阅读，取消选中或继续打字立刻收起。

---

### 3. 💥 Markdown 高频交互四连弹（`SPLAT!` / `CLICK!` / `BOP!` / `POP!`）
![Markdown 交互弹出四角色演示](./assets/markdown-pops.gif)

| 卡通角色 | 招牌音效 | 在 Obsidian 里怎么触发？ | 动效细节 |
| --- | :---: | --- | --- |
| **☑️ 自打勾小方块** | `SPLAT!` | 点击笔记里任意任务复选框 `- [ ]` / `- [x]`（实时预览 & 阅读视图均生效） | 勾选时小人挥手甩墨打勾爆出 `SPLAT!`，取消勾选时冒一团小烟把勾擦掉 |
| **💡 拉伸发光小灯泡** | `CLICK!` | 点击右上角 **「切换阅读 / 编辑视图」** 按钮、按快捷键 **`Ctrl + E`**、勾选属性布尔框，或拨动设置开关 | 进入编辑/开启状态灯丝点亮吐舌欢呼 `CLICK!`，切到阅读/关闭状态熄灯闭眼打盹 |
| **🔴 被砸扁红圆顶** | `BOP!` | 折叠或展开 **多级标题、嵌套列表、笔记属性、可折叠 Callout**，或点击主操作按钮 | 巨型白手套从天而降一拳砸扁，火花四溅爆出 `BOP!`，随后冒出绕头转圈的晕眩小鸟 |
| **⭐ 踢腿小黄星** | `POP!` | 点击笔记中的 `#标签`、笔记属性里的标签胶囊、双链 `[[内部链接]]` 或目录锚点 | 跳出一颗手舞足蹈踢腿的合唱团小黄星，弹出欢快的 `POP!` |

---

### 4. 🍞 烤面包机 · 🌡️ 流汗温度计 · 📁 活体标签页
（顶部全景动图中已完整呈现这三项联动效果）

| 卡通角色 | 招牌音效 | 在 Obsidian 里怎么触发？ | 动效细节 |
| --- | :---: | --- | --- |
| **🍞 烤面包机（就近 + 全局）** | `DING!` | 点击任意代码块右上角 **「复制 / Copy」** 按钮；或触发任意 Obsidian 系统 Notice 提示 | 点代码块复制时，**就在按钮旁边**弹出迷你烤面包机“叮”地弹出一片吐司；系统通知则在右下角弹出烤面包机 |
| **🌡️ 长文阅读流汗温度计** | `PHEW!` | 在长篇笔记中向下滚动页面 | 自动停靠在当前笔记区域右下角，随阅读进度水银柱一路涨红、热得直冒汗；读到文章底部 100% 欢呼 **`PHEW!`**，**点击温度计一键回到顶部**，停滚 2 秒自动隐去 |
| **📁 活体文件夹标签页** | `POP!` | 当前激活的笔记标签页，或点击切换不同标签页 | 激活标签页顶部长出原版笑脸脑袋、肩角高举白手套挥拳、蓝灰底轨下方伸出小皮鞋轻快踢腿；切换标签时冒出复古烟雾并弹出 `POP!` |
| **🎞️ 老电影胶片覆层** | — | `Ctrl + P` 执行 `开关老电影胶片覆层`（或在设置页开启） | 叠加轻量 12fps 复古胶片颗粒与细微划痕（默认关闭，随时可开） |
| **🎪 全员卡通体验台** | — | 点击左侧栏钢笔图标，或 `Ctrl + P` 打开 `Rubber Hose Cartoon Playground` | 在一个互动面板里一口气试玩全部卡通角色 |

---

## 📦 安装方式

### 方式一：通过 BRAT 插件一键安装（推荐）
1. 在 Obsidian 社区插件市场安装并启用 **BRAT**。
2. 打开 **设置 → BRAT → Add Beta Plugin（添加测试插件）**。
3. 粘贴本仓库地址：
   ```text
   https://github.com/zebbkira/rubber-hose-obsidian
   ```
4. 点击 **Add Plugin**，随后在 **设置 → 第三方插件** 中开启 **Rubber Hose UI**。

### 方式二：手动安装
1. 前往本仓库 [Releases 页面](https://github.com/zebbkira/rubber-hose-obsidian/releases) 下载最新版本的 `main.js`、`manifest.json`、`styles.css`。
2. 放入你的笔记库目录 `<你的Vault>/.obsidian/plugins/rubber-hose-obsidian/`。
3. 重新加载 Obsidian，在 **设置 → 第三方插件** 中开启 **Rubber Hose UI**。

---

## ⚙️ 性能与细节
- **精细控制**：所有 10 项动效均可在 **设置 → Rubber Hose UI** 中独立开关，还可微调钢笔缩放比例、是否常驻温度计、是否持续踢腿等。
- **零待机功耗**：所有 Canvas 覆层在无动画时自动休眠停止渲染循环，不拖慢笔记编辑与滚动流畅度。
- **100% 离线打包**：38 张复古手绘 WebP 图层与 Patrick Hand 字体全部本地内嵌，无需联网加载任何外部资源。

---

## 🙏 致谢与开源协议
- 美术图层与核心橡皮管绘制公式衍生自 Justin Finkelman 的 **[finktheartist/rubber-hose-ui](https://github.com/finktheartist/rubber-hose-ui)**（MIT License）。
- 内嵌手绘英文字体 **Patrick Hand**（Patrick Wagesreiter，SIL Open Font License 1.1）。
- 本项目基于 [MIT License](./LICENSE) 开源。
