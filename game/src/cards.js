// Moonpetal card catalogue: suits, creature and spell definitions, rival decks.
// Every card is original to this game. A suit is told apart by colour AND shape:
// petal = pink flower, tide = blue wave, ember = orange flame, stone = grey peak,
// star = gold four-point star. Costs, attack and health are printed on the card face.

export const SUITS = {
  petal: { name: 'Petal', color: '#ff7eb6', deep: '#b83a6e', glow: 'rgba(255,126,182,.55)' },
  tide: { name: 'Tide', color: '#4fc3e8', deep: '#1d6f96', glow: 'rgba(79,195,232,.55)' },
  ember: { name: 'Ember', color: '#ff9a3d', deep: '#b84e12', glow: 'rgba(255,154,61,.55)' },
  stone: { name: 'Stone', color: '#b8c4ce', deep: '#5d6d7a', glow: 'rgba(184,196,206,.5)' },
  star: { name: 'Star', color: '#ffd94d', deep: '#b8860b', glow: 'rgba(255,217,77,.55)' },
};

export const KEYWORDS = {
  guard: 'Guard — enemies must attack this first.',
  swift: 'Swift — can attack the turn it is played.',
  bloom: 'Bloom — heal your hero for 3 when played.',
  spark: 'Spark — burn the rival hero for 2 when played.',
  ward: 'Ward — ignore the first damage this takes.',
  thorns: 'Thorns — attackers take 1 damage back.',
  draw: 'Insight — draw a card when played.',
};

