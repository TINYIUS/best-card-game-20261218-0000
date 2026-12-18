// Moonpetal rules engine: pure game state and legal actions.
// The renderer never mutates state directly; every action returns a list of
// events (draw, play, attack, damage, death, heal, banner...) that the view
// animates in order. The AI rival uses the same action functions as the player.

import { CARDS, PLAYER_DECK, RIVALS } from './cards.js';

export const BOARD_LIMIT = 5;
export const HAND_LIMIT = 7;
export const EMBER_CAP = 8;

let uidCounter = 1;
function nextUid() {
  uidCounter += 1;
  return uidCounter;
}

// Small deterministic RNG so ?seed= screenshots and tests are reproducible.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function rng() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

function shuffled(ids, rng) {
  const deck = ids.slice();
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp;
  }
  return deck;
}

function makeHero(hp) {
  return {
    hp, maxHp: hp, ember: 0, emberMax: 0,
    deck: [], hand: [], board: [], fatigue: 0,
    suitsThisTurn: [],
  };
}

export function newDuel(rivalIndex, seed) {
  const rival = RIVALS[rivalIndex];
  const rng = makeRng(seed);
  const state = {
    rivalIndex,
    rival,
    rng,
    round: 0,
    turn: 'player',
    phase: 'title', // title | play | ai | over
    winner: null,
    score: 0,
    stats: { played: 0, attacks: 0, damageDealt: 0, resonance: 0, turns: 0 },
    player: makeHero(24),
    foe: makeHero(rival.hp),
    log: [],
  };
  state.player.deck = shuffled(PLAYER_DECK, rng);
  state.foe.deck = shuffled(rival.deck, rng);
  return state;
}

export function heroOf(state, side) {
  return side === 'player' ? state.player : state.foe;
}

export function otherSide(side) {
  return side === 'player' ? 'foe' : 'player';
}

function drawCards(state, side, count, events) {
  const hero = heroOf(state, side);
  for (let i = 0; i < count; i += 1) {
    if (hero.deck.length === 0) {
      hero.fatigue += 1;
      damageHero(state, side, hero.fatigue, events, 'fatigue');
      events.push({ type: 'message', text: side === 'player' ? 'Your deck is empty — fatigue!' : 'The rival deck is empty — fatigue!' });
      continue;
    }
    const id = hero.deck.pop();
    if (hero.hand.length >= HAND_LIMIT) {
      events.push({ type: 'burn', side, cardId: id });
      events.push({ type: 'message', text: 'Hand full — a card burned away.' });
    } else {
      hero.hand.push(id);
      events.push({ type: 'draw', side, cardId: id });
    }
  }
}

export function damageHero(state, side, amount, events, source) {
  const hero = heroOf(state, side);
  hero.hp -= amount;
  if (side === 'foe' && source !== 'fatigue') {
    state.score += amount * 10;
    state.stats.damageDealt += amount;
  }
  events.push({ type: 'heroDamage', side, amount, hp: hero.hp, source: source || 'hit' });
  checkEnd(state, events);
}

export function healHero(state, side, amount, events) {
  const hero = heroOf(state, side);
  const healed = Math.min(amount, hero.maxHp - hero.hp);
  hero.hp += healed;
  events.push({ type: 'heroHeal', side, amount: healed, hp: hero.hp });
}

function checkEnd(state, events) {
  if (state.phase === 'over') return;
  if (state.foe.hp <= 0 && state.player.hp > 0) finish(state, 'player', events);
  else if (state.player.hp <= 0) finish(state, 'foe', events);
}

function finish(state, winner, events) {
  state.phase = 'over';
  state.winner = winner;
  if (winner === 'player') {
    state.score += 300 + state.player.hp * 15 + Math.max(0, 12 - state.round) * 25;
  }
  events.push({ type: 'gameOver', winner });
}

export function startDuel(state) {
  const events = [];
  state.phase = 'play';
  drawCards(state, 'player', 4, events);
  drawCards(state, 'foe', 4, events);
  beginTurn(state, 'player', events);
  events.push({ type: 'message', text: `${state.rival.name} bows. “${state.rival.taunt}”` });
  return events;
}

