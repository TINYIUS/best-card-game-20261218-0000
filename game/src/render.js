// Moonpetal renderer: builds the table DOM from engine state.
// Cards are layered CSS + inline SVG art (one motif per card), so every value,
// cost and suit stays crisp and readable even at thumbnail size.

import { CARDS, SUITS, KEYWORDS } from './cards.js';

export function suitIcon(suit, size) {
  const s = size || 18;
  const paths = {
    petal: '<path d="M12 2 C14 6 14 9 12 12 C10 9 10 6 12 2 Z M22 12 C18 14 15 14 12 12 C15 10 18 10 22 12 Z M12 22 C10 18 10 15 12 12 C14 15 14 18 12 22 Z M2 12 C6 10 9 10 12 12 C9 14 6 14 2 12 Z"/><circle cx="12" cy="12" r="2.4"/>',
    tide: '<path d="M2 9 C5 5 8 5 11 9 C14 13 17 13 22 8 L22 12 C17 17 14 17 11 13 C8 9 5 9 2 13 Z M2 16 C5 12 8 12 11 16 C14 20 17 20 22 15 L22 19 C17 24 14 24 11 20 C8 16 5 16 2 20 Z"/>',
    ember: '<path d="M12 1 C13 6 18 8 18 14 A6 6 0 1 1 6 14 C6 10 8 8 9.5 5 C10.5 8 11.5 9 12.5 9.5 C12 6.5 12 3.5 12 1 Z"/>',
    stone: '<path d="M2 20 L9 6 L13 12 L16 8 L22 20 Z M9 6 L11 10 L9.5 12 L7.5 10 Z"/>',
    star: '<path d="M12 1 L14.5 9.5 L23 12 L14.5 14.5 L12 23 L9.5 14.5 L1 12 L9.5 9.5 Z"/>',
  };
  return `<svg class="suit-icon" width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${paths[suit]}</svg>`;
}

