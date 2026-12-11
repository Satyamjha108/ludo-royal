# Ludo Royal · Liquid Glass Edition (v2.0)

A modern, Liquid Glass–inspired **Ludo** strategy web game engineered with vanilla HTML5, layered CSS, and modular ES6 JavaScript—featuring a true 3D tumbling cube die, step-by-step pawn hop physics, Quick / Classic / Rapid Start modes, 3-tier heuristic AI opponents, automatic match save & resume, and a zero-asset procedural Web Audio synthesizer with toggleable lounge music.

**Live Website:** [https://satyamjha108.github.io/ludo-royal/](https://satyamjha108.github.io/ludo-royal/)
**Android App (.apk):** [Download Ludo Royal APK (v2.0.0)](https://github.com/Satyamjha108/ludo-royal/releases/download/v2.0.0/ludo-royal-v2.0.apk) — *Lightweight offline Android build, zero permissions required.*

---

## Screenshots & Gameplay

![Gameplay Demo](assets/demo.gif)

---

## Highlights & Game Architecture

| Feature | Implementation |
| :--- | :--- |
| **Liquid Glass UI (3 Themes)** | Layered frosted-glass surfaces (`backdrop-filter: blur(28px) saturate(190%)`), specular rim bevels, drifting ambient mesh orbs, `linear()` spring physics, and **Dark Glass / Light Glass / Royal Gold** themes. |
| **True 3D Cube Die** | 6-sided CSS 3D perspective die (`preserve-3d`) that physically tumbles across X/Y/Z axes onto the rolled face. |
| **Quick, Classic & Rapid Start** | Play **Quick Match** (first to 2 pawns home) or **Classic** (all 4 pawns home), optionally toggle **Rapid Start** (1 pawn pre-deployed per seat), and toggle **Auto-Move** for single-choice turns. |
| **3-Tier Tactical AI** | Heuristic evaluator (`chooseAIMove`) with **Chill**, **Tactical**, and **Ruthless** difficulty modes scoring finishes, captures, safe-star landings, yard exits, and threat evasion. |
| **KO Streaks & Match Save** | 15×15 board with 4-triangle SVG center crown, numbered glowing pawns, ghost landing previews, capture streak callouts (`DOUBLE KO!`, `STREAK!`), haptics, reaction emotes, Career Stats, and auto-saved mid-match resume (`localStorage`). |
| **Procedural SFX & Lounge Loop** | Custom `SoundEngine` built on the Web Audio API (dice ticks, hop pops, capture impact, safe chime, victory chord, plus toggleable `🎵` ambient background loop). |

---

## Controls & Shortcuts

- **Roll 3D Die:** Click the die or press <kbd>Space</kbd>
- **Select Pawn:** Click any glowing pawn on the board, use the action tray, or press <kbd>1</kbd>–<kbd>4</kbd>
- **Audio Mute:** Press <kbd>M</kbd> or click the speaker button

---

## Tech Stack

- **Frontend:** Semantic HTML5 (`<dialog>`, landmarks), Layered Modern CSS (`@layer`, `@starting-style`, `linear()` springs, 3D transforms), ES6 Modules
- **Audio & VFX:** Web Audio API procedural synthesis + HTML5 `<canvas>` confetti
- **Hosting:** GitHub Pages (Primary) & Netlify (`netlify.toml` config included)

---

## Project Structure

```text
├── android/          # Android APK wrapper / WebView build
├── index.html
├── styles.css
├── favicon.svg
├── netlify.toml
├── LICENSE
└── src/
    ├── engine.js     # Pure Ludo state machine, Quick/Classic rules & AI scorer
    ├── renderer.js   # 15x15 board, 3D cube die, hop animator, emotes & confetti
    ├── audio.js      # Procedural Web Audio synthesizer
    └── main.js       # Match controller, career stats, shortcuts & dialogs
```

---

## Local Development

No build step or external dependencies required—serve with any static server:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

---

Crafted by **Satyam Jha** ([@Satyamjha108](https://github.com/Satyamjha108)) · Released under the MIT License.