export function beginTurn(state, side, events) {
  const hero = heroOf(state, side);
  if (side === 'player') {
    state.round += 1;
    state.stats.turns += 1;
  }
  hero.emberMax = Math.min(EMBER_CAP, hero.emberMax + 1);
  hero.ember = hero.emberMax;
  hero.suitsThisTurn = [];
  for (const c of hero.board) {
    c.ready = !c.bound;
    c.bound = false;
    c.justPlayed = false;
  }
  if (state.round > 1 || side === 'foe') drawCards(state, side, 1, events);
  state.turn = side;
  events.push({ type: 'turnStart', side, round: state.round, ember: hero.ember, emberMax: hero.emberMax });
}

export function canPlay(state, side, handIndex) {
  if (state.phase !== 'play' && state.phase !== 'ai') return false;
  if (state.turn !== side) return false;
  const hero = heroOf(state, side);
  const id = hero.hand[handIndex];
  if (!id) return false;
  const def = CARDS[id];
  if (def.cost > hero.ember) return false;
  if (def.kind === 'creature' && hero.board.length >= BOARD_LIMIT) return false;
  return true;
}

export function legalTargets(state, side, cardId) {
  const def = CARDS[cardId];
  const foe = heroOf(state, otherSide(side));
  const me = heroOf(state, side);
  if (def.kind !== 'spell') return [];
  switch (def.target) {
    case 'enemyCreature': return foe.board.map((c) => ({ kind: 'creature', side: otherSide(side), uid: c.uid }));
    case 'anyCreature': return me.board.concat(foe.board).map((c) => ({ kind: 'creature', side: me.board.includes(c) ? side : otherSide(side), uid: c.uid }));
    case 'anyHeroOrCreature': return foe.board.map((c) => ({ kind: 'creature', side: otherSide(side), uid: c.uid }))
      .concat([{ kind: 'hero', side: otherSide(side) }]);
    default: return [];
  }
}

function findCreature(state, side, uid) {
  return heroOf(state, side).board.find((c) => c.uid === uid) || null;
}

export function damageCreature(state, side, creature, amount, events) {
  if (creature.ward && amount > 0) {
    creature.ward = false;
    events.push({ type: 'wardPop', side, uid: creature.uid });
    return 0;
  }
  creature.hp -= amount;
  events.push({ type: 'creatureDamage', side, uid: creature.uid, amount, hp: creature.hp });
  return amount;
}

function sweepDeaths(state, events) {
  for (const side of ['player', 'foe']) {
    const hero = heroOf(state, side);
    const dead = hero.board.filter((c) => c.hp <= 0);
    for (const c of dead) {
      events.push({ type: 'death', side, uid: c.uid, cardId: c.cardId });
      if (side === 'foe') state.score += 40;
    }
    hero.board = hero.board.filter((c) => c.hp > 0);
  }
}

// Play hand[handIndex] for `side`. `target` is required for targeted spells.
export function playCard(state, side, handIndex, target) {
  const events = [];
  if (!canPlay(state, side, handIndex)) return events;
  const hero = heroOf(state, side);
  const foeSide = otherSide(side);
  const id = hero.hand[handIndex];
  const def = CARDS[id];
  if (def.kind === 'spell' && def.target !== 'none' && !target) return events;

  hero.hand.splice(handIndex, 1);
  hero.ember -= def.cost;
  if (side === 'player') state.stats.played += 1;

  const resonance = hero.suitsThisTurn.includes(def.suit);
  hero.suitsThisTurn.push(def.suit);
  events.push({ type: 'play', side, cardId: id, resonance });

  if (def.kind === 'creature') {
    const creature = {
      uid: nextUid(),
      cardId: id,
      atk: def.atk + (resonance ? 1 : 0),
      hp: def.hp + (resonance ? 1 : 0),
      maxHp: def.hp + (resonance ? 1 : 0),
      keywords: def.keywords.slice(),
      ready: def.keywords.includes('swift'),
      justPlayed: true,
      bound: false,
      ward: def.keywords.includes('ward'),
      resonance,
    };
    hero.board.push(creature);
    events.push({
      type: 'summon', side, uid: creature.uid, cardId: id, resonance,
      atk: creature.atk, hp: creature.hp, maxHp: creature.maxHp,
      keywords: creature.keywords.slice(), ready: creature.ready, ward: creature.ward,
    });
    if (resonance && side === 'player') {
      state.stats.resonance += 1;
      state.score += 25;
      events.push({ type: 'message', text: `Resonance! ${def.name} arrives +1/+1.` });
    }
    if (def.keywords.includes('bloom')) healHero(state, side, 3, events);
    if (def.keywords.includes('spark')) damageHero(state, foeSide, 2, events, 'spark');
    if (def.keywords.includes('draw')) drawCards(state, side, 1, events);
  } else {
    castSpell(state, side, def, target, events);
  }
  sweepDeaths(state, events);
  checkEnd(state, events);
  return events;
}