// One original SVG motif per card art key, drawn over a suit-gradient sky.
const ART = {
  flower: '<circle cx="60" cy="34" r="9"/><circle cx="42" cy="46" r="9"/><circle cx="78" cy="46" r="9"/><circle cx="48" cy="64" r="9"/><circle cx="72" cy="64" r="9"/><circle cx="60" cy="50" r="8" class="art-core"/><path d="M60 72 C58 84 58 92 60 100" class="art-line"/>',
  hare: '<ellipse cx="60" cy="68" rx="26" ry="18"/><circle cx="84" cy="52" r="13"/><path d="M78 42 C72 22 74 10 80 4 C86 14 86 30 84 42 Z M90 42 C90 22 94 12 100 8 C104 20 100 34 94 44 Z"/><circle cx="88" cy="50" r="2.6" class="art-eye"/><path d="M38 62 L22 52 M40 74 L24 76" class="art-line"/>',
  tree: '<path d="M56 100 L58 62 L62 62 L64 100 Z"/><circle cx="60" cy="38" r="26"/><circle cx="38" cy="52" r="16"/><circle cx="82" cy="52" r="16"/><circle cx="50" cy="30" r="4" class="art-core"/><circle cx="72" cy="44" r="4" class="art-core"/><circle cx="60" cy="56" r="4" class="art-core"/>',
  moth: '<path d="M58 46 C36 22 14 24 12 40 C10 56 34 62 56 56 Z M62 46 C84 22 106 24 108 40 C110 56 86 62 64 56 Z M58 62 C40 62 26 74 30 86 C34 96 52 88 58 74 Z M62 62 C80 62 94 74 90 86 C86 96 68 88 62 74 Z"/><ellipse cx="60" cy="58" rx="5" ry="20"/><circle cx="60" cy="36" r="6"/><path d="M56 32 C48 20 42 16 34 14 M64 32 C72 20 78 16 86 14" class="art-line"/>',
  elder: '<circle cx="60" cy="30" r="15"/><path d="M44 100 C44 68 50 52 60 52 C70 52 76 68 76 100 Z"/><path d="M48 44 C50 62 54 72 60 76 C66 72 70 62 72 44 C66 52 54 52 48 44 Z" class="art-core"/><path d="M84 100 L84 40" class="art-line"/><circle cx="84" cy="34" r="7"/>',
  storm: '<path d="M20 30 C40 18 80 18 100 30 C84 36 84 46 98 52 C76 62 44 62 22 52 C36 46 36 36 20 30 Z"/><circle cx="40" cy="76" r="6"/><circle cx="66" cy="86" r="7"/><circle cx="90" cy="72" r="5"/><circle cx="54" cy="66" r="4" class="art-core"/>',
  wave: '<path d="M6 78 C26 40 52 30 74 44 C92 55 90 78 74 80 C62 82 58 68 68 62 C58 52 40 58 34 78 C28 94 12 94 6 78 Z"/><circle cx="96" cy="30" r="5"/><circle cx="106" cy="44" r="4"/><circle cx="88" cy="18" r="3.4"/>',
  koi: '<path d="M18 62 C40 38 76 34 98 54 C104 60 104 66 98 72 C76 92 40 88 18 62 Z"/><path d="M18 62 L4 44 C12 62 12 70 4 86 Z"/><circle cx="86" cy="58" r="3.4" class="art-eye"/><path d="M52 48 C60 58 60 70 52 80 M70 44 C78 56 78 72 70 84" class="art-line"/><circle cx="60" cy="26" r="4"/><circle cx="76" cy="18" r="3"/>',
  crane: '<path d="M30 84 C44 62 66 52 92 54 L108 46 L94 62 C96 76 84 88 64 90 C48 92 34 92 30 84 Z"/><path d="M88 56 C92 40 98 30 106 24" class="art-line"/><circle cx="108" cy="22" r="6"/><path d="M112 22 L124 26 L112 30 Z"/><path d="M52 90 L48 104 M66 90 L66 104" class="art-line"/><path d="M40 70 C56 60 74 58 88 64" class="art-line"/>',
  serpent: '<path d="M14 84 C34 84 34 62 54 62 C74 62 74 40 92 34 L104 20 L108 38 C96 46 88 52 86 64 C84 80 68 84 54 78 C40 72 30 92 14 84 Z"/><circle cx="98" cy="30" r="3" class="art-eye"/><path d="M104 20 L96 8 M108 38 L118 30" class="art-line"/>',
  lantern: '<path d="M44 18 L76 18 L84 34 L84 78 L76 94 L44 94 L36 78 L36 34 Z"/><path d="M36 44 L84 44 M36 68 L84 68 M52 18 L52 94 M68 18 L68 94" class="art-line"/><circle cx="60" cy="56" r="10" class="art-core"/><path d="M60 94 L60 104 M52 104 L68 104" class="art-line"/>',
  dawn: '<circle cx="60" cy="66" r="22"/><path d="M14 92 L106 92 M26 80 L94 80" class="art-line"/><path d="M60 22 L60 34 M28 34 L36 44 M92 34 L84 44 M16 58 L28 62 M104 58 L92 62" class="art-line"/>',
  fox: '<path d="M34 30 L50 46 L70 46 L86 30 L88 62 C88 82 74 94 60 94 C46 94 32 82 32 62 Z"/><path d="M34 30 L44 52 L32 56 Z M86 30 L76 52 L88 56 Z" class="art-core"/><circle cx="48" cy="62" r="3.4" class="art-eye"/><circle cx="72" cy="62" r="3.4" class="art-eye"/><path d="M54 80 L66 80 L60 88 Z" class="art-eye"/>',
  goblin: '<circle cx="60" cy="56" r="26"/><path d="M36 48 L12 36 L30 62 Z M84 48 L108 36 L90 62 Z"/><circle cx="49" cy="52" r="4" class="art-eye"/><circle cx="71" cy="52" r="4" class="art-eye"/><path d="M46 72 C54 78 66 78 74 72 L70 80 L64 74 L58 80 L52 74 Z" class="art-eye"/>',
  dancer: '<circle cx="62" cy="20" r="9"/><path d="M62 30 C54 48 44 58 28 64 C44 70 52 80 50 98 C62 86 78 84 92 92 C82 76 84 58 96 44 C80 48 68 42 62 30 Z"/><path d="M30 30 C40 22 52 20 60 26" class="art-line"/>',
  boar: '<ellipse cx="58" cy="62" rx="36" ry="26"/><circle cx="92" cy="56" r="17"/><ellipse cx="104" cy="62" rx="8" ry="10" class="art-core"/><path d="M96 76 C90 84 84 86 78 84 C86 78 90 72 92 66 Z"/><circle cx="88" cy="48" r="3.2" class="art-eye"/><path d="M36 84 L34 100 M74 84 L76 100" class="art-line"/>',
  phoenix: '<path d="M60 84 C44 66 40 44 52 26 C54 40 60 46 66 44 C62 32 68 18 80 10 C78 28 86 40 96 46 C84 50 80 62 84 76 C74 68 66 74 60 84 Z"/><circle cx="76" cy="34" r="3" class="art-eye"/><path d="M44 88 C52 96 68 96 76 88" class="art-line"/>',
  comet: '<circle cx="84" cy="30" r="13"/><path d="M74 40 L22 88 L44 84 L30 96 L62 66 L52 78 L80 46 Z"/><circle cx="84" cy="30" r="6" class="art-core"/>',
  pup: '<circle cx="60" cy="58" r="27"/><path d="M38 42 C28 30 24 18 30 10 C40 16 46 28 46 40 Z M82 42 C92 30 96 18 90 10 C80 16 74 28 74 40 Z"/><circle cx="49" cy="54" r="3.6" class="art-eye"/><circle cx="71" cy="54" r="3.6" class="art-eye"/><ellipse cx="60" cy="70" rx="7" ry="5" class="art-eye"/>',
  turtle: '<path d="M22 78 C22 48 40 32 60 32 C80 32 98 48 98 78 Z"/><path d="M38 78 C38 56 48 44 60 44 C72 44 82 56 82 78 M22 64 L98 64" class="art-line"/><circle cx="104" cy="66" r="9"/><circle cx="106" cy="63" r="2.4" class="art-eye"/><path d="M34 84 L30 96 M84 84 L88 96" class="art-line"/>',
  ram: '<circle cx="60" cy="60" r="24"/><path d="M40 46 C22 44 14 28 24 18 C34 8 50 16 48 30 C46 40 36 42 32 34 M80 46 C98 44 106 28 96 18 C86 8 70 16 72 30 C74 40 84 42 88 34" class="art-line"/><circle cx="50" cy="56" r="3.6" class="art-eye"/><circle cx="70" cy="56" r="3.6" class="art-eye"/><path d="M52 76 C56 80 64 80 68 76" class="art-line"/>',
  golem: '<path d="M36 34 L84 34 L92 100 L28 100 Z"/><circle cx="60" cy="22" r="10"/><path d="M28 58 L92 58 M44 34 L44 100 M76 34 L76 100" class="art-line"/><circle cx="60" cy="72" r="9" class="art-core"/><circle cx="50" cy="46" r="3.4" class="art-eye"/><circle cx="70" cy="46" r="3.4" class="art-eye"/>',
  mountain: '<path d="M6 100 L44 30 L62 62 L76 42 L114 100 Z"/><path d="M44 30 L52 46 L44 52 L36 46 Z" class="art-core"/><circle cx="94" cy="22" r="9"/>',
  roots: '<path d="M60 8 L60 44 M60 44 C44 52 34 68 30 96 M60 44 C60 64 58 82 52 100 M60 44 C76 52 86 68 90 96 M44 60 C34 64 26 74 22 88 M76 60 C86 64 94 74 98 88" class="art-line"/><circle cx="60" cy="44" r="7"/>',
  wisp: '<path d="M60 10 C72 30 84 42 84 62 A24 24 0 1 1 36 62 C36 42 48 30 60 10 Z"/><circle cx="51" cy="60" r="3.6" class="art-eye"/><circle cx="69" cy="60" r="3.6" class="art-eye"/><path d="M52 76 C57 80 63 80 68 76" class="art-line"/>',
  rider: '<path d="M24 84 C40 52 70 36 100 38 L88 52 C96 54 102 62 102 72 C84 62 58 66 42 88 Z"/><circle cx="66" cy="34" r="8"/><path d="M62 42 L54 62 M70 44 L84 56" class="art-line"/><circle cx="98" cy="44" r="2.8" class="art-eye"/>',
  gardener: '<circle cx="60" cy="26" r="14"/><path d="M38 100 C40 64 48 48 60 48 C72 48 80 64 82 100 Z"/><path d="M84 100 C84 72 88 54 96 42" class="art-line"/><circle cx="98" cy="36" r="8"/><path d="M24 34 C30 26 40 24 46 30 C40 38 30 40 24 34 Z"/>',
  nova: '<path d="M60 6 L67 44 L106 30 L76 56 L112 66 L74 72 L96 102 L64 80 L54 112 L48 76 L14 94 L40 64 L6 52 L44 46 L26 14 L52 40 Z"/><circle cx="60" cy="60" r="11" class="art-core"/>',
};

