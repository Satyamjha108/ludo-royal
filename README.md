# Ludo Royal · Liquid Glass Edition

A modern, Apple Liquid Glass–inspired **Ludo** strategy web game engineered with vanilla HTML5, layered CSS, and modular ES6 JavaScript—featuring a true 3D tumbling cube die, step-by-step pawn hop physics, Quick & Classic modes, heuristic AI opponents, and a zero-asset procedural Web Audio synthesizer.

**Live Demo:** [https://ludo-royal-game.netlify.app](https://ludo-royal-game.netlify.app)
**Android App (.apk):** [Download Ludo Royal APK (v1.0.0)](https://github.com/Satyamjha108/ludo-royal/releases/download/v1.0.0/ludo-royal.apk) — *Lightweight offline Android build, zero permissions required.*

---

## Highlights & Game Architecture

| Feature | Implementation |
| :--- | :--- |
| **Apple Liquid Glass UI** | Layered frosted-glass surfaces (`backdrop-filter: blur(28px) saturate(190%)`), specular rim bevels, drifting ambient mesh orbs, `linear()` spring physics, and **Dark Glass / Light Glass** themes. |
| **True 3D Cube Die** | 6-sided CSS 3D perspective die (`preserve-3d`) that physically tumbles across X/Y/Z axes onto the rolled face. |
| **Quick & Classic Modes** | Play **Quick Match** (first to 2 pawns home) or **Classic** (all 4 pawns home), with **2, 3, or 4 Players** (*Solo vs 3 Bots*, *1v1 Duel*, *2P Pass & Play*, *4P Party*). |
| **Tactical AI** | Heuristic evaluator (`chooseAIMove`) scoring finishes, captures, safe-star landings, yard exits, and threat evasion. |
| **Visuals, Emotes & Stats** | 15×15 board with 4-triangle SVG center crown, numbered glowing pawns, ghost landing previews, capture micro-shake, quick reaction emotes, and persistent Career Stats (`localStorage`). |
| **Procedural Audio** | Custom `SoundEngine` built on the Web Audio API (dice ticks, hop pops, capture impact, safe chime, victory chord). |

---

## Controls & Shortcuts

- **Roll 3D Die:** Click the die or press <kbd>Space</kbd>
- **Select Pawn:** Click any glowing pawn on the board, use the action tray, or press <kbd>1</kbd>–<kbd>4</kbd>
- **Audio Mute:** Press <kbd>M</kbd> or click the speaker button

---

## Tech Stack

- **Frontend:** Semantic HTML5 (`<dialog>`, landmarks), Layered Modern CSS (`@layer`, `@starting-style`, `linear()` springs, 3D transforms), ES6 Modules
- **Audio & VFX:** Web Audio API procedural synthesis + HTML5 `<canvas>` confetti
- **Hosting:** Netlify (`netlify.toml` security headers + atomic deploy)

---

## Project Structure

```text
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
