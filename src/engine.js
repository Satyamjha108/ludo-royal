/**
 * Pure Ludo game rules engine & tactical AI heuristic evaluator.
 * Token state encoding:
 *   -1       = Home Yard
 *   0..50    = Shared 52-cell main loop (relative to player's startOffset)
 *   51..55   = Private 5-cell colored Home Column
 *   56       = Reached Center Goal (finished)
 */

export const TRACK = [
  { r: 6, c: 1 }, { r: 6, c: 2 }, { r: 6, c: 3 }, { r: 6, c: 4 }, { r: 6, c: 5 },
  { r: 5, c: 6 }, { r: 4, c: 6 }, { r: 3, c: 6 }, { r: 2, c: 6 }, { r: 1, c: 6 }, { r: 0, c: 6 },
  { r: 0, c: 7 }, { r: 0, c: 8 },
  { r: 1, c: 8 }, { r: 2, c: 8 }, { r: 3, c: 8 }, { r: 4, c: 8 }, { r: 5, c: 8 },
  { r: 6, c: 9 }, { r: 6, c: 10 }, { r: 6, c: 11 }, { r: 6, c: 12 }, { r: 6, c: 13 }, { r: 6, c: 14 },
  { r: 7, c: 14 }, { r: 8, c: 14 },
  { r: 8, c: 13 }, { r: 8, c: 12 }, { r: 8, c: 11 }, { r: 8, c: 10 }, { r: 8, c: 9 },
  { r: 9, c: 8 }, { r: 10, c: 8 }, { r: 11, c: 8 }, { r: 12, c: 8 }, { r: 13, c: 8 }, { r: 14, c: 8 },
  { r: 14, c: 7 }, { r: 14, c: 6 },
  { r: 13, c: 6 }, { r: 12, c: 6 }, { r: 11, c: 6 }, { r: 10, c: 6 }, { r: 9, c: 6 },
  { r: 8, c: 5 }, { r: 8, c: 4 }, { r: 8, c: 3 }, { r: 8, c: 2 }, { r: 8, c: 1 }, { r: 8, c: 0 },
  { r: 7, c: 0 }, { r: 6, c: 0 }
];

export const SAFE_TRACK_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
export const STAR_TRACK_INDICES = new Set([8, 21, 34, 47]);
export const START_OFFSETS = [0, 13, 26, 39];

export const HOME_PATHS = [
  [{ r: 7, c: 1 }, { r: 7, c: 2 }, { r: 7, c: 3 }, { r: 7, c: 4 }, { r: 7, c: 5 }],
  [{ r: 1, c: 7 }, { r: 2, c: 7 }, { r: 3, c: 7 }, { r: 4, c: 7 }, { r: 5, c: 7 }],
  [{ r: 7, c: 13 }, { r: 7, c: 12 }, { r: 7, c: 11 }, { r: 7, c: 10 }, { r: 7, c: 9 }],
  [{ r: 13, c: 7 }, { r: 12, c: 7 }, { r: 11, c: 7 }, { r: 10, c: 7 }, { r: 9, c: 7 }]
];

export const YARD_SPOTS = [
  [{ r: 1.5, c: 1.5 }, { r: 1.5, c: 3.5 }, { r: 3.5, c: 1.5 }, { r: 3.5, c: 3.5 }],
  [{ r: 1.5, c: 10.5 }, { r: 1.5, c: 12.5 }, { r: 3.5, c: 10.5 }, { r: 3.5, c: 12.5 }],
  [{ r: 10.5, c: 10.5 }, { r: 10.5, c: 12.5 }, { r: 12.5, c: 10.5 }, { r: 12.5, c: 12.5 }],
  [{ r: 10.5, c: 1.5 }, { r: 10.5, c: 3.5 }, { r: 12.5, c: 1.5 }, { r: 12.5, c: 3.5 }]
];

export const CENTER_FINISH_SPOTS = [
  { r: 7, c: 6.2 },
  { r: 6.2, c: 7 },
  { r: 7, c: 7.8 },
  { r: 7.8, c: 7 }
];

export const DEFAULT_SEATS = [
  { id: 0, color: 'red', name: 'Red', type: 'human' },
  { id: 1, color: 'green', name: 'Emerald', type: 'ai' },
  { id: 2, color: 'yellow', name: 'Amber', type: 'ai' },
  { id: 3, color: 'blue', name: 'Cobalt', type: 'ai' }
];

export class LudoEngine {
  constructor(config = {}) {
    this.configure(config);
  }

