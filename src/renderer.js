import { TRACK, STAR_TRACK_INDICES } from './engine.js';

const CELL_PCT = 100 / 15;

export class LudoRenderer {
  constructor(boardEl, boardFrameEl, confettiCanvas) {
    this.boardEl = boardEl;
    this.boardFrameEl = boardFrameEl;
    this.confettiCanvas = confettiCanvas;
    this.tokenEls = new Map();
    this.yardEls = [];
    this.ghostEl = null;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  buildBoard(seats) {
    this.boardEl.innerHTML = '';
    this.tokenEls.clear();
    this.yardEls = [];

    const gridFrag = document.createDocumentFragment();
    const starCoords = new Set([...STAR_TRACK_INDICES].map((idx) => `${TRACK[idx].r},${TRACK[idx].c}`));

    const launchArrows = {
      '6,1': { color: 'red', rot: 0 },
      '1,8': { color: 'green', rot: 90 },
      '8,13': { color: 'yellow', rot: 180 },
      '13,6': { color: 'blue', rot: 270 }
    };

    const homeEntries = {
      '7,0': { color: 'red', rot: 0 },
      '0,7': { color: 'green', rot: 90 },
      '7,14': { color: 'yellow', rot: 180 },
      '14,7': { color: 'blue', rot: 270 }
    };

    for (let r = 0; r < 15; r++) {
      for (let c = 0; c < 15; c++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.rc = `${r},${c}`;

        if (r < 6 && c < 6) cell.classList.add('yard-cell', 'yard-red');
        else if (r < 6 && c > 8) cell.classList.add('yard-cell', 'yard-green');
        else if (r > 8 && c > 8) cell.classList.add('yard-cell', 'yard-yellow');
        else if (r > 8 && c < 6) cell.classList.add('yard-cell', 'yard-blue');
        else if (r >= 6 && r <= 8 && c >= 6 && c <= 8) cell.classList.add('center-cell');
        else cell.classList.add('track-cell');

        if (r === 7 && c >= 1 && c <= 5) cell.classList.add('path-red');
        if (c === 7 && r >= 1 && r <= 5) cell.classList.add('path-green');
        if (r === 7 && c >= 9 && c <= 13) cell.classList.add('path-yellow');
        if (c === 7 && r >= 9 && r <= 13) cell.classList.add('path-blue');

        const key = `${r},${c}`;
        if (launchArrows[key]) {
          const { color, rot } = launchArrows[key];
          cell.classList.add(`path-${color}`, 'launch-pad');
          cell.innerHTML = `
            <svg class="cell-icon" viewBox="0 0 24 24" aria-hidden="true" style="transform: rotate(${rot}deg)">
              <path d="M5 12h12m0 0-4.5-4.5M17 12l-4.5 4.5" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
            </svg>`;
        } else if (starCoords.has(key)) {
          cell.classList.add('safe-star');
          cell.innerHTML = `
            <svg class="cell-icon star-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2.8l2.75 5.58 6.16.9-4.46 4.35 1.05 6.14L12 16.87l-5.5 2.9 1.05-6.14-4.46-4.35 6.16-.9L12 2.8z" fill="currentColor"/>
            </svg>`;
        } else if (homeEntries[key]) {
          const { color, rot } = homeEntries[key];
          cell.classList.add('home-entry', `entry-${color}`);
          cell.innerHTML = `
            <svg class="cell-icon entry-arrow" viewBox="0 0 24 24" aria-hidden="true" style="transform: rotate(${rot}deg)">
              <path d="M8 6l6 6-6 6" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
            </svg>`;
        }

        gridFrag.appendChild(cell);
      }
    }
    this.boardEl.appendChild(gridFrag);

    const yardConfigs = [
      { id: 0, top: 0, left: 0, color: 'red' },
      { id: 1, top: 0, left: 9, color: 'green' },
      { id: 2, top: 9, left: 9, color: 'yellow' },
      { id: 3, top: 9, left: 0, color: 'blue' }
    ];

    yardConfigs.forEach((cfg) => {
      const seat = seats[cfg.id];
      const yard = document.createElement('div');
      yard.className = `yard-overlay yard-${cfg.color} ${seat.type === 'off' ? 'seat-off' : ''}`;
      yard.style.top = `${cfg.top * CELL_PCT}%`;
      yard.style.left = `${cfg.left * CELL_PCT}%`;
      yard.style.width = `${6 * CELL_PCT}%`;
      yard.style.height = `${6 * CELL_PCT}%`;

      yard.innerHTML = `
        <div class="yard-plate">
          <div class="yard-pedestal"></div>
          <div class="yard-pedestal"></div>
          <div class="yard-pedestal"></div>
          <div class="yard-pedestal"></div>
        </div>
        <span class="yard-tag">${seat.type === 'off' ? 'Empty' : seat.name}</span>
      `;
      this.boardEl.appendChild(yard);
      this.yardEls[cfg.id] = yard;
    });

    const center = document.createElement('div');
    center.className = 'center-home-overlay';
    center.style.top = `${6 * CELL_PCT}%`;
    center.style.left = `${6 * CELL_PCT}%`;
    center.style.width = `${3 * CELL_PCT}%`;
    center.style.height = `${3 * CELL_PCT}%`;
    center.innerHTML = `
      <svg viewBox="0 0 100 100" class="center-svg" aria-hidden="true">
        <polygon points="0,0 50,50 0,100" fill="var(--c-red)" />
        <polygon points="0,0 100,0 50,50" fill="var(--c-green)" />
        <polygon points="100,0 100,100 50,50" fill="var(--c-yellow)" />
        <polygon points="0,100 100,100 50,50" fill="var(--c-blue)" />
        <line x1="0" y1="0" x2="100" y2="100" stroke="rgba(255,255,255,0.85)" stroke-width="2" />
        <line x1="100" y1="0" x2="0" y2="100" stroke="rgba(255,255,255,0.85)" stroke-width="2" />
        <circle cx="50" cy="50" r="16" fill="rgba(15,23,42,0.88)" stroke="rgba(255,255,255,0.9)" stroke-width="2.5" />
        <path d="M43 54l2-7 5 3.5 5-3.5 2 7H43z" fill="#fbbf24" />
      </svg>
    `;
    this.boardEl.appendChild(center);

    this.ghostEl = document.createElement('div');
    this.ghostEl.className = 'ghost-preview';
    this.ghostEl.hidden = true;
    this.boardEl.appendChild(this.ghostEl);
  }

  ensureTokenElement(playerIdx, tokenIdx, color) {
    const key = `${playerIdx}-${tokenIdx}`;
    let el = this.tokenEls.get(key);
    if (!el) {
      el = document.createElement('button');
      el.type = 'button';
      el.className = `pawn pawn-${color}`;
      el.dataset.player = String(playerIdx);
      el.dataset.token = String(tokenIdx);
      el.innerHTML = `<span class="pawn-cap" aria-hidden="true"></span><span class="pawn-num" aria-hidden="true">${tokenIdx + 1}</span>`;
      this.boardEl.appendChild(el);
      this.tokenEls.set(key, el);
    }
    return el;
  }

  syncPositions(engine, validMoves = [], onSelectToken = null, onHoverMove = null) {
    const validMap = new Map(validMoves.map((m) => [m.tokenIdx, m]));
    const occupancy = new Map();

    for (const [key, el] of this.tokenEls.entries()) {
      const p = Number(key.split('-')[0]);
      if (!engine.activeSeatIds.includes(p)) {
        el.remove();
        this.tokenEls.delete(key);
      }
    }

    for (const p of engine.activeSeatIds) {
      const seat = engine.seats[p];
      for (let t = 0; t < 4; t++) {
        const state = engine.tokens[p][t];
        const el = this.ensureTokenElement(p, t, seat.color);
        const coords = engine.getCoords(p, state, t);

        const isCurrentHuman =
          engine.phase === 'WAIT_MOVE' &&
          p === engine.currentPlayer &&
          seat.type === 'human' &&
          validMap.has(t);

        el.classList.toggle('movable', isCurrentHuman);
        el.classList.toggle('finished-pawn', state === 56);
        el.disabled = !isCurrentHuman;
        el.setAttribute(
          'aria-label',
          `${seat.name} pawn ${t + 1}${state === -1 ? ' in yard' : state === 56 ? ' finished' : ` at step ${state}`}${isCurrentHuman ? ', ready to move' : ''}`
        );

        if (isCurrentHuman && onSelectToken) {
          el.onclick = () => onSelectToken(t);
          el.onmouseenter = () => onHoverMove && onHoverMove(validMap.get(t));
          el.onfocus = () => onHoverMove && onHoverMove(validMap.get(t));
          el.onmouseleave = () => this.hideGhost();
          el.onblur = () => this.hideGhost();
        } else {
          el.onclick = null;
          el.onmouseenter = null;
          el.onfocus = null;
          el.onmouseleave = null;
          el.onblur = null;
        }

        el.style.top = `${coords.r * CELL_PCT}%`;
        el.style.left = `${coords.c * CELL_PCT}%`;

        if (state >= 0) {
          const occKey = `${coords.r.toFixed(1)},${coords.c.toFixed(1)}`;
          if (!occupancy.has(occKey)) occupancy.set(occKey, []);
          occupancy.get(occKey).push(el);
        } else {
          el.style.setProperty('--stack-x', '0px');
          el.style.setProperty('--stack-y', '0px');
          el.style.setProperty('--stack-scale', '1');
        }
      }
    }

    for (const group of occupancy.values()) {
      if (group.length === 1) {
        group[0].style.setProperty('--stack-x', '0px');
        group[0].style.setProperty('--stack-y', '0px');
        group[0].style.setProperty('--stack-scale', '1');
      } else {
        const radius = group.length === 2 ? 4.5 : 5.5;
        group.forEach((el, idx) => {
          const angle = (idx / group.length) * Math.PI * 2;
          const dx = Math.cos(angle) * radius;
          const dy = Math.sin(angle) * radius;
          el.style.setProperty('--stack-x', `${dx.toFixed(1)}px`);
          el.style.setProperty('--stack-y', `${dy.toFixed(1)}px`);
          el.style.setProperty('--stack-scale', '0.78');
        });
      }
    }
  }

  showGhost(coords, color) {
    if (!this.ghostEl || !coords) return;
    this.ghostEl.className = `ghost-preview ghost-${color}`;
    this.ghostEl.style.top = `${coords.r * CELL_PCT}%`;
    this.ghostEl.style.left = `${coords.c * CELL_PCT}%`;
    this.ghostEl.hidden = false;
  }

  hideGhost() {
    if (this.ghostEl) this.ghostEl.hidden = true;
  }

  setActiveYard(playerIdx) {
    this.yardEls.forEach((yard, idx) => {
      if (yard) yard.classList.toggle('active-turn', idx === playerIdx);
    });
  }

  async animateMoveSequence(engine, moveResult, onHopTick) {
    const { playerIdx, tokenIdx, hopStates } = moveResult;
    const el = this.tokenEls.get(`${playerIdx}-${tokenIdx}`);
    if (!el || this.reducedMotion) return;

    el.classList.add('moving');
    const stepMs = hopStates.length === 1 ? 190 : 105;

    for (let i = 0; i < hopStates.length; i++) {
      const s = hopStates[i];
      const coords = engine.getCoords(playerIdx, s, tokenIdx);
      el.style.setProperty('--stack-x', '0px');
      el.style.setProperty('--stack-y', '0px');
      el.style.setProperty('--stack-scale', '1.1');
      el.style.top = `${coords.r * CELL_PCT}%`;
      el.style.left = `${coords.c * CELL_PCT}%`;
      el.classList.remove('hop-pulse');
      void el.offsetWidth;
      el.classList.add('hop-pulse');
      if (onHopTick) onHopTick(i);
      await new Promise((r) => setTimeout(r, stepMs));
    }

    el.classList.remove('moving', 'hop-pulse');
  }

  spawnImpactRing(coords, variant = 'capture') {
    if (this.reducedMotion || !coords) return;
    const ring = document.createElement('div');
    ring.className = `impact-ring ${variant}`;
    ring.style.top = `${coords.r * CELL_PCT}%`;
    ring.style.left = `${coords.c * CELL_PCT}%`;
    this.boardEl.appendChild(ring);
    setTimeout(() => ring.remove(), 650);
  }

  spawnBoardCallout(coords, text, variant = 'capture') {
    if (this.reducedMotion || !coords) return;
    const tag = document.createElement('div');
    tag.className = `board-callout callout-${variant}`;
    tag.textContent = text;
    tag.style.top = `${coords.r * CELL_PCT}%`;
    tag.style.left = `${coords.c * CELL_PCT}%`;
    this.boardEl.appendChild(tag);
    setTimeout(() => tag.remove(), 1100);
  }

  spawnEmote(yardIndex, emoji) {
    if (this.reducedMotion) return;
    const yard = this.yardEls[yardIndex];
    if (!yard) return;
    const bubble = document.createElement('div');
    bubble.className = 'emote-bubble';
    bubble.textContent = emoji;
    yard.appendChild(bubble);
    setTimeout(() => bubble.remove(), 1450);
  }

  shakeBoard() {
    if (this.reducedMotion || !this.boardFrameEl) return;
    this.boardFrameEl.classList.remove('board-shake');
    void this.boardFrameEl.offsetWidth;
    this.boardFrameEl.classList.add('board-shake');
  }

  launchConfetti() {
    const canvas = this.confettiCanvas;
    if (!canvas || this.reducedMotion) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    canvas.hidden = false;

    const colors = ['#ef4444', '#10b981', '#f59e0b', '#3b82f6', '#f8fafc'];
    const particles = Array.from({ length: 140 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 200,
      w: 6 + Math.random() * 6,
      h: 8 + Math.random() * 8,
      vx: (Math.random() - 0.5) * 4.4,
      vy: 3 + Math.random() * 4.5,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.22,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    let frame = 0;
    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08;
        p.rot += p.vRot;
        if (p.y < canvas.height + 30) alive = true;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      frame += 1;
      if (alive && frame < 230) requestAnimationFrame(tick);
      else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        canvas.hidden = true;
      }
    };
    requestAnimationFrame(tick);
  }
}

/**
 * Sets rotation of a 3D 6-sided CSS cube die to reveal the requested value (1..6).
 */
export function setCubeDieFace(cubeEl, value, spinCycles = 0) {
  const faceTargets = {
    1: { x: 0, y: 0 },
    2: { x: 0, y: -90 },
    3: { x: -90, y: 0 },
    4: { x: 90, y: 0 },
    5: { x: 0, y: 90 },
    6: { x: 0, y: 180 }
  };
  const target = faceTargets[value] || faceTargets[1];
  const rx = target.x + spinCycles * 360;
  const ry = target.y + spinCycles * 360;
  cubeEl.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
}
