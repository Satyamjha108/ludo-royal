import { LudoEngine, DEFAULT_SEATS } from './engine.js';
import { LudoRenderer, setCubeDieFace } from './renderer.js';
import { SoundEngine } from './audio.js';

const CAREER_KEY = 'ludo_career_stats_v1';

class LudoApp {
  constructor() {
    this.engine = new LudoEngine();
    this.sound = new SoundEngine();

    this.boardEl = document.getElementById('ludo-board');
    this.boardFrameEl = document.getElementById('board-frame');
    this.confettiEl = document.getElementById('confetti-canvas');
    this.renderer = new LudoRenderer(this.boardEl, this.boardFrameEl, this.confettiEl);

    this.diceBtn = document.getElementById('dice-btn');
    this.diceCube = document.getElementById('dice-cube');
    this.diceHint = document.getElementById('dice-hint');
    this.statusBanner = document.getElementById('status-banner');
    this.tokenTray = document.getElementById('token-tray');
    this.logList = document.getElementById('turn-log');
    this.rollHistoryEl = document.getElementById('roll-history');
    this.liveRegion = document.getElementById('sr-announcer');

    this.rosterCards = [0, 1, 2, 3].map((i) => document.getElementById(`roster-${i}`));

    this.setupDialog = document.getElementById('setup-dialog');
    this.rulesDialog = document.getElementById('rules-dialog');
    this.statsDialog = document.getElementById('stats-dialog');
    this.victoryDialog = document.getElementById('victory-dialog');

    this.rollHistory = [];
    this.aiTimer = null;
    this.spinCount = 0;
    this.fastMode = localStorage.getItem('ludo_fast') === 'true';
    this.career = this.loadCareerStats();

    this.initTheme();
    this.bindControls();
    this.startNewMatch(this.loadSavedConfig());
  }

  loadCareerStats() {
    try {
      const raw = localStorage.getItem(CAREER_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore invalid storage
    }
    return { matches: 0, wins: 0, streak: 0, bestStreak: 0, captures: 0, sixes: 0 };
  }

  saveCareerStats() {
    localStorage.setItem(CAREER_KEY, JSON.stringify(this.career));
  }

  initTheme() {
    const saved = localStorage.getItem('ludo_theme') || 'liquid-dark';
    document.documentElement.dataset.theme = saved;
    this.updateThemeBtn(saved);
  }

  updateThemeBtn(theme) {
    const btn = document.getElementById('theme-btn');
    btn.textContent = theme === 'liquid-dark' ? '☀️ Light Glass' : '🌙 Dark Glass';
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
      threeSixesForfeit: true,
      quickMode: false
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

    document.getElementById('stats-btn').addEventListener('click', () => {
      this.renderCareerStats();
      this.statsDialog.showModal();
    });

    document.getElementById('reset-career-btn').addEventListener('click', () => {
      this.career = { matches: 0, wins: 0, streak: 0, bestStreak: 0, captures: 0, sixes: 0 };
      this.saveCareerStats();
      this.renderCareerStats();
    });

    document.getElementById('mute-btn').addEventListener('click', () => {
      const muted = this.sound.toggleMute();
      this.syncMuteButton(muted);
    });
    this.syncMuteButton(this.sound.muted);

    const speedBtn = document.getElementById('speed-btn');
    speedBtn.setAttribute('aria-pressed', String(this.fastMode));
    speedBtn.textContent = this.fastMode ? '⚡ 2×' : '▶ 1×';
    speedBtn.addEventListener('click', () => {
      this.fastMode = !this.fastMode;
      localStorage.setItem('ludo_fast', String(this.fastMode));
      speedBtn.setAttribute('aria-pressed', String(this.fastMode));
      speedBtn.textContent = this.fastMode ? '⚡ 2×' : '▶ 1×';
    });

    document.getElementById('theme-btn').addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'liquid-dark' ? 'liquid-light' : 'liquid-dark';
      document.documentElement.dataset.theme = next;
      localStorage.setItem('ludo_theme', next);
      this.updateThemeBtn(next);
    });