  configure({ seats, threeSixesForfeit = true } = {}) {
    const sourceSeats = seats || DEFAULT_SEATS;
    this.seats = sourceSeats.map((s, idx) => ({
      id: idx,
      color: DEFAULT_SEATS[idx].color,
      name: (s.name || DEFAULT_SEATS[idx].name).trim().slice(0, 14) || DEFAULT_SEATS[idx].name,
      type: s.type || 'off' // 'human' | 'ai' | 'off'
    }));

    this.activeSeatIds = this.seats.filter((s) => s.type !== 'off').map((s) => s.id);
    if (this.activeSeatIds.length < 2) {
      this.seats[0].type = 'human';
      this.seats[2].type = 'ai';
      this.activeSeatIds = [0, 2];
    }

    this.threeSixesForfeit = Boolean(threeSixesForfeit);
    this.reset();
  }

  reset() {
    this.tokens = [
      [-1, -1, -1, -1],
      [-1, -1, -1, -1],
      [-1, -1, -1, -1],
      [-1, -1, -1, -1]
    ];
    this.stats = [0, 1, 2, 3].map(() => ({
      rolls: 0,
      sixes: 0,
      captures: 0,
      lost: 0,
      finished: 0
    }));
    this.currentSeatPos = 0;
    this.currentPlayer = this.activeSeatIds[0];
    this.diceValue = 0;
    this.phase = 'WAIT_ROLL'; // 'WAIT_ROLL' | 'WAIT_MOVE' | 'ANIMATING' | 'GAME_OVER'
    this.consecutiveSixes = 0;
    this.rankings = []; // seatIds in finishing order
    this.turnCount = 0;
  }

  getActiveSeat() {
    return this.seats[this.currentPlayer];
  }

  getTrackIndex(playerIdx, state) {
    if (state < 0 || state > 50) return null;
    return (START_OFFSETS[playerIdx] + state) % 52;
  }

  getCoords(playerIdx, state, tokenIdx = 0) {
    if (state === -1) return YARD_SPOTS[playerIdx][tokenIdx];
    if (state === 56) return CENTER_FINISH_SPOTS[playerIdx];
    if (state > 50) return HOME_PATHS[playerIdx][state - 51];
    return TRACK[this.getTrackIndex(playerIdx, state)];
  }

  getTargetState(currentState, dice) {
    if (currentState === -1) return dice === 6 ? 0 : null;
    const next = currentState + dice;
    return next <= 56 ? next : null;
  }

  getValidMoves(playerIdx = this.currentPlayer, dice = this.diceValue) {
    if (this.rankings.includes(playerIdx)) return [];
    const moves = [];
    for (let t = 0; t < 4; t++) {
      const state = this.tokens[playerIdx][t];
      const target = this.getTargetState(state, dice);
      if (target !== null) {
        moves.push({ tokenIdx: t, from: state, to: target });
      }
    }
    return moves;
  }

  rollDice(forcedValue = null) {
    if (this.phase !== 'WAIT_ROLL') return null;

    const value = forcedValue ?? (Math.floor(Math.random() * 6) + 1);
    this.diceValue = value;
    this.turnCount += 1;
    this.stats[this.currentPlayer].rolls += 1;

    if (value === 6) {
      this.stats[this.currentPlayer].sixes += 1;
      this.consecutiveSixes += 1;
    } else {
      this.consecutiveSixes = 0;
    }

    if (this.threeSixesForfeit && this.consecutiveSixes >= 3) {
      this.consecutiveSixes = 0;
      return {
        value,
        forfeitedThreeSixes: true,
        validMoves: []
      };
    }

    const validMoves = this.getValidMoves(this.currentPlayer, value);
    this.phase = validMoves.length > 0 ? 'WAIT_MOVE' : 'WAIT_ROLL';

    return {
      value,
      forfeitedThreeSixes: false,
      validMoves
    };
  }

  /**
   * Computes intermediate states for smooth cell-by-cell hopping.
   */
  getHopStates(from, to) {
    if (from === -1) return [0];
    const steps = [];
    for (let s = from + 1; s <= to; s++) {
      steps.push(s);
    }
    return steps;
  }

