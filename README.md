# Ludo Royal · Tactical Tabletop Edition

A modern, responsive **Ludo** strategy web game engineered with vanilla HTML5, layered CSS, and modular ES6 JavaScript—featuring step-by-step pawn hop physics, heuristic AI opponents, and a zero-asset procedural Web Audio synthesizer.

**Live Demo:** [https://ludo-royal-game.netlify.app](https://ludo-royal-game.netlify.app)

---

## Highlights & Game Architecture

| Feature | Implementation |
| :--- | :--- |
| **Game Modes** | **2, 3, or 4 Players** with presets (*Solo vs 3 Bots*, *1v1 Duel*, *2P Pass & Play*, *4P Party*) and custom names. |
| **Tactical AI** | Heuristic evaluator (`chooseAIMove`) scoring finishes, captures, safe-star landings, yard exits, and threat evasion. |
| **Authentic Ruleset** | 52-cell main loop, 8 safe spots (launch pads + stars), bonus rolls on `6` / capture / goal, exact-roll finish, and toggleable **3-Sixes Forfeit**. |
| **Visuals & Physics** | 15×15 grid with true 4-triangle SVG center crown, sculpted 3D pawns, step-by-step hop animation, hover/focus ghost landing previews, and canvas confetti. |
| **Procedural Audio** | Custom `SoundEngine` built on the Web Audio API (dice rattle, hop ticks, capture impact, safe chime, victory chord) with persistent mute toggle. |
| **Themes & Accessibility** | **Dark Arena** & **Classic Board** themes, `1× / 2×` game speed, native `<dialog>` modals, `aria-live` turn announcer, and full keyboard play (`Space`, `1–4`, `M`). |

---

## Controls & Shortcuts

- **Roll Die:** Click the 3D die or press <kbd>Space</kbd>
- **Select Pawn:** Click any glowing pawn directly on the board, use the action tray buttons, or press <kbd>1</kbd>–<kbd>4</kbd>
- **Audio Mute:** Press <kbd>M</kbd> or click **Sound**

---

## Tech Stack

- **Frontend:** Semantic HTML5 (`<dialog>`, landmarks), Layered Modern CSS (`@layer`, CSS Grid, CSS custom properties), ES6 Modules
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
    ├── engine.js     # Pure Ludo state machine, path math & AI scorer
    ├── renderer.js   # 15x15 board builder, hop animator & confetti VFX
    ├── audio.js      # Procedural Web Audio synthesizer
    └── main.js       # Match controller, keyboard shortcuts & dialogs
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