    // Quick Reaction Emote Buttons
    document.querySelectorAll('[data-emote]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const active = this.engine.getActiveSeat();
        const targetSeat = active.type === 'human'
          ? active.id
          : (this.engine.activeSeatIds.find((id) => this.engine.seats[id].type === 'human') ?? 0);
        this.renderer.spawnEmote(targetSeat, btn.dataset.emote);
      });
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
        threeSixesForfeit: document.getElementById('rule-three-sixes').checked,
        quickMode: document.getElementById('rule-quick-mode').checked
      };
      localStorage.setItem('ludo_config', JSON.stringify(config));
      this.setupDialog.close('start');
      this.startNewMatch(config);
    });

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

    [this.setupDialog, this.rulesDialog, this.statsDialog, this.victoryDialog].forEach((dlg) => {
      dlg.addEventListener('close', () => {
        dlg.returnValue = '';
      });
    });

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

  renderCareerStats() {
    const rate = this.career.matches > 0
      ? Math.round((this.career.wins / this.career.matches) * 100)
      : 0;
    document.getElementById('stat-matches').textContent = String(this.career.matches);
    document.getElementById('stat-wins').textContent = String(this.career.wins);
    document.getElementById('stat-winrate').textContent = `${rate}%`;
    document.getElementById('stat-streak').textContent = String(this.career.bestStreak);
    document.getElementById('stat-captures').textContent = String(this.career.captures);
    document.getElementById('stat-sixes').textContent = String(this.career.sixes);
  }

  syncMuteButton(muted) {
    const btn = document.getElementById('mute-btn');
    btn.setAttribute('aria-pressed', String(muted));
    btn.textContent = muted ? '🔇' : '🔊';
    btn.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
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
    document.getElementById('rule-quick-mode').checked = this.engine.quickMode;
    document.getElementById('setup-error').hidden = true;
  }

  startNewMatch(config) {
    clearTimeout(this.aiTimer);
    this.engine.configure(config);
    this.rollHistory = [];
    this.logList.innerHTML = '';
    this.rollHistoryEl.innerHTML = '';
    setCubeDieFace(this.diceCube, 6, 0);

    document.getElementById('mode-pill').textContent = this.engine.quickMode
      ? 'Quick Mode · 2 Pawns to Win'
      : 'Classic · 4 Pawns to Win';

    this.renderer.buildBoard(this.engine.seats);
    this.renderer.syncPositions(this.engine);
    this.updateHUD();
    this.pushLog(`New ${this.engine.quickMode ? 'Quick' : 'Classic'} match started.`, 'system');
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
      if (off) badgeEl.textContent = 'OFF';
      else if (rank !== -1) badgeEl.textContent = ['1ST 🏆', '2ND 🥈', '3RD 🥉', '4TH'][rank];
      else badgeEl.textContent = seat.type === 'ai' ? 'BOT' : 'YOU';

      const tokens = this.engine.tokens[idx];
      pipsEl.innerHTML = tokens
        .map((s) => `<span class="mini-pip ${s === 56 ? 'done' : s >= 0 ? 'out' : ''}"></span>`)
        .join('');

      const st = this.engine.stats[idx];
      statEl.textContent = off ? '—' : `${st.captures} cap · ${st.finished}/${this.engine.winGoalCount}`;
    });

    this.diceBtn.dataset.color = active.color;
    const canHumanRoll = this.engine.phase === 'WAIT_ROLL' && active.type === 'human';
    this.diceBtn.disabled = !canHumanRoll;

    if (this.engine.phase === 'WAIT_ROLL') {
      this.diceHint.textContent = active.type === 'human' ? 'Tap or Space' : `${active.name}…`;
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

    this.spinCount += 1;
    this.engine.phase = 'WAIT_ROLL';
    const roll = this.engine.rollDice();
    setCubeDieFace(this.diceCube, roll.value, this.spinCount);

    const ticks = this.fastMode ? 4 : 6;
    const tickDelay = this.fastMode ? 35 : 52;
    for (let i = 0; i < ticks; i++) {
      this.sound.diceTick();
      await this.pause(tickDelay);
    }

    this.pushRollChip(roll.value, active.color);
    this.sound.diceLand(roll.value === 6);

    if (roll.forfeitedThreeSixes) {
      this.sound.noMoves();
      this.renderer.spawnEmote(active.id, '😵');
      this.setStatus(`${active.name} rolled three 6s in a row — turn forfeited!`);
      this.pushLog(`${active.name} rolled 6-6-6 (turn lost).`, active.color);
      await this.pause(this.fastMode ? 480 : 850);
      this.engine.advanceTurn();
      this.updateHUD();
      this.maybeTriggerAI();
      return;
    }

    if (roll.validMoves.length === 0) {
      this.sound.noMoves();
      this.setStatus(`${active.name} rolled ${roll.value} — no valid moves.`);
      this.pushLog(`${active.name} rolled ${roll.value} (skipped).`, active.color);
      await this.pause(this.fastMode ? 380 : 720);
      this.engine.advanceTurn();
      this.updateHUD();
      this.maybeTriggerAI();
      return;
    }

    const allInYard = roll.validMoves.every((m) => m.from === -1);
    if (active.type === 'ai') {
      this.setStatus(`${active.name} rolled ${roll.value}…`);
      await this.pause(this.fastMode ? 200 : 380);
      const chosen = this.engine.chooseAIMove();
      await this.executeMove(chosen);
      return;
    }

    if (roll.validMoves.length === 1 || allInYard) {
      await this.pause(this.fastMode ? 110 : 200);
      await this.executeMove(roll.validMoves[0].tokenIdx);
      return;
    }

    this.setStatus(`${active.name} rolled ${roll.value} — pick a glowing pawn (1–4)`);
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
      btn.textContent = m.from === -1 ? `Deploy #${m.tokenIdx + 1}` : `Pawn #${m.tokenIdx + 1}`;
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
      this.renderer.shakeBoard();
      this.renderer.spawnImpactRing(destCoords, 'capture');
      this.renderer.spawnBoardCallout(destCoords, '💥 CAPTURE!', 'capture');
      this.renderer.spawnEmote(seat.id, '🔥');
      result.captured.forEach((c) => this.renderer.spawnEmote(c.playerIdx, '😱'));
      const victims = result.captured.map((c) => this.engine.seats[c.playerIdx].name).join(', ');
      this.setStatus(`${seat.name} captured ${victims}! Bonus roll earned!`);
      this.pushLog(`${seat.name} captured ${victims} (+bonus roll)!`, seat.color);
    } else if (result.reachedHome) {
      this.sound.homeGoal();
      this.renderer.spawnImpactRing(destCoords, 'home');
      this.renderer.spawnBoardCallout(destCoords, '👑 HOME!', 'home');
      this.renderer.spawnEmote(seat.id, '😎');
      this.setStatus(`${seat.name}'s pawn reached Home! Bonus roll!`);
      this.pushLog(`${seat.name} scored pawn #${tokenIdx + 1} home!`, seat.color);
    } else if (result.landedSafe && result.from !== -1) {
      this.sound.safeLand();
      this.renderer.spawnImpactRing(destCoords, 'safe');
      this.renderer.spawnBoardCallout(destCoords, '★ SAFE', 'safe');
      this.pushLog(`${seat.name} landed on a safe star.`, seat.color);
    } else if (result.from === -1) {
      this.pushLog(`${seat.name} deployed pawn #${tokenIdx + 1}.`, seat.color);
    } else {
      this.pushLog(`${seat.name} moved pawn #${tokenIdx + 1} (${this.engine.diceValue} spaces).`, seat.color);
    }

    this.renderer.syncPositions(this.engine);

    if (result.matchOver) {
      this.sound.victory();
      this.recordMatchOutcome();
      this.updateHUD();
      this.showVictoryModal();
      return;
    }

    if (result.bonusTurn) {
      this.updateHUD();
      this.setStatus(`Bonus roll for ${seat.name}!`);
      this.maybeTriggerAI();
    } else {
      await this.pause(this.fastMode ? 200 : 350);
      this.engine.advanceTurn();
      this.updateHUD();
      this.maybeTriggerAI();
    }
  }

  recordMatchOutcome() {
    this.career.matches += 1;
    const winnerId = this.engine.rankings[0];
    if (this.engine.seats[winnerId].type === 'human') {
      this.career.wins += 1;
      this.career.streak += 1;
      this.career.bestStreak = Math.max(this.career.bestStreak, this.career.streak);
    } else {
      this.career.streak = 0;
    }
    this.engine.activeSeatIds.forEach((id) => {
      if (this.engine.seats[id].type === 'human') {
        this.career.captures += this.engine.stats[id].captures;
        this.career.sixes += this.engine.stats[id].sixes;
      }
    });
    this.saveCareerStats();
  }

  maybeTriggerAI() {
    clearTimeout(this.aiTimer);
    if (this.engine.phase !== 'WAIT_ROLL') return;
    if (this.engine.getActiveSeat().type !== 'ai') return;
    this.aiTimer = setTimeout(() => {
      this.performRoll();
    }, this.fastMode ? 240 : 520);
  }

  showVictoryModal() {
    this.renderer.launchConfetti();
    const winner = this.engine.seats[this.engine.rankings[0]];
    document.getElementById('victory-headline').textContent = `${winner.name} Wins the Match!`;

    const medals = ['🥇 1st', '🥈 2nd', '🥉 3rd', '4th'];
    document.getElementById('podium-body').innerHTML = this.engine.rankings
      .map((seatId, rank) => {
        const s = this.engine.seats[seatId];
        const st = this.engine.stats[seatId];
        return `
          <tr>
            <td><strong>${medals[rank]}</strong></td>
            <td><span class="dot dot-${s.color}"></span>${s.name}</td>
            <td>${st.finished}/${this.engine.winGoalCount}</td>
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
