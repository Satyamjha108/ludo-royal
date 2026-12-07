import { LudoEngine, DEFAULT_SEATS } from './engine.js';
import { LudoRenderer, renderDiePips } from './renderer.js';
import { SoundEngine } from './audio.js';

class LudoApp {
  constructor() {
    this.engine = new LudoEngine();
    this.sound = new SoundEngine();

    this.boardEl = document.getElementById('ludo-board');
    this.confettiEl = document.getElementById('confetti-canvas');
    this.renderer = new LudoRenderer(this.boardEl, this.confettiEl);

    this.diceBtn = document.getElementById('dice-btn');
    this.dieFace = document.getElementById('die-face');
    this.diceHint = document.getElementById('dice-hint');
    this.statusBanner = document.getElementById('status-banner');
    this.tokenTray = document.getElementById('token-tray');
    this.logList = document.getElementById('turn-log');
    this.rollHistoryEl = document.getElementById('roll-history');
    this.liveRegion = document.getElementById('sr-announcer');

    this.rosterCards = [0, 1, 2, 3].map((i) => document.getElementById(`roster-${i}`));

    this.setupDialog = document.getElementById('setup-dialog');
    this.rulesDialog = document.getElementById('rules-dialog');
    this.victoryDialog = document.getElementById('victory-dialog');

    this.rollHistory = [];
    this.aiTimer = null;
    this.fastMode = localStorage.getItem('ludo_fast') === 'true';

    this.initTheme();
    this.bindControls();
    this.startNewMatch(this.loadSavedConfig());
  }

  initTheme() {
    const saved = localStorage.getItem('ludo_theme') || 'obsidian';
    document.documentElement.dataset.theme = saved;
    this.updateThemeBtn(saved);
  }

  updateThemeBtn(theme) {
    const btn = document.getElementById('theme-btn');
    btn.textContent = theme === 'obsidian' ? '☀️ Classic Board' : '🌙 Dark Arena';
  }

  loadSavedConfig() {
    try {
      const raw = localStorage.getItem('ludo_config');
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore invalid storage
    }
    return {
      seats: DEFAULT_SEATS,
      threeSixesForfeit: true
    };
  }