export function cardArt(def) {
  const suit = SUITS[def.suit];
  return `<svg class="card-art-svg" viewBox="0 0 120 112" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="g-${def.art}-${def.suit}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${suit.color}" stop-opacity=".85"/>
      <stop offset="1" stop-color="${suit.deep}" stop-opacity=".95"/>
    </linearGradient></defs>
    <rect width="120" height="112" fill="url(#g-${def.art}-${def.suit})"/>
    <circle cx="98" cy="18" r="11" fill="#fff7dd" opacity=".9"/>
    <path d="M0 96 C30 84 60 104 120 90 L120 112 L0 112 Z" fill="#1d1430" opacity=".45"/>
    <g fill="#fff8ec" opacity=".96">${ART[def.art] || ART.flower}</g>
  </svg>`;
}

export function portraitSvg(kind) {
  const faces = {
    player: { skin: '#ffd9b8', hair: '#3a2a5e', cloth: '#ff7eb6', extra: '<circle cx="86" cy="30" r="9" fill="#ffd94d"/><path d="M86 14 L88 22 L96 24 L88 27 L86 35 L84 27 L76 24 L84 22 Z" fill="#fff3c4"/>' },
    pip: { skin: '#f2c79b', hair: '#7a4a21', cloth: '#4fc3e8', extra: '<path d="M78 8 L104 30 L78 52 L52 30 Z" fill="#ff9a3d" opacity=".9"/><path d="M78 52 C72 66 76 76 70 88" stroke="#fff" fill="none" stroke-width="2"/>' },
    vesper: { skin: '#e8c39e', hair: '#241436', cloth: '#7b4fd0', extra: '<path d="M88 18 L92 30 L104 32 L92 36 L88 48 L84 36 L72 32 L84 30 Z" fill="#ffd94d"/><circle cx="30" cy="26" r="5" fill="#ffd94d"/>' },
    gardener: { skin: '#d9b48f', hair: '#e8e4da', cloth: '#3f7d5a', extra: '<path d="M92 12 A16 16 0 1 0 92 44 A12 12 0 1 1 92 12 Z" fill="#fff3c4"/><circle cx="28" cy="30" r="6" fill="#ff7eb6"/>' },
  };
  const f = faces[kind] || faces.player;
  return `<svg viewBox="0 0 120 120" class="portrait-svg" aria-hidden="true">
    <rect width="120" height="120" fill="#2a1c4a"/>
    <circle cx="60" cy="58" r="46" fill="#3d2a66"/>
    ${f.extra}
    <path d="M28 120 C30 92 44 82 60 82 C76 82 90 92 92 120 Z" fill="${f.cloth}"/>
    <circle cx="60" cy="56" r="24" fill="${f.skin}"/>
    <path d="M36 54 C34 30 46 20 60 20 C74 20 86 30 84 54 C78 38 70 34 60 34 C50 34 42 38 36 54 Z" fill="${f.hair}"/>
    <circle cx="51" cy="57" r="3" fill="#2a1c3a"/><circle cx="69" cy="57" r="3" fill="#2a1c3a"/>
    <path d="M53 69 C57 73 63 73 67 69" stroke="#8a4b3a" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <circle cx="43" cy="65" r="4.5" fill="#ff9eb8" opacity=".65"/><circle cx="77" cy="65" r="4.5" fill="#ff9eb8" opacity=".65"/>
  </svg>`;
}

