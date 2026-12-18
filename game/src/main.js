// Moonpetal controller: input, turn flow, and event-replay animation.
// Engine actions mutate state and return events; the view clones the state
// before an action and replays the events onto the clone, so summons, lunges,
// damage numbers and deaths animate in the order they really happened.

import { CARDS, RIVALS, SUITS } from './cards.js';
import {
  newDuel, startDuel, playCard, attack, endTurn, runAiTurn,
  canPlay, canAttack, attackTargets, legalTargets, starsFor, heroOf,
} from './engine.js';
import { cardFace, cardBack, portraitSvg, emberPips, suitIcon } from './render.js';
import { sfx, setSoundEnabled, soundEnabled } from './audio.js';
import { stageShot } from './shots.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SEED = Number(params.get('seed') || 7);

let state = null;
let ui = freshUi();
let busy = false;
let unlocked = 1;
let starsEarned = [0, 0, 0];
try {
  const saved = JSON.parse(localStorage.getItem('moonpetal-progress') || 'null');
  if (saved) { unlocked = saved.unlocked || 1; starsEarned = saved.stars || starsEarned; }
} catch (e) { /* hosted sandbox may refuse storage; progress stays in memory */ }

function freshUi() {
  return { selectedHand: -1, attackerUid: null, targeting: null, message: '', focusHand: -1 };
}

function saveProgress() {
  try { localStorage.setItem('moonpetal-progress', JSON.stringify({ unlocked, stars: starsEarned })); } catch (e) { /* ignore */ }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, SHOT ? 0 : ms));

function cloneState(s) {
  const copy = JSON.parse(JSON.stringify(s, (key, value) => (key === 'rng' ? undefined : value)));
  copy.rng = s.rng;
  return copy;
}

// ---------- backdrop petals ----------
function seedPetals() {
  const box = $('petals');
  for (let i = 0; i < 22; i += 1) {
    const p = document.createElement('div');
    p.className = 'petal-bit';
    p.style.left = `${(i * 47) % 100}%`;
    p.style.animationDuration = `${9 + (i % 7) * 2.3}s`;
    p.style.animationDelay = `${-i * 1.7}s`;
    p.style.opacity = String(0.35 + (i % 5) * 0.13);
    box.appendChild(p);
  }
}

// ---------- rendering ----------
function handCardEl(cardId, index) {
  const def = CARDS[cardId];
  const node = document.createElement('div');
  const playable = state.phase === 'play' && !busy && canPlay(state, 'player', index);
  node.className = 'card'
    + (playable ? ' playable' : ' unplayable')
    + (ui.selectedHand === index ? ' selected' : '')
    + (ui.focusHand === index ? ' focused' : '');
  const tilt = (index - (state.player.hand.length - 1) / 2) * 3.2;
  const lift = Math.abs(index - (state.player.hand.length - 1) / 2) * 5;
  node.style.transform = `rotate(${tilt}deg) translateY(${lift}px)`;
  node.style.zIndex = String(10 + index);
  node.dataset.handIndex = String(index);
  node.title = `${def.name} — ${def.text}`;
  node.innerHTML = `<span class="hand-key">${index + 1}</span>` + cardFace(cardId);
  node.addEventListener('click', () => onHandClick(index));
  return node;
}

function boardCardEl(creature, side) {
  const node = document.createElement('div');
  const isPlayer = side === 'player';
  const ready = isPlayer && state.phase === 'play' && !busy && canAttack(state, 'player', creature.uid);
  const targetable = isTargetableCreature(side, creature.uid);
  node.className = 'card'
    + (ready ? ' ready' : '')
    + (ui.attackerUid === creature.uid ? ' attacker' : '')
    + (targetable ? ' targetable' : '')
    + (creature.justPlayed && !creature.ready ? ' sleeping' : '')
    + (creature.bound ? ' bound' : '')
    + (creature.ward ? ' warded' : '');
  node.dataset.uid = String(creature.uid);
  node.dataset.side = side;
  const def = CARDS[creature.cardId];
  node.title = `${def.name} ${creature.atk}/${creature.hp} — ${def.text}`;
  node.innerHTML = cardFace(creature.cardId, { atk: creature.atk, hp: creature.hp, maxHp: creature.maxHp })
    + (creature.justPlayed && !creature.ready ? '<span class="sleep-tag">WAKING…</span>' : '')
    + (creature.bound ? '<span class="bound-tag">ROOTBOUND</span>' : '');
  node.addEventListener('click', () => onBoardClick(side, creature.uid));
  return node;
}