function castSpell(state, side, def, target, events) {
  const foeSide = otherSide(side);
  const foe = heroOf(state, foeSide);
  events.push({ type: 'spell', side, effect: def.effect });
  switch (def.effect) {
    case 'storm':
      for (const c of foe.board.slice()) damageCreature(state, foeSide, c, def.amount, events);
      break;
    case 'dawn':
      drawCards(state, side, 2, events);
      healHero(state, side, def.amount, events);
      break;
    case 'bolt':
      if (target.kind === 'hero') damageHero(state, target.side, def.amount, events, 'bolt');
      else {
        const c = findCreature(state, target.side, target.uid);
        if (c) damageCreature(state, target.side, c, def.amount, events);
      }
      break;
    case 'bind': {
      const c = findCreature(state, target.side, target.uid);
      if (c) {
        c.bound = true;
        c.ready = false;
        events.push({ type: 'bound', side: target.side, uid: c.uid });
      }
      drawCards(state, side, 1, events);
      break;
    }
    case 'nova':
      damageHero(state, foeSide, def.amount, events, 'nova');
      healHero(state, side, def.amount, events);
      break;
    default:
      break;
  }
}

export function attackTargets(state, side) {
  const foeSide = otherSide(side);
  const foe = heroOf(state, foeSide);
  const guards = foe.board.filter((c) => c.keywords.includes('guard'));
  if (guards.length > 0) {
    return guards.map((c) => ({ kind: 'creature', side: foeSide, uid: c.uid }));
  }
  return foe.board.map((c) => ({ kind: 'creature', side: foeSide, uid: c.uid }))
    .concat([{ kind: 'hero', side: foeSide }]);
}

export function canAttack(state, side, uid) {
  if (state.turn !== side || state.phase === 'over') return false;
  const c = findCreature(state, side, uid);
  return Boolean(c && c.ready && c.atk > 0);
}

// Attacker (side, uid) strikes target {kind:'creature'|'hero', side, uid?}.
export function attack(state, side, uid, target) {
  const events = [];
  if (!canAttack(state, side, uid)) return events;
  const legal = attackTargets(state, side);
  const ok = legal.some((t) => t.kind === target.kind && t.side === target.side && t.uid === target.uid);
  if (!ok) return events;
  const attacker = findCreature(state, side, uid);
  attacker.ready = false;
  if (side === 'player') state.stats.attacks += 1;
  events.push({ type: 'attack', side, uid, target });

  if (target.kind === 'hero') {
    damageHero(state, target.side, attacker.atk, events, 'attack');
  } else {
    const defender = findCreature(state, target.side, target.uid);
    if (defender) {
      damageCreature(state, target.side, defender, attacker.atk, events);
      damageCreature(state, side, attacker, defender.atk, events);
      if (defender.keywords.includes('thorns') && attacker.hp > 0) {
        damageCreature(state, side, attacker, 1, events);
        events.push({ type: 'message', text: `Thorns bite ${CARDS[attacker.cardId].name}.` });
      }
    }
  }
  sweepDeaths(state, events);
  checkEnd(state, events);
  return events;
}

export function endTurn(state, side) {
  const events = [];
  if (state.phase === 'over') return events;
  events.push({ type: 'turnEnd', side });
  const next = otherSide(side);
  state.phase = next === 'foe' ? 'ai' : 'play';
  beginTurn(state, next, events);
  return events;
}

// ---------- Rival AI: readable, counterable choices ----------

function creatureValue(c) {
  let v = c.atk * 2 + c.hp;
  if (c.keywords.includes('guard')) v += 2;
  if (c.keywords.includes('swift')) v += 1.5;
  if (c.ward) v += 1.5;
  if (c.keywords.includes('thorns')) v += 1;
  return v;
}