// kind: 'creature' | 'spell'. Spells carry an `effect` and a `target` mode:
// 'none' | 'enemyCreature' | 'anyCreature' | 'anyHeroOrCreature'.
export const CARDS = {
  // ---- Petal: healing, growth, gentle guards ----
  petalSprite: {
    name: 'Petal Sprite', suit: 'petal', kind: 'creature', cost: 1, atk: 1, hp: 2,
    keywords: ['bloom'], art: 'flower', text: 'Bloom. A laugh like falling blossom.',
  },
  thornHare: {
    name: 'Thorn Hare', suit: 'petal', kind: 'creature', cost: 2, atk: 2, hp: 3,
    keywords: ['thorns'], art: 'hare', text: 'Thorns. It dares you to grab it.',
  },
  blossomGuard: {
    name: 'Blossom Guard', suit: 'petal', kind: 'creature', cost: 3, atk: 2, hp: 5,
    keywords: ['guard'], art: 'tree', text: 'Guard. Roots deep, petals high.',
  },
  moonMoth: {
    name: 'Moon Moth', suit: 'petal', kind: 'creature', cost: 3, atk: 3, hp: 3,
    keywords: ['swift'], art: 'moth', text: 'Swift. It follows only paper moons.',
  },
  gardenElder: {
    name: 'Garden Elder', suit: 'petal', kind: 'creature', cost: 5, atk: 4, hp: 6,
    keywords: ['bloom', 'guard'], art: 'elder', text: 'Bloom, Guard. The garden remembers.',
  },
  petalStorm: {
    name: 'Petal Storm', suit: 'petal', kind: 'spell', cost: 3, effect: 'storm', amount: 2,
    target: 'none', art: 'storm', text: 'Deal 2 damage to every rival creature.',
  },

  // ---- Tide: card draw, tempo, wards ----
  rippleImp: {
    name: 'Ripple Imp', suit: 'tide', kind: 'creature', cost: 1, atk: 2, hp: 1,
    keywords: ['swift'], art: 'wave', text: 'Swift. Gone before the splash.',
  },
  lanternKoi: {
    name: 'Lantern Koi', suit: 'tide', kind: 'creature', cost: 2, atk: 1, hp: 3,
    keywords: ['draw'], art: 'koi', text: 'Insight. It swims toward answers.',
  },
  mistCrane: {
    name: 'Mist Crane', suit: 'tide', kind: 'creature', cost: 3, atk: 3, hp: 4,
    keywords: ['ward'], art: 'crane', text: 'Ward. Mist is a kind of armour.',
  },
  tideSerpent: {
    name: 'Tide Serpent', suit: 'tide', kind: 'creature', cost: 4, atk: 4, hp: 4,
    keywords: ['swift'], art: 'serpent', text: 'Swift. The river arrives all at once.',
  },
  deepLantern: {
    name: 'Deep Lantern', suit: 'tide', kind: 'creature', cost: 5, atk: 3, hp: 7,
    keywords: ['guard', 'draw'], art: 'lantern', text: 'Guard, Insight. Light from below.',
  },
  secondDawn: {
    name: 'Second Dawn', suit: 'tide', kind: 'spell', cost: 2, effect: 'dawn', amount: 2,
    target: 'none', art: 'dawn', text: 'Draw 2 cards and heal your hero for 2.',
  },

  // ---- Ember: aggression and burn ----
  cinderFox: {
    name: 'Cinder Fox', suit: 'ember', kind: 'creature', cost: 1, atk: 2, hp: 1,
    keywords: ['spark'], art: 'fox', text: 'Spark. Its tail writes in ash.',
  },
  coalGoblin: {
    name: 'Coal Goblin', suit: 'ember', kind: 'creature', cost: 2, atk: 3, hp: 2,
    keywords: [], art: 'goblin', text: 'It counts embers, never coins.',
  },
  ashDancer: {
    name: 'Ash Dancer', suit: 'ember', kind: 'creature', cost: 3, atk: 4, hp: 2,
    keywords: ['swift'], art: 'dancer', text: 'Swift. Every step a small fire.',
  },
  forgeBoar: {
    name: 'Forge Boar', suit: 'ember', kind: 'creature', cost: 4, atk: 5, hp: 3,
    keywords: ['spark'], art: 'boar', text: 'Spark. The forge door is open.',
  },
  phoenixChick: {
    name: 'Phoenix Chick', suit: 'ember', kind: 'creature', cost: 5, atk: 5, hp: 4,
    keywords: ['swift', 'spark'], art: 'phoenix', text: 'Swift, Spark. Small sun, loud opinions.',
  },
  fallingStar: {
    name: 'Falling Star', suit: 'ember', kind: 'spell', cost: 3, effect: 'bolt', amount: 4,
    target: 'anyHeroOrCreature', art: 'comet', text: 'Deal 4 damage to a creature or hero.',
  },

  // ---- Stone: walls and weight ----
  pebblePup: {
    name: 'Pebble Pup', suit: 'stone', kind: 'creature', cost: 1, atk: 1, hp: 3,
    keywords: ['guard'], art: 'pup', text: 'Guard. Loyal as a doorstep.',
  },
  slateTurtle: {
    name: 'Slate Turtle', suit: 'stone', kind: 'creature', cost: 2, atk: 1, hp: 5,
    keywords: ['guard'], art: 'turtle', text: 'Guard. It has never hurried. Ever.',
  },
  cliffRam: {
    name: 'Cliff Ram', suit: 'stone', kind: 'creature', cost: 3, atk: 3, hp: 4,
    keywords: ['thorns'], art: 'ram', text: 'Thorns. The cliff pushes back.',
  },
  bellGolem: {
    name: 'Bell Golem', suit: 'stone', kind: 'creature', cost: 4, atk: 3, hp: 6,
    keywords: ['guard', 'thorns'], art: 'golem', text: 'Guard, Thorns. It tolls when struck.',
  },
  mountainElder: {
    name: 'Mountain Elder', suit: 'stone', kind: 'creature', cost: 6, atk: 6, hp: 7,
    keywords: ['guard'], art: 'mountain', text: 'Guard. The festival happens around it.',
  },
  rootbind: {
    name: 'Rootbind', suit: 'stone', kind: 'spell', cost: 2, effect: 'bind', amount: 0,
    target: 'enemyCreature', art: 'roots', text: 'A rival creature cannot attack next turn. Draw a card.',
  },

  // ---- Star: rare, bright, decisive ----
  starWisp: {
    name: 'Star Wisp', suit: 'star', kind: 'creature', cost: 2, atk: 2, hp: 2,
    keywords: ['ward'], art: 'wisp', text: 'Ward. A candle the sky forgot.',
  },
  cometRider: {
    name: 'Comet Rider', suit: 'star', kind: 'creature', cost: 4, atk: 4, hp: 3,
    keywords: ['swift', 'ward'], art: 'rider', text: 'Swift, Ward. Late, but shining.',
  },
  moonGardener: {
    name: 'The Moon Gardener', suit: 'star', kind: 'creature', cost: 7, atk: 7, hp: 7,
    keywords: ['bloom', 'spark'], art: 'gardener', text: 'Bloom, Spark. She prunes the dark.',
  },
  novaBloom: {
    name: 'Nova Bloom', suit: 'star', kind: 'spell', cost: 4, effect: 'nova', amount: 3,
    target: 'none', art: 'nova', text: 'Deal 3 damage to the rival hero and heal yours for 3.',
  },
};

