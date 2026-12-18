// card-data.js — the four suits, the card pool, and the rival ladder.
// Every suit is told apart by colour AND shape, never by text alone.

export const SUITS = {
  ember: { name: 'Ember', glyph: '▲', colour: '#e2483d', creed: 'Strike first. Spark damage on entry, Swift attackers.' },
  tide:  { name: 'Tide',  glyph: '●', colour: '#2e9be6', creed: 'Read and counter. Ward shields, freezing Hexes.' },
  thorn: { name: 'Thorn', glyph: '◆', colour: '#37b24d', creed: 'Grow and endure. Bloom growth, Drain healing.' },
  star:  { name: 'Star',  glyph: '★', colour: '#f5a623', creed: 'Gild and combo. Cheap cantrips, Cascade fuel.' },
};
export const SUIT_ORDER = ['ember', 'tide', 'thorn', 'star'];

// kind: 'ally' (board creature, power/guard) or 'spell' (one-shot).
// keywords: swift = attacks at once · ward = blocks one hit · bulwark = must
// be attacked first · drain = heals you · bloom = +1/+1 each of your turns.
export const CARD_POOL = [
  // Ember — aggression
  { id: 'cinder-imp',    name: 'Cinder Imp',      suit: 'ember', kind: 'ally',  cost: 1, power: 2, guard: 1, art: '👺', keywords: ['swift'],   text: 'Attacks at once.' },
  { id: 'ash-duelist',   name: 'Ash Duelist',     suit: 'ember', kind: 'ally',  cost: 2, power: 3, guard: 2, art: '🤺', keywords: [],          text: 'A fair fight is a wasted one.' },
  { id: 'magma-brute',   name: 'Magma Brute',     suit: 'ember', kind: 'ally',  cost: 4, power: 5, guard: 4, art: '🌋', keywords: [],          text: 'The floor remembers every step.' },
  { id: 'phoenix-herald',name: 'Phoenix Herald',  suit: 'ember', kind: 'ally',  cost: 5, power: 5, guard: 5, art: '🦅', keywords: ['swift'],   text: 'Dawn, delivered fast.' },
  { id: 'spark-lance',   name: 'Spark Lance',     suit: 'ember', kind: 'spell', cost: 1, art: '⚡', effect: 'spark2', text: 'Deal <b>2 damage</b> to the rival.' },
  { id: 'gilded-eruption',name:'Gilded Eruption', suit: 'ember', kind: 'spell', cost: 3, art: '💥', effect: 'spark4', text: 'Deal <b>4 damage</b> to the rival.' },
  // Tide — control
  { id: 'pearl-warden',  name: 'Pearl Warden',    suit: 'tide',  kind: 'ally',  cost: 2, power: 2, guard: 4, art: '🦪', keywords: ['bulwark'], text: 'Foes attack this first.' },
  { id: 'mist-oracle',   name: 'Mist Oracle',     suit: 'tide',  kind: 'ally',  cost: 3, power: 3, guard: 3, art: '🔮', keywords: ['ward'],    text: 'Blocks the first hit.' },
  { id: 'abyss-leviathan',name:'Abyss Leviathan', suit: 'tide',  kind: 'ally',  cost: 6, power: 7, guard: 7, art: '🐋', keywords: ['bulwark'], text: 'The deep, standing guard.' },
  { id: 'frost-hex',     name: 'Frost Hex',       suit: 'tide',  kind: 'spell', cost: 2, art: '❄️', effect: 'freeze', text: '<b>Freeze</b> strongest foe: skips next attack.' },
  { id: 'second-sight',  name: 'Second Sight',    suit: 'tide',  kind: 'spell', cost: 2, art: '👁️', effect: 'draw2',  text: '<b>Draw 2 cards.</b> The Tide shows its hand.' },
  // Thorn — growth
  { id: 'briar-sprite',  name: 'Briar Sprite',    suit: 'thorn', kind: 'ally',  cost: 1, power: 1, guard: 2, art: '🧚', keywords: ['bloom'],   text: '+1/+1 each your turn.' },
  { id: 'moss-golem',    name: 'Moss Golem',      suit: 'thorn', kind: 'ally',  cost: 3, power: 3, guard: 5, art: '🗿', keywords: ['bulwark'], text: 'Older than the Court.' },
  { id: 'vampire-orchid',name: 'Vampire Orchid',  suit: 'thorn', kind: 'ally',  cost: 4, power: 4, guard: 4, art: '🌺', keywords: ['drain'],   text: 'Damage heals you.' },
  { id: 'elder-treant',  name: 'Elder Treant',    suit: 'thorn', kind: 'ally',  cost: 6, power: 6, guard: 8, art: '🌳', keywords: ['bloom'],   text: 'It only gets taller.' },
  { id: 'verdant-mend',  name: 'Verdant Mend',    suit: 'thorn', kind: 'spell', cost: 2, art: '🍃', effect: 'mend',   text: '<b>Heal 5</b> and gain <b>+3 shield</b>.' },
  // Star — combos
  { id: 'gilded-page',   name: 'Gilded Page',     suit: 'star',  kind: 'ally',  cost: 1, power: 1, guard: 1, art: '📜', keywords: [],          text: 'On entry: <b>draw a card</b>.', onPlay: 'draw1' },
  { id: 'comet-rider',   name: 'Comet Rider',     suit: 'star',  kind: 'ally',  cost: 3, power: 4, guard: 2, art: '☄️', keywords: ['swift'],   text: 'Arrives before the wish.' },
  { id: 'aurum-dragon',  name: 'Aurum Dragon',    suit: 'star',  kind: 'ally',  cost: 7, power: 8, guard: 8, art: '🐲', keywords: ['ward'],    text: 'The vault, with wings.' },
  { id: 'lucky-aurum',   name: 'Lucky Aurum',     suit: 'star',  kind: 'spell', cost: 0, art: '🪙', effect: 'sigil',  text: 'Gain <b>+1 sigil</b> this turn. Free Cascade fuel.' },
  { id: 'starfall',      name: 'Starfall',        suit: 'star',  kind: 'spell', cost: 4, art: '🌠', effect: 'starfall', text: 'Deal <b>3 damage to every foe</b> on the board.' },
];

export const cardById = (id) => CARD_POOL.find((c) => c.id === id);

// Three rivals, weakest first: more life, sharper AI, richer decks.
export const RIVALS = [
  { id: 'vesper', name: 'Madame Vesper', face: '🦉', rank: 'I · THE DOORKEEPER', life: 18, skill: 0.45,
    blurb: 'Guards the door with Tide wards and polite hexes. Learn the Tide against her.',
    suits: ['tide', 'star'] },
  { id: 'bramble', name: 'Sir Bramble', face: '🦔', rank: 'II · THE THORN KNIGHT', life: 22, skill: 0.7,
    blurb: 'Blooming golems and draining orchids. Kill his garden early or drown in it.',
    suits: ['thorn', 'ember'] },
  { id: 'auriga', name: 'Queen Auriga', face: '👸', rank: 'III · THE GILDED QUEEN', life: 26, skill: 0.95,
    blurb: 'Every suit, every combo, no mercy. The Aurum Dragon answers to her alone.',
    suits: ['ember', 'tide', 'thorn', 'star'] },
];