function keywordChips(def) {
  return (def.keywords || []).map((k) => `<span class="kw kw-${k}" title="${KEYWORDS[k]}">${k[0].toUpperCase()}${k.slice(1)}</span>`).join('');
}

// A full card face, used in hand and (smaller) on the board.
export function cardFace(cardId, opts) {
  const o = opts || {};
  const def = CARDS[cardId];
  const suit = SUITS[def.suit];
  const atk = o.atk !== undefined ? o.atk : def.atk;
  const hp = o.hp !== undefined ? o.hp : def.hp;
  const hurt = o.maxHp !== undefined && hp < o.maxHp;
  const stats = def.kind === 'creature'
    ? `<span class="stat atk" title="Attack">${atk}</span><span class="stat hp${hurt ? ' hurt' : ''}" title="Health">${hp}</span>`
    : '<span class="stat spell-tag">SPELL</span>';
  return `
    <div class="card-top">
      <span class="cost" title="Ember cost">${def.cost}</span>
      <span class="card-name">${def.name}</span>
      <span class="card-suit" style="color:${suit.color}" title="${suit.name} suit">${suitIcon(def.suit, 17)}</span>
    </div>
    <div class="card-art">${cardArt(def)}</div>
    <div class="card-mid"><span class="suit-name" style="color:${suit.color}">${suitIcon(def.suit, 12)} ${suit.name}</span>${keywordChips(def)}</div>
    <p class="card-text">${def.text}</p>
    <div class="card-stats">${stats}</div>`;
}

export function cardBack() {
  return `<div class="card-back-inner">
    <svg viewBox="0 0 120 168" aria-hidden="true">
      <rect width="120" height="168" fill="#33215e"/>
      <circle cx="60" cy="74" r="34" fill="none" stroke="#ffd94d" stroke-width="2.5"/>
      <path d="M74 52 A26 26 0 1 0 74 96 A20 20 0 1 1 74 52 Z" fill="#fff3c4"/>
      <path d="M60 118 C52 130 44 134 34 134 C42 124 50 120 60 118 C70 120 78 124 86 134 C76 134 68 130 60 118 Z" fill="#ff7eb6"/>
    </svg>
  </div>`;
}

export function emberPips(ember, emberMax) {
  let html = '';
  for (let i = 0; i < Math.max(emberMax, 1); i += 1) {
    html += `<span class="pip${i < ember ? ' lit' : ''}"></span>`;
  }
  return `<span class="ember-label">${ember}/${emberMax}</span>${html}`;
}

export function el(html, className) {
  const node = document.createElement('div');
  if (className) node.className = className;
  node.innerHTML = html;
  return node;
}