function isTargetableCreature(side, uid) {
  if (busy || state.phase !== 'play') return false;
  if (ui.attackerUid !== null && side === 'foe') {
    return attackTargets(state, 'player').some((t) => t.kind === 'creature' && t.uid === uid);
  }
  if (ui.targeting) {
    const cardId = state.player.hand[ui.targeting.handIndex];
    return legalTargets(state, 'player', cardId).some((t) => t.kind === 'creature' && t.side === side && t.uid === uid);
  }
  return false;
}

function render(view) {
  const s = view || state;
  if (!s) return;
  $('rival-name').textContent = s.rival.name;
  $('rival-title').textContent = s.rival.title;
  $('rival-portrait').innerHTML = portraitSvg(s.rival.portrait);
  $('player-portrait').innerHTML = portraitSvg('player');
  $('rival-hp').textContent = String(Math.max(0, s.foe.hp));
  $('player-hp').textContent = String(Math.max(0, s.player.hp));
  $('rival-hp-fill').style.width = `${Math.max(0, (s.foe.hp / s.foe.maxHp) * 100)}%`;
  $('player-hp-fill').style.width = `${Math.max(0, (s.player.hp / s.player.maxHp) * 100)}%`;
  $('rival-deck').textContent = `${s.foe.deck.length} in deck`;
  $('player-deck').textContent = `${s.player.deck.length} in deck`;
  $('rival-ember').innerHTML = emberPips(s.foe.ember, s.foe.emberMax);
  $('player-ember').innerHTML = emberPips(s.player.ember, s.player.emberMax);
  $('score-num').textContent = String(s.score);
  $('round-label').textContent = `Round ${Math.max(1, s.round)}`;
  $('player-subtitle').textContent = s.rivalIndex === 0
    ? 'First duel of the festival'
    : s.rivalIndex === 1 ? 'Second duel — the lanterns lean closer' : 'Final duel under the ripe moon';

  const banner = $('turn-banner');
  if (s.phase === 'over') { banner.textContent = s.winner === 'player' ? 'Victory' : 'Defeat'; banner.className = ''; }
  else if (s.turn === 'player') { banner.textContent = 'Your turn'; banner.className = ''; }
  else { banner.textContent = 'Rival turn'; banner.className = 'foe'; }
  banner.id = 'turn-banner';
  if (ui.message) $('message').textContent = ui.message;

  // Rival hand: fanned card backs with a count, so the hand is always visible.
  const rivalHand = $('rival-hand');
  rivalHand.innerHTML = '';
  s.foe.hand.forEach((cardId, i) => {
    const back = document.createElement('div');
    back.className = 'mini-back';
    back.style.transform = `rotate(${(i - (s.foe.hand.length - 1) / 2) * 6}deg)`;
    back.innerHTML = cardBack();
    rivalHand.appendChild(back);
  });
  const label = document.createElement('span');
  label.className = 'rival-hand-label';
  label.textContent = s.foe.hand.length === 1 ? '1 card in hand' : `${s.foe.hand.length} cards in hand`;
  rivalHand.appendChild(label);

  for (const side of ['foe', 'player']) {
    const board = $(side === 'foe' ? 'rival-board' : 'player-board');
    board.innerHTML = '';
    const creatures = heroOf(s, side).board;
    if (creatures.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'board-empty';
      empty.textContent = side === 'foe' ? '— the rival board is empty —' : '— summon creatures here —';
      board.appendChild(empty);
    }
    creatures.forEach((c) => board.appendChild(boardCardEl(c, side)));
  }

  const hand = $('hand');
  hand.innerHTML = '';
  s.player.hand.forEach((cardId, i) => hand.appendChild(handCardEl(cardId, i)));

  const endBtn = $('end-turn');
  endBtn.disabled = busy || s.phase !== 'play';
  const anyPlay = s.player.hand.some((_, i) => canPlay(s, 'player', i));
  const anyAttack = s.player.board.some((c) => canAttack(s, 'player', c.uid));
  endBtn.classList.toggle('pulse', s.phase === 'play' && !busy && !anyPlay && !anyAttack);

  const rivalPortrait = $('rival-portrait');
  const heroTargetable = !busy && s.phase === 'play' && (
    (ui.attackerUid !== null && attackTargets(s, 'player').some((t) => t.kind === 'hero'))
    || (ui.targeting && legalTargets(s, 'player', s.player.hand[ui.targeting.handIndex]).some((t) => t.kind === 'hero'))
  );
  rivalPortrait.classList.toggle('targetable', Boolean(heroTargetable));
}