  /**
   * Executes a validated token move and resolves captures, bonus turns, and finish ranking.
   */
  applyMove(tokenIdx) {
    const playerIdx = this.currentPlayer;
    const from = this.tokens[playerIdx][tokenIdx];
    const to = this.getTargetState(from, this.diceValue);
    if (to === null) return null;

    this.tokens[playerIdx][tokenIdx] = to;

    const captured = [];
    let landedSafe = false;

    if (to >= 0 && to <= 50) {
      const trackIdx = this.getTrackIndex(playerIdx, to);
      if (SAFE_TRACK_INDICES.has(trackIdx)) {
        landedSafe = true;
      } else {
        for (const oppId of this.activeSeatIds) {
          if (oppId === playerIdx || this.rankings.includes(oppId)) continue;
          for (let e = 0; e < 4; e++) {
            const oppState = this.tokens[oppId][e];
            if (oppState >= 0 && oppState <= 50 && this.getTrackIndex(oppId, oppState) === trackIdx) {
              this.tokens[oppId][e] = -1;
              this.stats[playerIdx].captures += 1;
              this.stats[oppId].lost += 1;
              captured.push({ playerIdx: oppId, tokenIdx: e, trackIdx });
            }
          }
        }
      }
    }

    const reachedHome = to === 56;
    if (reachedHome) {
      this.stats[playerIdx].finished += 1;
    }

    let playerFinishedAll = false;
    if (this.tokens[playerIdx].every((s) => s === 56) && !this.rankings.includes(playerIdx)) {
      this.rankings.push(playerIdx);
      playerFinishedAll = true;
    }

    const unfinished = this.activeSeatIds.filter((id) => !this.rankings.includes(id));
    let matchOver = false;
    if (unfinished.length <= 1) {
      if (unfinished.length === 1) {
        this.rankings.push(unfinished[0]);
      }
      matchOver = true;
      this.phase = 'GAME_OVER';
    }

    const bonusTurn =
      !matchOver &&
      !playerFinishedAll &&
      (this.diceValue === 6 || captured.length > 0 || reachedHome);

    if (!matchOver) {
      this.phase = 'WAIT_ROLL';
    }

    return {
      playerIdx,
      tokenIdx,
      from,
      to,
      hopStates: this.getHopStates(from, to),
      captured,
      landedSafe,
      reachedHome,
      playerFinishedAll,
      bonusTurn,
      matchOver
    };
  }

  advanceTurn() {
    if (this.phase === 'GAME_OVER') return this.currentPlayer;
    const total = this.activeSeatIds.length;
    for (let step = 1; step <= total; step++) {
      const nextPos = (this.currentSeatPos + step) % total;
      const candidate = this.activeSeatIds[nextPos];
      if (!this.rankings.includes(candidate)) {
        this.currentSeatPos = nextPos;
        this.currentPlayer = candidate;
        this.consecutiveSixes = 0;
        this.diceValue = 0;
        this.phase = 'WAIT_ROLL';
        return candidate;
      }
    }
    return this.currentPlayer;
  }

  /**
   * Tactical AI evaluator: scores each valid move by capture, safety, home entry, and danger avoidance.
   */
  chooseAIMove(playerIdx = this.currentPlayer) {
    const valid = this.getValidMoves(playerIdx, this.diceValue);
    if (valid.length === 0) return null;
    if (valid.length === 1) return valid[0].tokenIdx;

    const countThreatsAt = (trackIdx) => {
      if (trackIdx === null || SAFE_TRACK_INDICES.has(trackIdx)) return 0;
      let threats = 0;
      for (const oppId of this.activeSeatIds) {
        if (oppId === playerIdx || this.rankings.includes(oppId)) continue;
        for (let e = 0; e < 4; e++) {
          const oppState = this.tokens[oppId][e];
          if (oppState < 0 || oppState > 50) continue;
          const oppTrack = this.getTrackIndex(oppId, oppState);
          const dist = (trackIdx - oppTrack + 52) % 52;
          if (dist >= 1 && dist <= 6) threats += 1;
        }
      }
      return threats;
    };

    let bestMove = valid[0];
    let bestScore = -Infinity;

    for (const move of valid) {
      let score = 0;
      const { from, to } = move;

      // Exact center goal finish
      if (to === 56) score += 140;

      // Entering private safe home column
      if (from <= 50 && to > 50 && to < 56) score += 75;
      else if (to > 50) score += 32 + to * 0.5;

      // Unlocking from yard on a 6
      if (from === -1 && to === 0) score += 62;

      if (to >= 0 && to <= 50) {
        const destTrack = this.getTrackIndex(playerIdx, to);
        // Check captures
        if (!SAFE_TRACK_INDICES.has(destTrack)) {
          for (const oppId of this.activeSeatIds) {
            if (oppId === playerIdx || this.rankings.includes(oppId)) continue;
            for (let e = 0; e < 4; e++) {
              const oppState = this.tokens[oppId][e];
              if (oppState >= 0 && oppState <= 50 && this.getTrackIndex(oppId, oppState) === destTrack) {
                score += 115 + oppState * 0.6;
              }
            }
          }
        } else {
          // Landing on safe star/pad
          score += 48;
        }

        const threatsAfter = countThreatsAt(destTrack);
        score -= threatsAfter * 22;
      }

      // Leaving a threatened cell or safe cell
      if (from >= 0 && from <= 50) {
        const srcTrack = this.getTrackIndex(playerIdx, from);
        if (SAFE_TRACK_INDICES.has(srcTrack)) {
          score -= 14; // slightly reluctant to abandon safe spot unless capturing/finishing
        } else {
          score += countThreatsAt(srcTrack) * 18;
        }
      }

      // Progress tie-breaker
      score += Math.max(0, to) * 0.45 + Math.random() * 0.5;

      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }

    return bestMove.tokenIdx;
  }
}
