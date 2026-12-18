// Screenshot scenes behind ?shot=cover|title|win|loss.
// Each scene builds a real duel through the engine, then arranges a readable
// mid-game table (both boards, both hands, life totals, ember) so the frame
// shows the complete game at a glance. Same seed, same frame.

import { CARDS } from './cards.js';
import { newDuel, startDuel } from './engine.js';

let shotUid = 9000;
function summon(state, side, cardId, opts) {
  const o = opts || {};
  const def = CARDS[cardId];
  shotUid += 1;
  const creature = {
    uid: shotUid,
    cardId,
    atk: o.atk !== undefined ? o.atk : def.atk,
    hp: o.hp !== undefined ? o.hp : def.hp,
    maxHp: o.maxHp !== undefined ? o.maxHp : def.hp,
    keywords: def.keywords.slice(),
    ready: o.ready !== undefined ? o.ready : side === 'player',
    justPlayed: false,
    bound: Boolean(o.bound),
    ward: def.keywords.includes('ward') && !o.wardSpent,
    resonance: Boolean(o.resonance),
  };
  state[side === 'player' ? 'player' : 'foe'].board.push(creature);
  return creature;
}

function richTable(seed) {
  const state = newDuel(1, seed); // Madame Vesper
  startDuel(state);
  state.round = 6;
  state.stats = { played: 9, attacks: 7, damageDealt: 15, resonance: 2, turns: 6 };
  state.score = 640;

  state.player.hp = 17;
  state.foe.hp = 13;
  state.player.ember = 5;
  state.player.emberMax = 6;
  state.foe.ember = 2;
  state.foe.emberMax = 6;
  state.player.suitsThisTurn = ['ember'];
  state.player.deck = state.player.deck.slice(0, 14);
  state.foe.deck = state.foe.deck.slice(0, 11);

  state.foe.board = [];
  summon(state, 'foe', 'blossomGuard', { hp: 4, ready: false });
  summon(state, 'foe', 'ashDancer', { ready: false });
  summon(state, 'foe', 'mistCrane', { hp: 3, ready: false });
  state.foe.hand = ['fallingStar', 'cometRider', 'petalStorm', 'starWisp'];

  state.player.board = [];
  summon(state, 'player', 'slateTurtle', { hp: 4 });
  const serpent = summon(state, 'player', 'tideSerpent', { resonance: true, atk: 5, hp: 5, maxHp: 5 });
  summon(state, 'player', 'thornHare', { hp: 2 });
  state.player.hand = ['cinderFox', 'lanternKoi', 'phoenixChick', 'fallingStar', 'gardenElder'];
  return { state, serpentUid: serpent.uid };
}

export function stageShot(name, seed) {
  if (name === 'title') {
    const { state } = richTable(seed);
    return { state, screen: 'title', message: 'Choose your rival to begin.' };
  }
  if (name === 'win' || name === 'loss') {
    const { state } = richTable(seed);
    state.phase = 'over';
    if (name === 'win') {
      state.winner = 'player';
      state.foe.hp = 0;
      state.player.hp = 14;
      state.round = 8;
      state.score = 1280;
      state.stats.damageDealt = 26;
      state.stats.resonance = 3;
      return { state, screen: 'over', message: 'Victory — the Ninth Lantern is yours.' };
    }
    state.winner = 'foe';
    state.player.hp = 0;
    state.foe.hp = 6;
    state.round = 10;
    state.score = 520;
    return { state, screen: 'over', message: 'Defeat — Madame Vesper keeps the flame.' };
  }
  // cover: the duel at its most readable, attacker chosen, Resonance teed up.
  const { state, serpentUid } = richTable(seed);
  return {
    state,
    screen: 'play',
    attackerUid: serpentUid,
    selectedHand: 2,
    message: 'Tide Serpent is ready — and Phoenix Chick would gain Resonance +1/+1.',
  };
}