  bindControls() {
    this.diceBtn.addEventListener('click', () => this.handleRollClick());

    document.getElementById('new-match-btn').addEventListener('click', () => {
      this.populateSetupForm();
      this.setupDialog.showModal();
    });

    document.getElementById('rules-btn').addEventListener('click', () => {
      this.rulesDialog.showModal();
    });

    document.getElementById('mute-btn').addEventListener('click', () => {
      const muted = this.sound.toggleMute();
      this.syncMuteButton(muted);
    });
    this.syncMuteButton(this.sound.muted);

    const speedBtn = document.getElementById('speed-btn');
    speedBtn.setAttribute('aria-pressed', String(this.fastMode));
    speedBtn.textContent = this.fastMode ? '⚡ 2× Speed' : '▶ 1× Speed';
    speedBtn.addEventListener('click', () => {
      this.fastMode = !this.fastMode;
      localStorage.setItem('ludo_fast', String(this.fastMode));
      speedBtn.setAttribute('aria-pressed', String(this.fastMode));
      speedBtn.textContent = this.fastMode ? '⚡ 2× Speed' : '▶ 1× Speed';
    });

    document.getElementById('theme-btn').addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'obsidian' ? 'classic' : 'obsidian';
      document.documentElement.dataset.theme = next;
      localStorage.setItem('ludo_theme', next);
      this.updateThemeBtn(next);
    });

    document.getElementById('setup-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const seats = [0, 1, 2, 3].map((idx) => ({
        id: idx,
        color: DEFAULT_SEATS[idx].color,
        name: document.getElementById(`seat-name-${idx}`).value.trim() || DEFAULT_SEATS[idx].name,
        type: document.getElementById(`seat-type-${idx}`).value
      }));
      const activeCount = seats.filter((s) => s.type !== 'off').length;
      const errEl = document.getElementById('setup-error');
      if (activeCount < 2) {
        errEl.textContent = 'Select at least 2 active players to start a match.';
        errEl.hidden = false;
        return;
      }
      errEl.hidden = true;
      const config = {
        seats,
        threeSixesForfeit: document.getElementById('rule-three-sixes').checked
      };
      localStorage.setItem('ludo_config', JSON.stringify(config));
      this.setupDialog.close('start');
      this.startNewMatch(config);
    });

    // Preset quick buttons inside Setup Dialog
    document.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => this.applySetupPreset(btn.dataset.preset));
    });

    document.getElementById('rematch-btn').addEventListener('click', () => {
      this.victoryDialog.close();
      this.startNewMatch(this.loadSavedConfig());
    });

    document.getElementById('victory-setup-btn').addEventListener('click', () => {
      this.victoryDialog.close();
      this.populateSetupForm();
      this.setupDialog.showModal();
    });

    // Reset returnValue on close per modern <dialog> guidance
    [this.setupDialog, this.rulesDialog, this.victoryDialog].forEach((dlg) => {
      dlg.addEventListener('close', () => {
        dlg.returnValue = '';
      });
    });

    // Keyboard shortcuts: Space to roll, 1-4 to pick movable token, M to mute
    document.addEventListener('keydown', (e) => {
      if (document.querySelector('dialog[open]')) return;
      if (e.target.closest('input, select, textarea')) return;

      if (e.code === 'Space') {
        if (this.engine.phase === 'WAIT_ROLL' && this.engine.getActiveSeat().type === 'human') {
          e.preventDefault();
          this.handleRollClick();
        }
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        if (this.engine.phase === 'WAIT_MOVE' && this.engine.getActiveSeat().type === 'human') {
          const tIdx = Number(e.key) - 1;
          const valid = this.engine.getValidMoves().some((m) => m.tokenIdx === tIdx);
          if (valid) {
            e.preventDefault();
            this.executeMove(tIdx);
          }
        }
      } else if (e.key.toLowerCase() === 'm') {
        const muted = this.sound.toggleMute();
        this.syncMuteButton(muted);
      }
    });

    // Light-dismiss fallback for browsers lacking <dialog closedby="any">
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e, dialog) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, dialog); });
        dialog.addEventListener('pointerup', (e) => {
          if (pressedOutside && outside(e, dialog)) dialog.close();
        });
      }
    }
  }

  syncMuteButton(muted) {
    const btn = document.getElementById('mute-btn');
    btn.setAttribute('aria-pressed', String(muted));
    btn.textContent = muted ? '🔇 Muted' : '🔊 Sound';
  }

  applySetupPreset(preset) {
    const map = {
      '1v3': ['human', 'ai', 'ai', 'ai'],
      '1v1': ['human', 'off', 'ai', 'off'],
      '2p': ['human', 'off', 'human', 'off'],
      '4p': ['human', 'human', 'human', 'human']
    }[preset];
    if (!map) return;
    map.forEach((type, idx) => {
      document.getElementById(`seat-type-${idx}`).value = type;
    });
    document.getElementById('setup-error').hidden = true;
  }

  populateSetupForm() {
    this.engine.seats.forEach((seat, idx) => {
      document.getElementById(`seat-name-${idx}`).value = seat.name;
      document.getElementById(`seat-type-${idx}`).value = seat.type;
    });
    document.getElementById('rule-three-sixes').checked = this.engine.threeSixesForfeit;
    document.getElementById('setup-error').hidden = true;
  }

  startNewMatch(config) {
    clearTimeout(this.aiTimer);
    this.engine.configure(config);
    this.rollHistory = [];
    this.logList.innerHTML = '';
    this.rollHistoryEl.innerHTML = '';
    renderDiePips(this.dieFace, 6);

    this.renderer.buildBoard(this.engine.seats);
    this.renderer.syncPositions(this.engine);
    this.updateHUD();
    this.pushLog(`New match started (${this.engine.activeSeatIds.length} players).`, 'system');
    this.maybeTriggerAI();
  }

  updateHUD() {
    const active = this.engine.getActiveSeat();
    this.renderer.setActiveYard(this.engine.currentPlayer);

    this.rosterCards.forEach((card, idx) => {
      const seat = this.engine.seats[idx];
      const off = seat.type === 'off';
      card.classList.toggle('is-off', off);
      card.classList.toggle('is-active', idx === this.engine.currentPlayer && this.engine.phase !== 'GAME_OVER');

      const nameEl = card.querySelector('.roster-name');
      const badgeEl = card.querySelector('.roster-badge');
      const pipsEl = card.querySelector('.roster-pips');
      const statEl = card.querySelector('.roster-stat');

      nameEl.textContent = seat.name;
      const rank = this.engine.rankings.indexOf(idx);
      if (off) {
        badgeEl.textContent = 'OFF';
      } else if (rank !== -1) {
        badgeEl.textContent = ['1ST 🏆', '2ND 🥈', '3RD 🥉', '4TH'][rank];
      } else {
        badgeEl.textContent = seat.type === 'ai' ? 'BOT' : 'YOU';
      }

      const tokens = this.engine.tokens[idx];
      pipsEl.innerHTML = tokens
        .map((s) => `<span class="mini-pip ${s === 56 ? 'done' : s >= 0 ? 'out' : ''}"></span>`)
        .join('');

      const st = this.engine.stats[idx];
      statEl.textContent = off ? '—' : `${st.captures} cap · ${st.finished}/4`;
    });

    this.diceBtn.dataset.color = active.color;
    const canHumanRoll = this.engine.phase === 'WAIT_ROLL' && active.type === 'human';
    this.diceBtn.disabled = !canHumanRoll;

    if (this.engine.phase === 'WAIT_ROLL') {
      this.diceHint.textContent = active.type === 'human' ? 'Roll (Space)' : `${active.name} thinking…`;
      this.setStatus(`${active.name}'s turn — Roll the die!`);
    } else if (this.engine.phase === 'WAIT_MOVE') {
      this.diceHint.textContent = `Rolled ${this.engine.diceValue}`;
    }
  }

  setStatus(msg) {
    this.statusBanner.textContent = msg;
    this.liveRegion.textContent = msg;
  }

  pushLog(text, color = 'system') {
    const li = document.createElement('li');
    li.className = `log-item log-${color}`;
    li.textContent = text;
    this.logList.prepend(li);
    while (this.logList.children.length > 18) {
      this.logList.lastElementChild.remove();
    }
  }

  pushRollChip(value, color) {
    this.rollHistory.unshift({ value, color });
    if (this.rollHistory.length > 7) this.rollHistory.pop();
    this.rollHistoryEl.innerHTML = this.rollHistory
      .map((item) => `<span class="roll-chip chip-${item.color}">${item.value}</span>`)
      .join('');
  }

  async handleRollClick() {
    if (this.engine.phase !== 'WAIT_ROLL') return;
    if (this.engine.getActiveSeat().type !== 'human') return;
    await this.performRoll();
  }

  async performRoll() {
    const active = this.engine.getActiveSeat();
    this.engine.phase = 'ANIMATING';
    this.diceBtn.disabled = true;
    this.tokenTray.innerHTML = '';
    this.diceBtn.classList.add('rolling');

    const ticks = this.fastMode ? 5 : 9;
    const tickDelay = this.fastMode ? 28 : 42;
    for (let i = 0; i < ticks; i++) {
      renderDiePips(this.dieFace, Math.floor(Math.random() * 6) + 1);
      this.sound.diceTick();
      await new Promise((r) => setTimeout(r, tickDelay));
    }

    this.diceBtn.classList.remove('rolling');
    this.engine.phase = 'WAIT_ROLL';
    const roll = this.engine.rollDice();
    renderDiePips(this.dieFace, roll.value);
    this.pushRollChip(roll.value, active.color);
    this.sound.diceLand(roll.value === 6);

    if (roll.forfeitedThreeSixes) {
      this.sound.noMoves();
      this.setStatus(`${active.name} rolled three 6s in a row — turn forfeited!`);
      this.pushLog(`${active.name} rolled 6-6-6 (turn lost).`, active.color);
      await this.pause(this.fastMode ? 500 : 900);
      this.engine.advanceTurn();
      this.updateHUD();
      this.maybeTriggerAI();
      return;
    }

    if (roll.validMoves.length === 0) {
      this.sound.noMoves();
      this.setStatus(`${active.name} rolled ${roll.value} — no valid moves.`);
      this.pushLog(`${active.name} rolled ${roll.value} (skipped).`, active.color);
      await this.pause(this.fastMode ? 420 : 800);
      this.engine.advanceTurn();
      this.updateHUD();
      this.maybeTriggerAI();
      return;
    }

    // Auto-execute when only 1 move exists or all movable tokens are in yard
    const allInYard = roll.validMoves.every((m) => m.from === -1);
    if (active.type === 'ai') {
      this.setStatus(`${active.name} rolled ${roll.value}…`);
      await this.pause(this.fastMode ? 220 : 420);
      const chosen = this.engine.chooseAIMove();
      await this.executeMove(chosen);
      return;
    }

    if (roll.validMoves.length === 1 || allInYard) {
      await this.pause(this.fastMode ? 120 : 220);
      await this.executeMove(roll.validMoves[0].tokenIdx);
      return;
    }

    // Multiple human choices: highlight board pawns + render accessible tray buttons
    this.setStatus(`${active.name} rolled ${roll.value} — select a highlighted pawn (1–4)`);
    this.renderTokenChoices(roll.validMoves, active);
    this.renderer.syncPositions(
      this.engine,
      roll.validMoves,
      (tIdx) => this.executeMove(tIdx),
      (move) => {
        const coords = this.engine.getCoords(active.id, move.to, move.tokenIdx);
        this.renderer.showGhost(coords, active.color);
      }
    );
  }

  renderTokenChoices(validMoves, seat) {
    this.tokenTray.innerHTML = '';
    validMoves.forEach((m) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tray-btn tray-${seat.color}`;
      btn.textContent = m.from === -1 ? `Deploy #${m.tokenIdx + 1}` : `Move #${m.tokenIdx + 1}`;
      btn.addEventListener('click', () => this.executeMove(m.tokenIdx));
      btn.addEventListener('mouseenter', () => {
        this.renderer.showGhost(this.engine.getCoords(seat.id, m.to, m.tokenIdx), seat.color);
      });
      btn.addEventListener('mouseleave', () => this.renderer.hideGhost());
      this.tokenTray.appendChild(btn);
    });
  }

  async executeMove(tokenIdx) {
    if (this.engine.phase !== 'WAIT_MOVE') return;
    const seat = this.engine.getActiveSeat();
    this.engine.phase = 'ANIMATING';
    this.tokenTray.innerHTML = '';
    this.renderer.hideGhost();
    this.renderer.syncPositions(this.engine, []);

    const result = this.engine.applyMove(tokenIdx);
    if (!result) return;

    await this.renderer.animateMoveSequence(this.engine, result, (step) => {
      if (result.from === -1) this.sound.unlock();
      else this.sound.hop(step);
    });

    const destCoords = this.engine.getCoords(result.playerIdx, result.to, result.tokenIdx);

    if (result.captured.length > 0) {
      this.sound.capture();
      this.renderer.spawnImpactRing(destCoords, 'capture');
      const victims = result.captured.map((c) => this.engine.seats[c.playerIdx].name).join(', ');
      this.setStatus(`${seat.name} captured ${victims}! Bonus roll earned!`);
      this.pushLog(`${seat.name} captured ${victims} (+bonus roll)!`, seat.color);
    } else if (result.reachedHome) {
      this.sound.homeGoal();
      this.renderer.spawnImpactRing(destCoords, 'home');
      this.setStatus(`${seat.name}'s pawn reached Home! Bonus roll!`);
      this.pushLog(`${seat.name} scored pawn #${tokenIdx + 1} home!`, seat.color);
    } else if (result.landedSafe && result.from !== -1) {
      this.sound.safeLand();
      this.renderer.spawnImpactRing(destCoords, 'safe');
      this.pushLog(`${seat.name} landed on a safe star.`, seat.color);
    } else if (result.from === -1) {
      this.pushLog(`${seat.name} deployed pawn #${tokenIdx + 1}.`, seat.color);
    } else {
      this.pushLog(`${seat.name} moved pawn #${tokenIdx + 1} (${this.engine.diceValue} spaces).`, seat.color);
    }

    this.renderer.syncPositions(this.engine);

    if (result.matchOver) {
      this.sound.victory();
      this.updateHUD();
      this.showVictoryModal();
      return;
    }

    if (result.bonusTurn) {
      this.updateHUD();
      this.setStatus(`Bonus roll for ${seat.name}!`);
      this.maybeTriggerAI();
    } else {
      await this.pause(this.fastMode ? 220 : 380);
      this.engine.advanceTurn();
      this.updateHUD();
      this.maybeTriggerAI();
    }
  }

  maybeTriggerAI() {
    clearTimeout(this.aiTimer);
    if (this.engine.phase !== 'WAIT_ROLL') return;
    if (this.engine.getActiveSeat().type !== 'ai') return;
    this.aiTimer = setTimeout(() => {
      this.performRoll();
    }, this.fastMode ? 260 : 560);
  }

  showVictoryModal() {
    this.renderer.launchConfetti();
    const winner = this.engine.seats[this.engine.rankings[0]];
    document.getElementById('victory-headline').textContent = `${winner.name} Wins the Match!`;

    const medals = ['🥇 1st Place', '🥈 2nd Place', '🥉 3rd Place', '4th Place'];
    const tbody = document.getElementById('podium-body');
    tbody.innerHTML = this.engine.rankings
      .map((seatId, rank) => {
        const s = this.engine.seats[seatId];
        const st = this.engine.stats[seatId];
        return `
          <tr>
            <td><strong>${medals[rank]}</strong></td>
            <td><span class="dot dot-${s.color}"></span>${s.name}</td>
            <td>${st.finished}/4</td>
            <td>${st.captures}</td>
            <td>${st.sixes}</td>
          </tr>`;
      })
      .join('');

    this.victoryDialog.showModal();
  }

  pause(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.ludoApp = new LudoApp();
});