export const PLAYER_DECK = [
  'petalSprite', 'petalSprite', 'rippleImp', 'cinderFox', 'pebblePup',
  'thornHare', 'lanternKoi', 'coalGoblin', 'slateTurtle', 'starWisp',
  'blossomGuard', 'moonMoth', 'mistCrane', 'ashDancer', 'cliffRam',
  'petalStorm', 'secondDawn', 'fallingStar', 'rootbind',
  'tideSerpent', 'forgeBoar', 'bellGolem', 'cometRider',
  'gardenElder', 'deepLantern', 'phoenixChick', 'mountainElder',
  'novaBloom', 'moonGardener',
];

export const RIVALS = [
  {
    id: 'pip',
    name: 'Pip the Kite-Mender',
    title: 'First rival of the festival',
    hp: 20,
    portrait: 'pip',
    taunt: 'Mind the string, lantern-bearer!',
    deck: [
      'petalSprite', 'rippleImp', 'pebblePup', 'cinderFox', 'thornHare',
      'lanternKoi', 'coalGoblin', 'slateTurtle', 'moonMoth', 'mistCrane',
      'blossomGuard', 'ashDancer', 'secondDawn', 'cliffRam', 'tideSerpent',
      'bellGolem', 'petalStorm', 'gardenElder', 'forgeBoar', 'deepLantern',
    ],
    skill: 0.55,
  },
  {
    id: 'vesper',
    name: 'Madame Vesper',
    title: 'Keeper of the Ninth Lantern',
    hp: 26,
    portrait: 'vesper',
    taunt: 'Nine lanterns lit. Yours is next.',
    deck: [
      'cinderFox', 'rippleImp', 'starWisp', 'thornHare', 'lanternKoi',
      'coalGoblin', 'slateTurtle', 'moonMoth', 'ashDancer', 'mistCrane',
      'fallingStar', 'cliffRam', 'tideSerpent', 'forgeBoar', 'cometRider',
      'petalStorm', 'bellGolem', 'phoenixChick', 'deepLantern', 'novaBloom',
      'gardenElder', 'mountainElder',
    ],
    skill: 0.8,
  },
  {
    id: 'gardener',
    name: 'The Moon Gardener',
    title: 'Final rival — she prunes the dark',
    hp: 32,
    portrait: 'gardener',
    taunt: 'Come. The moon is almost ripe.',
    deck: [
      'starWisp', 'cinderFox', 'thornHare', 'lanternKoi', 'coalGoblin',
      'moonMoth', 'ashDancer', 'mistCrane', 'fallingStar', 'cliffRam',
      'tideSerpent', 'forgeBoar', 'cometRider', 'petalStorm', 'bellGolem',
      'phoenixChick', 'gardenElder', 'deepLantern', 'novaBloom',
      'mountainElder', 'moonGardener', 'secondDawn',
    ],
    skill: 1,
  },
];

export function cardDef(id) {
  return CARDS[id];
}

export function suitOf(id) {
  return CARDS[id].suit;
}
