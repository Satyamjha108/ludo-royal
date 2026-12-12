import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { LudoEngine, TRACK, SAFE_TRACK_INDICES } from '../src/engine.js';

describe('LudoEngine', () => {
  it('initializes 52-tile outer track and 8 safe squares', () => {
    assert.equal(TRACK.length, 52);
    assert.equal(SAFE_TRACK_INDICES.size, 8);
    const engine = new LudoEngine();
    assert.equal(engine.phase, 'WAIT_ROLL');
  });

  it('allows exiting yard on a roll of 6 and blocks exit on 1..5', () => {
    const engine = new LudoEngine({ rapidStart: false });
    engine.diceValue = 3;
    engine.phase = 'WAIT_MOVE';
    assert.equal(engine.getValidMoves().length, 0);

    engine.diceValue = 6;
    const moves = engine.getValidMoves();
    assert.equal(moves.length, 4);
    const res = engine.applyMove(0);
    assert.equal(res.from, -1);
    assert.equal(res.to, 0);
    assert.equal(engine.tokens[0][0], 0);
  });
});