// ---------- fx helpers ----------
function centerOf(node) {
  const r = node.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function floatText(x, y, text, kind) {
  const node = document.createElement('div');
  node.className = `float-num${kind ? ` ${kind}` : ''}`;
  node.textContent = text;
  node.style.left = `${x}px`;
  node.style.top = `${y}px`;
  $('fx-layer').appendChild(node);
  setTimeout(() => node.remove(), 1150);
}

function sparks(x, y, color, count) {
  for (let i = 0; i < (count || 14); i += 1) {
    const bit = document.createElement('div');
    bit.className = 'spark-bit';
    bit.style.left = `${x}px`;
    bit.style.top = `${y}px`;
    bit.style.background = color;
    const angle = (i / (count || 14)) * Math.PI * 2 + Math.random() * 0.5;
    const dist = 46 + Math.random() * 78;
    bit.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    bit.style.setProperty('--dy', `${Math.sin(angle) * dist - 26}px`);
    $('fx-layer').appendChild(bit);
    setTimeout(() => bit.remove(), 760);
  }
}

function showBanner(text) {
  const banner = $('banner');
  banner.textContent = text;
  banner.classList.remove('hidden');
  banner.style.animation = 'none';
  void banner.offsetWidth;
  banner.style.animation = '';
  setTimeout(() => banner.classList.add('hidden'), SHOT ? 0 : 1500);
}

function creatureNode(side, uid) {
  return document.querySelector(`.board .card[data-side="${side}"][data-uid="${uid}"]`);
}

function heroNode(side) {
  return $(side === 'player' ? 'player-portrait' : 'rival-portrait');
}

// ---------- event replay animation ----------
async function animateEvents(before, events) {
  const view = cloneState(before);
  render(view);
  for (const ev of events) {
    await animateEvent(view, ev);
    render(view);
  }
  render(state);
}

async function animateEvent(view, ev) {
  const hero = ev.side ? heroOf(view, ev.side) : null;
  switch (ev.type) {
    case 'message':
      ui.message = ev.text;
      $('message').textContent = ev.text;
      await sleep(420);
      break;
    case 'draw': {
      hero.deck.pop();
      hero.hand.push(ev.cardId);
      if (ev.side === 'player') sfx.draw();
      render(view);
      const hand = $('hand');
      const last = hand.children[hand.children.length - 1];
      if (ev.side === 'player' && last) {
        last.style.transition = 'none';
        last.style.transform = 'translateY(90px) rotate(9deg) scale(.8)';
        requestAnimationFrame(() => { last.style.transition = ''; last.style.transform = ''; });
      }
      await sleep(ev.side === 'player' ? 240 : 130);
      break;
    }
    case 'burn':
      hero.deck.pop();
      await sleep(120);
      break;
    case 'play': {
      const idx = hero.hand.indexOf(ev.cardId);
      if (idx >= 0) hero.hand.splice(idx, 1);
      hero.ember -= CARDS[ev.cardId].cost;
      if (!hero.suitsThisTurn.includes(CARDS[ev.cardId].suit)) hero.suitsThisTurn.push(CARDS[ev.cardId].suit);
      sfx.play();
      if (ev.resonance) sfx.resonance();
      render(view);
      await sleep(200);
      break;
    }
    case 'summon': {
      hero.board.push({
        uid: ev.uid, cardId: ev.cardId, atk: ev.atk, hp: ev.hp, maxHp: ev.maxHp,
        keywords: ev.keywords, ready: ev.ready, justPlayed: true, bound: false, ward: ev.ward,
      });
      render(view);
      const node = creatureNode(ev.side, ev.uid);
      if (node) {
        node.classList.add('summoning');
        const c = centerOf(node);
        sparks(c.x, c.y, SUITS[CARDS[ev.cardId].suit].color, 16);
        if (ev.resonance) floatText(c.x, c.y - 66, 'RESONANCE +1/+1', 'info');
      }
      await sleep(430);
      break;
    }
    case 'spell':
      sfx.spell();
      await sleep(320);
      break;
    case 'attack': {
      const attacker = hero.board.find((c) => c.uid === ev.uid);
      if (attacker) attacker.ready = false;
      render(view);
      const node = creatureNode(ev.side, ev.uid);
      const targetNode = ev.target.kind === 'hero'
        ? heroNode(ev.target.side)
        : creatureNode(ev.target.side, ev.target.uid);
      sfx.attack();
      if (node && targetNode) {
        const a = centerOf(node);
        const b = centerOf(targetNode);
        node.classList.add('lunging');
        node.style.transform = `translate(${(b.x - a.x) * 0.72}px, ${(b.y - a.y) * 0.72}px) scale(1.12) rotate(${ev.side === 'player' ? -4 : 4}deg)`;
        await sleep(190);
        const hit = centerOf(targetNode);
        sparks(hit.x, hit.y, '#ffb03d', 18);
        node.style.transform = '';
        await sleep(210);
        node.classList.remove('lunging');
      } else {
        await sleep(260);
      }
      break;
    }
    case 'creatureDamage': {
      const c = hero.board.find((x) => x.uid === ev.uid);
      if (c) c.hp = ev.hp;
      render(view);
      const node = creatureNode(ev.side, ev.uid);
      if (node) {
        node.classList.add('shaking');
        const ctr = centerOf(node);
        floatText(ctr.x, ctr.y - 40, `-${ev.amount}`);
        sparks(ctr.x, ctr.y, '#ff5a5a', 10);
      }
      sfx.hurt();
      await sleep(360);
      break;
    }
    case 'wardPop': {
      const c = hero.board.find((x) => x.uid === ev.uid);
      if (c) c.ward = false;
      render(view);
      const node = creatureNode(ev.side, ev.uid);
      if (node) {
        const ctr = centerOf(node);
        floatText(ctr.x, ctr.y - 46, 'WARD', 'info');
        sparks(ctr.x, ctr.y, '#ffd94d', 16);
      }
      sfx.ward();
      await sleep(340);
      break;
    }
    case 'bound': {
      const c = hero.board.find((x) => x.uid === ev.uid);
      if (c) { c.bound = true; c.ready = false; }
      render(view);
      const node = creatureNode(ev.side, ev.uid);
      if (node) {
        const ctr = centerOf(node);
        floatText(ctr.x, ctr.y - 46, 'ROOTBOUND', 'info');
        sparks(ctr.x, ctr.y, '#7dd87d', 14);
      }
      await sleep(360);
      break;
    }
    case 'death': {
      render(view);
      const node = creatureNode(ev.side, ev.uid);
      if (node) {
        node.classList.add('dying');
        const ctr = centerOf(node);
        sparks(ctr.x, ctr.y, SUITS[CARDS[ev.cardId].suit].color, 22);
      }
      sfx.death();
      await sleep(480);
      hero.board = hero.board.filter((c) => c.uid !== ev.uid);
      render(view);
      await sleep(120);
      break;
    }
    case 'heroDamage': {
      hero.hp = ev.hp;
      render(view);
      const node = heroNode(ev.side);
      node.classList.remove('hit');
      void node.offsetWidth;
      node.classList.add('hit');
      const ctr = centerOf(node);
      floatText(ctr.x, ctr.y - 34, `-${ev.amount}`);
      sparks(ctr.x, ctr.y, '#ff5a76', 16);
      sfx.hurt();
      await sleep(440);
      break;
    }
    case 'heroHeal': {
      hero.hp = ev.hp;
      render(view);
      if (ev.amount > 0) {
        const ctr = centerOf(heroNode(ev.side));
        floatText(ctr.x, ctr.y - 34, `+${ev.amount}`, 'heal');
        sparks(ctr.x, ctr.y, '#3ddc97', 14);
        sfx.heal();
      }
      await sleep(360);
      break;
    }
    case 'turnStart': {
      view.turn = ev.side;
      view.round = ev.round;
      hero.ember = ev.ember;
      hero.emberMax = ev.emberMax;
      hero.suitsThisTurn = [];
      for (const c of hero.board) { c.ready = !c.bound; c.bound = false; c.justPlayed = false; }
      view.phase = ev.side === 'player' ? 'play' : 'ai';
      render(view);
      if (!SHOT) showBanner(ev.side === 'player' ? `Round ${ev.round}` : `${view.rival.name.split(' ')[0]}'s turn`);
      sfx.turn();
      await sleep(620);
      break;
    }
    case 'turnEnd':
      await sleep(140);
      break;
    case 'gameOver':
      view.phase = 'over';
      view.winner = ev.winner;
      render(view);
      await sleep(500);
      break;
    default:
      break;
  }
}

// ---------- player input ----------
function setMessage(text) {
  ui.message = text;
  $('message').textContent = text;
  $('status').textContent = text;
}

async function doAction(actionFn) {
  if (busy) return;
  busy = true;
  const before = cloneState(state);
  const events = actionFn();
  ui.selectedHand = -1;
  ui.attackerUid = null;
  ui.targeting = null;
  await animateEvents(before, events);
  busy = false;
  render(state);
  maybeGameOver();
}

function onHandClick(index) {
  if (busy || state.phase !== 'play') return;
  const cardId = state.player.hand[index];
  const def = CARDS[cardId];
  if (!canPlay(state, 'player', index)) {
    sfx.error();
    setMessage(def.cost > state.player.ember
      ? `${def.name} costs ${def.cost} ember — you have ${state.player.ember}.`
      : 'Your board is full (5 creatures).');
    return;
  }
  if (def.kind === 'spell' && def.target !== 'none') {
    if (legalTargets(state, 'player', cardId).length === 0) {
      sfx.error();
      setMessage(`${def.name} has no valid target right now.`);
      return;
    }
    ui.targeting = { handIndex: index };
    ui.selectedHand = index;
    ui.attackerUid = null;
    sfx.select();
    setMessage(`Choose a target for ${def.name}.`);
    render(state);
    return;
  }
  doAction(() => playCard(state, 'player', index, null));
}

function onBoardClick(side, uid) {
  if (busy || state.phase !== 'play') return;
  if (ui.targeting) {
    const cardId = state.player.hand[ui.targeting.handIndex];
    const target = legalTargets(state, 'player', cardId)
      .find((t) => t.kind === 'creature' && t.side === side && t.uid === uid);
    if (target) {
      const index = ui.targeting.handIndex;
      doAction(() => playCard(state, 'player', index, target));
    }
    return;
  }
  if (side === 'player') {
    if (canAttack(state, 'player', uid)) {
      ui.attackerUid = ui.attackerUid === uid ? null : uid;
      ui.selectedHand = -1;
      sfx.select();
      const c = state.player.board.find((x) => x.uid === uid);
      setMessage(ui.attackerUid
        ? `${CARDS[c.cardId].name} ready — click an enemy ${attackTargets(state, 'player').some((t) => t.kind === 'hero') ? 'creature or the rival portrait' : 'Guard'} to strike.`
        : 'Attack cancelled.');
      render(state);
    } else {
      const c = state.player.board.find((x) => x.uid === uid);
      if (c) setMessage(c.bound ? `${CARDS[c.cardId].name} is rootbound this turn.` : `${CARDS[c.cardId].name} is still waking up.`);
    }
    return;
  }
  if (ui.attackerUid !== null) {
    const target = { kind: 'creature', side: 'foe', uid };
    const attackerUid = ui.attackerUid;
    doAction(() => attack(state, 'player', attackerUid, target));
  }
}

function onRivalPortraitClick() {
  if (busy || state.phase !== 'play') return;
  if (ui.targeting) {
    const cardId = state.player.hand[ui.targeting.handIndex];
    const target = legalTargets(state, 'player', cardId).find((t) => t.kind === 'hero');
    if (target) {
      const index = ui.targeting.handIndex;
      doAction(() => playCard(state, 'player', index, target));
    }
    return;
  }
  if (ui.attackerUid !== null) {
    if (!attackTargets(state, 'player').some((t) => t.kind === 'hero')) {
      sfx.error();
      setMessage('A Guard blocks the way — strike the Guard first.');
      return;
    }
    const attackerUid = ui.attackerUid;
    doAction(() => attack(state, 'player', attackerUid, { kind: 'hero', side: 'foe' }));
  }
}

async function onEndTurn() {
  if (busy || state.phase !== 'play') return;
  busy = true;
  ui = freshUi();
  let before = cloneState(state);
  let events = endTurn(state, 'player');
  await animateEvents(before, events);
  if (state.phase !== 'over') {
    before = cloneState(state);
    events = runAiTurn(state);
    await animateEvents(before, events);
  }
  busy = false;
  if (state.phase === 'play') {
    setMessage('Your turn — ember refilled, a new card drawn.');
  }
  render(state);
  maybeGameOver();
}

// ---------- screens & flow ----------
function renderRivalSelect() {
  const box = $('rival-select');
  box.innerHTML = '';
  RIVALS.forEach((rival, i) => {
    const locked = i >= unlocked && !SHOT;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `rival-card${locked ? ' locked' : ''}`;
    const stars = starsEarned[i] || 0;
    btn.innerHTML = `
      <div class="portrait">${portraitSvg(rival.portrait)}</div>
      <h3>${rival.name}</h3>
      <div class="rc-title">${rival.title}</div>
      <div class="rc-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
      <div class="rc-meta">♥ ${rival.hp} life · ${rival.deck.length}-card deck</div>
      <div class="rc-taunt">“${rival.taunt}”</div>
      <span class="rc-play">${locked ? 'Win the duel before' : i === 0 ? 'Begin the duel' : 'Challenge'}</span>`;
    btn.addEventListener('click', () => {
      if (locked) { sfx.error(); return; }
      sfx.play();
      startMatch(i);
    });
    box.appendChild(btn);
  });
}

async function startMatch(rivalIndex) {
  $('title-screen').classList.add('hidden');
  $('end-screen').classList.add('hidden');
  state = newDuel(rivalIndex, (SEED * 2654435761 + rivalIndex * 97 + Date.now() % 100000) >>> 0);
  ui = freshUi();
  busy = true;
  const before = cloneState(state);
  const events = startDuel(state);
  render(state);
  await animateEvents(before, events);
  busy = false;
  setMessage('Your turn — click a glowing card to play it.');
  render(state);
}

function maybeGameOver() {
  if (!state || state.phase !== 'over') return;
  const won = state.winner === 'player';
  const stars = starsFor(state);
  if (won) {
    starsEarned[state.rivalIndex] = Math.max(starsEarned[state.rivalIndex] || 0, stars);
    unlocked = Math.max(unlocked, Math.min(RIVALS.length, state.rivalIndex + 2));
    saveProgress();
    sfx.win();
    confettiPetals();
  } else {
    sfx.lose();
  }
  $('end-kicker').textContent = won ? 'THE LANTERNS BOW TO YOU' : 'YOUR LANTERN GUTTERS';
  const title = $('end-title');
  title.textContent = won ? 'Victory!' : 'Defeat';
  title.className = won ? 'win' : 'lose';
  $('end-stars').innerHTML = won
    ? '★'.repeat(stars) + `<span class="dim">${'★'.repeat(3 - stars)}</span>`
    : '<span class="dim">★★★</span>';
  $('end-text').textContent = won
    ? (state.rivalIndex < RIVALS.length - 1
      ? `${state.rival.name} dims their lantern and applauds. The next rival is already lighting theirs…`
      : 'The Moon Gardener sets down her shears. Every lantern at the festival now burns with your colour.')
    : `${state.rival.name} keeps the brighter flame this time. Shuffle, breathe, and duel again — Resonance and Guards turn many a game.`;
  $('end-stats').innerHTML = [
    ['Score', state.score],
    ['Rounds', state.round],
    ['Damage dealt', state.stats.damageDealt],
    ['Resonance', state.stats.resonance],
    ['Life left', Math.max(0, state.player.hp)],
  ].map(([label, value]) => `<div class="stat-chip"><b>${value}</b>${label}</div>`).join('');
  $('end-next').style.display = won && state.rivalIndex < RIVALS.length - 1 ? '' : 'none';
  setTimeout(() => $('end-screen').classList.remove('hidden'), SHOT ? 0 : 650);
}

function confettiPetals() {
  for (let i = 0; i < 46; i += 1) {
    const x = Math.random() * window.innerWidth;
    const y = window.innerHeight * (0.25 + Math.random() * 0.3);
    setTimeout(() => sparks(x, y, ['#ff7eb6', '#ffd94d', '#4fc3e8', '#3ddc97'][i % 4], 10), i * 45);
  }
}

function toTitle() {
  $('end-screen').classList.add('hidden');
  $('help-screen').classList.add('hidden');
  renderRivalSelect();
  $('title-screen').classList.remove('hidden');
}

// ---------- keyboard ----------
function onKey(event) {
  if (!$('title-screen').classList.contains('hidden')) return;
  if (!$('help-screen').classList.contains('hidden')) {
    if (event.key === 'Escape' || event.key === 'Enter') $('help-screen').classList.add('hidden');
    return;
  }
  if (busy || !state || state.phase !== 'play') return;
  const key = event.key;
  if (key >= '1' && key <= '7') {
    const index = Number(key) - 1;
    if (index < state.player.hand.length) {
      ui.focusHand = index;
      sfx.select();
      render(state);
    }
  } else if (key === 'Enter') {
    if (ui.focusHand >= 0) onHandClick(ui.focusHand);
  } else if (key === ' ') {
    event.preventDefault();
    onEndTurn();
  } else if (key === 'Escape') {
    ui = freshUi();
    setMessage('Selection cleared.');
    render(state);
  } else if (key === 'Tab') {
    event.preventDefault();
    const ready = state.player.board.filter((c) => canAttack(state, 'player', c.uid));
    if (ready.length === 0) { setMessage('No creature can attack yet.'); return; }
    const idx = ready.findIndex((c) => c.uid === ui.attackerUid);
    const next = ready[(idx + 1) % ready.length];
    ui.attackerUid = next.uid;
    sfx.select();
    setMessage(`${CARDS[next.cardId].name} ready — click a target, or press Tab for the next attacker.`);
    render(state);
  } else if (key === 'h' || key === 'H') {
    $('help-screen').classList.remove('hidden');
  }
}

// ---------- boot ----------
function boot() {
  seedPetals();
  $('end-turn').addEventListener('click', onEndTurn);
  $('rival-portrait').addEventListener('click', onRivalPortraitClick);
  $('hint-btn').addEventListener('click', () => $('help-screen').classList.remove('hidden'));
  $('help-close').addEventListener('click', () => $('help-screen').classList.add('hidden'));
  $('sound-btn').addEventListener('click', () => {
    const on = setSoundEnabled(!soundEnabled());
    $('sound-btn').textContent = on ? 'Sound on' : 'Sound off';
    if (on) sfx.select();
  });
  $('end-again').addEventListener('click', () => startMatch(state.rivalIndex));
  $('end-next').addEventListener('click', () => startMatch(Math.min(RIVALS.length - 1, state.rivalIndex + 1)));
  $('end-menu').addEventListener('click', toTitle);
  document.addEventListener('keydown', onKey);

  if (SHOT) {
    document.body.classList.add('shot');
    const staged = stageShot(SHOT, SEED);
    state = staged.state;
    ui = freshUi();
    ui.message = staged.message;
    if (staged.screen === 'title') {
      render(state);
      renderRivalSelect();
      $('title-screen').classList.remove('hidden');
    } else {
      $('title-screen').classList.add('hidden');
      if (staged.selectedHand !== undefined) ui.selectedHand = staged.selectedHand;
      if (staged.attackerUid) ui.attackerUid = staged.attackerUid;
      render(state);
      if (staged.screen === 'over') maybeGameOver();
    }
    document.title = `Moonpetal shot ${SHOT}`;
    return;
  }

  // A lively table behind the title screen.
  state = stageShot('cover', SEED).state;
  ui = freshUi();
  ui.message = 'Choose your rival to begin.';
  render(state);
  renderRivalSelect();
  $('title-screen').classList.remove('hidden');
}

boot();