function aiPlayPhase(state, events) {
  const foe = state.foe;
  let guard = 0;
  while (guard < 12 && state.phase !== 'over') {
    guard += 1;
    let best = null;
    for (let i = 0; i < foe.hand.length; i += 1) {
      if (!canPlay(state, 'foe', i)) continue;
      const def = CARDS[foe.hand[i]];
      let score = def.cost * 2 + state.rng() * state.rival.skill;
      if (def.kind === 'creature') {
        score += def.atk + def.hp * 0.7;
        if (foe.suitsThisTurn.includes(def.suit)) score += 2.2; // chase Resonance
        if (def.keywords.includes('guard') && state.player.board.length > foe.board.length) score += 2;
      } else if (def.effect === 'storm') {
        const kills = state.player.board.filter((c) => c.hp <= def.amount && !c.ward).length;
        score = kills >= 2 ? 9 : kills === 1 ? 4 : -3;
      } else if (def.effect === 'bolt') {
        const big = state.player.board.some((c) => creatureValue(c) >= 9 && c.hp <= def.amount);
        score = big ? 8 : state.player.hp <= def.amount ? 10 : 1;
      } else if (def.effect === 'nova') {
        score = state.player.hp <= 6 ? 9 : 5;
      } else if (def.effect === 'bind') {
        score = state.player.board.some((c) => c.atk >= 4) ? 6 : 0;
      } else if (def.effect === 'dawn') {
        score = foe.hand.length <= 3 ? 6 : 3;
      }
      if (!best || score > best.score) best = { index: i, score };
    }
    if (!best || best.score < 0) break;
    const def = CARDS[foe.hand[best.index]];
    let target = null;
    if (def.kind === 'spell' && def.target !== 'none') {
      const targets = legalTargets(state, 'foe', foe.hand[best.index]);
      if (targets.length === 0) break;
      if (def.effect === 'bolt') {
        const creatureTargets = targets.filter((t) => t.kind === 'creature');
        const bestCreature = creatureTargets
          .map((t) => ({ t, c: findCreature(state, t.side, t.uid) }))
          .sort((a, b) => creatureValue(b.c) - creatureValue(a.c))[0];
        target = state.player.hp <= def.amount
          ? { kind: 'hero', side: 'player' }
          : (bestCreature && bestCreature.c.hp <= def.amount ? bestCreature.t : { kind: 'hero', side: 'player' });
      } else {
        target = targets
          .map((t) => ({ t, c: findCreature(state, t.side, t.uid) }))
          .sort((a, b) => b.c.atk - a.c.atk)[0].t;
      }
    }
    events.push(...playCard(state, 'foe', best.index, target));
  }
}

function aiAttackPhase(state, events) {
  const foe = state.foe;
  let guard = 0;
  while (guard < 12 && state.phase !== 'over') {
    guard += 1;
    const ready = foe.board.filter((c) => c.ready && c.atk > 0);
    if (ready.length === 0) break;
    const attacker = ready.sort((a, b) => b.atk - a.atk)[0];
    const targets = attackTargets(state, 'foe');
    const heroTarget = targets.find((t) => t.kind === 'hero');
    const creatureTargets = targets.filter((t) => t.kind === 'creature')
      .map((t) => ({ t, c: findCreature(state, t.side, t.uid) }));

    let chosen = null;
    const totalReadyAtk = ready.reduce((sum, c) => sum + c.atk, 0);
    if (heroTarget && totalReadyAtk >= state.player.hp) {
      chosen = heroTarget; // lethal: go face
    } else {
      // Take a favourable trade: kill something valuable and survive, or trade up.
      const trades = creatureTargets
        .filter(({ c }) => !c.ward && c.hp <= attacker.atk)
        .map(({ t, c }) => ({ t, gain: creatureValue(c) - (c.atk >= attacker.hp ? creatureValue(attacker) : c.atk) }))
        .filter(({ gain }) => gain > 0)
        .sort((a, b) => b.gain - a.gain);
      if (trades.length > 0 && state.rng() < state.rival.skill + 0.25) chosen = trades[0].t;
      else if (heroTarget) chosen = heroTarget;
      else if (creatureTargets.length > 0) {
        chosen = creatureTargets.sort((a, b) => a.c.hp - b.c.hp)[0].t;
      }
    }
    if (!chosen) break;
    events.push(...attack(state, 'foe', attacker.uid, chosen));
  }
}

// Run the whole rival turn; returns events for animation.
export function runAiTurn(state) {
  const events = [];
  if (state.phase === 'over') return events;
  aiPlayPhase(state, events);
  aiAttackPhase(state, events);
  if (state.phase !== 'over') events.push(...endTurn(state, 'foe'));
  return events;
}

export function starsFor(state) {
  if (state.winner !== 'player') return 0;
  let stars = 1;
  if (state.player.hp >= 10) stars += 1;
  if (state.round <= 9) stars += 1;
  return stars;
}
