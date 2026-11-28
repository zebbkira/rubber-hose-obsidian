<div align="center">

# 🖋️ Rubber Hose UI — 1930s Living Cartoon Companion for Obsidian

**English** | [简体中文](./README.zh-CN.md)

[![Obsidian Plugin](https://img.shields.io/badge/Obsidian-Plugin-7c3aed?style=for-the-badge&logo=obsidian&logoColor=white)](https://obsidian.md)
[![Version](https://img.shields.io/badge/Version-1.0.0-e4472c?style=for-the-badge)](https://github.com/zebbkira/rubber-hose-obsidian/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-5a8396?style=for-the-badge)](./LICENSE)

*Bring your everyday Markdown workflow to life with 1930s rubber-hose cartoon animations — hopping fountain-pen caret, text-selection trombone word counter, mini-toaster code copy, sweating reading thermometer, living folder tabs, and tactile pops!*

![Rubber Hose UI Full Showcase](./assets/hero-showcase.gif)

</div>

> **🎨 Best paired with the standalone [Rubber Hose Theme](https://github.com/zebbkira/rubber-hose-theme)** — yet works seamlessly with **any Obsidian theme** too! Every animation has an individual on/off switch in Settings.

---

## 🎯 Every Cartoon Animation & Exactly How to Trigger It

No custom Markdown syntax required — every character reacts naturally to things you already do every minute in Obsidian:

### 1. 🖋️ Fountain Pen Caret (Typing & Ink Splashes)
![Fountain Pen Caret Demo](./assets/pen-caret.gif)
- **How to trigger**: Click and type anywhere in a Markdown note (Live Preview) **or** any text input (Search bar, Command Palette, Quick Switcher, Note Title, Settings inputs, or sidebar chat boxes).
- **What happens**: A 1930s cartoon fountain pen perches right on your caret, hops with every keystroke, flings ink droplets off its nib, and gently bounces to a 2.1 BPS jazz beat while idling.

---

### 2. 🎺 Selection Trombone & Live Word Counter (`TOOT!`)
![Selection Trombone Demo](./assets/selection-trombone.gif)
- **How to trigger**: Drag-select, double-click a word, or `Shift + Arrow` highlight text in **Live Preview** or **Reading View** (also activates on any range slider in Settings!).
- **What happens**: A brass trombone slides in above your selection. Its slide smoothly extends as your selection grows (and retracts as you shrink it), puffing musical notes `♪`, blasting **`TOOT!`** on brisk sweeps, and showing a live hand-lettered count (**`18 字`** / **`128字·4行`**). Fades out gently ~1.8s after you release the mouse so it never blocks reading.

---

### 3. 💥 Tactile Markdown Pops (`SPLAT!` / `CLICK!` / `BOP!` / `POP!`)
![Markdown Interactive Pops Demo](./assets/markdown-pops.gif)

| Character | Sound FX | Exact Trigger in Obsidian |
| --- | :---: | --- |
| **☑️ Self-Checking Square** | `SPLAT!` | Click any Markdown task checkbox (`- [ ]` / `- [x]`) in Live Preview or Reading View |
| **💡 Glowing Lightbulb** | `CLICK!` | Click the top-right **Reading / Editing view toggle**, press **`Ctrl + E`**, toggle a Frontmatter boolean checkbox, or flip any Settings switch (lights up in Editing mode, dozes off in Reading mode!) |
| **🔴 Smashed Red Dome** | `BOP!` | Collapse/expand Headings, Lists, Properties, or Collapsible Callouts, or click primary CTA buttons (a giant gloved fist bops it flat with circling dizzy birds!) |
| **⭐ Kicking Yellow Star** | `POP!` | Click any `#tag`, Properties tag pill, or internal `[[wiki-link]]` / TOC anchor link |

---

### 4. 🍞 Mini-Toaster, 🌡️ Sweating Thermometer & 📁 Living Tabs
All three are live in the hero showcase above:

| Feature | Sound FX | Exact Trigger in Obsidian |
| --- | :---: | --- |
| **🍞 Code Copy Mini-Toaster** | `DING!` | Click the **Copy** button on any code block → a compact toaster pops up **right beside the button** and launches toast! Global Obsidian `Notice` popups also pop a corner toaster. |
| **🌡️ Reading Progress Thermometer** | `PHEW!` | Scroll down any long Markdown note → docks cleanly inside the bottom-right corner of the active note pane, turns redder and sweats as you progress, cheers **`PHEW!`** at 100%, and **click it to scroll back to top**! Auto-hides when idle. |
| **📁 Living Folder Tabs** | `POP!` | Keep any note tab active or click to switch tabs → the active tab grows a smiling cartoon head dome, pumps white-gloved fists from its shoulders, kicks cream shoes underneath the blue-grey rail, and puffs cartoon clouds on tab switch! |
| **🎞️ 1930s Film Grain Overlay** | — | Optional subtle 12fps vintage film dust & scratches (`Ctrl + P` → `Toggle 1930s film grain`). |
| **🎪 Interactive Playground** | — | Click the left ribbon pen icon (or `Ctrl + P` → `Open Rubber Hose Cartoon Playground`) to test every character in one sandbox modal. |

---

## 📦 Installation

### Method 1: Install via BRAT (Recommended)
1. Install and enable the **BRAT** plugin from Obsidian Community Plugins.
2. Open **Settings → BRAT → Add Beta Plugin**.
3. Paste this repository URL:
   ```text
   https://github.com/zebbkira/rubber-hose-obsidian
   ```
4. Click **Add Plugin**, then enable **Rubber Hose UI** in **Settings → Community Plugins**.

### Method 2: Manual Installation
1. Download `main.js`, `manifest.json`, and `styles.css` from the latest [GitHub Release](https://github.com/zebbkira/rubber-hose-obsidian/releases).
2. Place them in `<YourVault>/.obsidian/plugins/rubber-hose-obsidian/`.
3. Reload Obsidian and enable **Rubber Hose UI** in **Settings → Community Plugins**.

---

## ⚙️ Settings & Performance
- Every single effect can be toggled independently in **Settings → Rubber Hose UI** (pen scale, ink splash, idle bounce, selection trombone, reading thermometer always-show, living tabs always-kick, film overlay, etc.).
- **Smart idle sleep**: Every Canvas overlay automatically stops its `requestAnimationFrame` loop when idle (0% background CPU usage).
- **100% offline**: All 38 hand-drawn WebP layers and Patrick Hand font are bundled locally — zero network requests.

---

## 🙏 Credits & License
- Artwork layers and cartoon drawing primitives are derived from **[finktheartist/rubber-hose-ui](https://github.com/finktheartist/rubber-hose-ui)** by Justin Finkelman (MIT License).
- Hand-lettering font **Patrick Hand** by Patrick Wagesreiter (SIL Open Font License 1.1).
- Released under the [MIT License](./LICENSE).
