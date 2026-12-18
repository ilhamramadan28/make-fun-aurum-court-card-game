// duel-rules.js — the duel itself: turns, the turning Tide, Harmony and
// Cascade combos, combat, keywords, spells, and win/loss. No DOM in here:
// main.js renders what this returns, opponent-ai.js decides the rival.
import { SUIT_ORDER, SUITS, cardById } from './card-data.js';
import { buildPlayerDeck, buildRivalDeck, makeRng } from './deck-builder.js';

export const BOARD_LIMIT = 5;
export const HAND_LIMIT = 7;

let uidCounter = 1;
export function instantiate(cardId) {
  const base = cardById(cardId);
  return {
    uid: uidCounter++, id: base.id, name: base.name, suit: base.suit, kind: base.kind,
    cost: base.cost, art: base.art, text: base.text, effect: base.effect, onPlay: base.onPlay,
    keywords: [...(base.keywords ?? [])],
    power: base.power ?? 0, guard: base.guard ?? 0, damage: 0,
    ready: false, frozen: false, wardUp: (base.keywords ?? []).includes('ward'),
  };
}

function newDuelist(name, life, deck) {
  return { name, life, maxLife: life, shield: 0, deck, hand: [], board: [], sigils: 0, maxSigils: 0 };
}

export function newDuel(rival, seed = 1) {
  const rng = makeRng(seed * 7919 + 13);
  const state = {
    rival, rng, round: 1, turn: 'player', over: null,
    tide: SUIT_ORDER[0],
    player: newDuelist('You', 20, buildPlayerDeck(rng)),
    foe: newDuelist(rival.name, rival.life, buildRivalDeck(rival, rng)),
    playedThisTurn: [], log: [], stats: { cardsPlayed: 0, damageDealt: 0, harmonies: 0, cascades: 0 },
  };
  drawCards(state, state.player, 4);
  drawCards(state, state.foe, 4);
  beginTurn(state, 'player');
  logLine(state, `⚔ The duel begins. ${rival.name} watches over a gilded table.`);
  return state;
}

export function logLine(state, line) {
  state.log.push(line);
  if (state.log.length > 5) state.log.shift();
}

export function tideSuit(state) { return SUITS[state.tide]; }

// Tide bonus: +2 Power while your suit is crowned — the table's trump suit.
export function effectivePower(state, creature) {
  return creature.power + (creature.suit === state.tide ? 2 : 0);
}

export function drawCards(state, who, count) {
  for (let i = 0; i < count; i++) {
    if (who.deck.length === 0) { hurtDuelist(state, who, 1, 'fatigue'); continue; }
    if (who.hand.length >= HAND_LIMIT) { who.deck.shift(); continue; }
    who.hand.push(instantiate(who.deck.shift()));
  }
}

export function hurtDuelist(state, who, amount, source = 'damage') {
  if (amount <= 0 || state.over) return 0;
  const absorbed = Math.min(who.shield, amount);
  who.shield -= absorbed;
  const through = amount - absorbed;
  who.life -= through;
  if (who === state.foe) state.stats.damageDealt += through;
  if (source !== 'fatigue') {
    logLine(state, absorbed
      ? `🛡 ${who.name}'s shield eats ${absorbed}, ${through} gets through (${who.life} life).`
      : `💥 ${who.name} takes ${through} (${who.life} life).`);
  }
  checkEnd(state);
  return through;
}

export function checkEnd(state) {
  if (state.over) return state.over;
  if (state.foe.life <= 0) state.over = 'win';
  else if (state.player.life <= 0) state.over = 'loss';
  return state.over;
}

export function beginTurn(state, side) {
  const who = side === 'player' ? state.player : state.foe;
  state.turn = side;
  state.playedThisTurn = [];
  if (side === 'player') {
    state.round = Math.min(12, state.round + (state.roundStarted ? 1 : 0));
    state.roundStarted = true;
    // The Tide turns: a new suit is crowned each round, in fixed order so
    // both duelists can plan a hand around next round's trump.
    state.tide = SUIT_ORDER[(state.round - 1) % SUIT_ORDER.length];
    logLine(state, `🌊 Round ${state.round} — the Tide crowns ${SUITS[state.tide].glyph} ${SUITS[state.tide].name} (+2 Power).`);
  }
  who.maxSigils = Math.min(8, who.maxSigils + 1);
  who.sigils = who.maxSigils;
  for (const c of who.board) {
    c.ready = !c.frozen;
    if (c.frozen) { c.frozen = false; logLine(state, `❄️ ${c.name} thaws out, too late to attack.`); }
    if (c.keywords.includes('bloom')) { c.power += 1; c.guard += 1; logLine(state, `🌱 ${c.name} blooms to ${c.power}/${c.guard}.`); }
  }
  drawCards(state, who, 1);
}

// Can this hand card be played right now? Returns a reason when it cannot.
export function playBlocker(state, side, card) {
  const who = side === 'player' ? state.player : state.foe;
  if (state.over) return 'The duel is over.';
  if (card.cost > who.sigils) return `Needs ${card.cost} sigils — you have ${who.sigils}.`;
  if (card.kind === 'ally' && who.board.length >= BOARD_LIMIT) return 'Your board is full (5 allies).';
  return null;
}

// Play a hand card: pay sigils, place or resolve it, then check combos.
export function playCard(state, side, handIndex) {
  const who = side === 'player' ? state.player : state.foe;
  const other = side === 'player' ? state.foe : state.player;
  const card = who.hand[handIndex];
  if (!card || playBlocker(state, side, card)) return null;
  who.hand.splice(handIndex, 1);
  who.sigils -= card.cost;
  state.playedThisTurn.push(card);
  if (side === 'player') state.stats.cardsPlayed++;
  const tideMark = card.suit === state.tide ? ' 🌊' : '';
  logLine(state, `${SUITS[card.suit].glyph} ${who.name} plays ${card.name} (${card.cost}◆)${tideMark}.`);

  if (card.kind === 'ally') {
    card.ready = card.keywords.includes('swift');
    who.board.push(card);
    if (card.onPlay === 'draw1') drawCards(state, who, 1);
  } else {
    resolveSpell(state, side, card, who, other);
  }
  checkCombos(state, side, who);
  checkEnd(state);
  return card;
}

function resolveSpell(state, side, card, who, other) {
  switch (card.effect) {
    case 'spark2': hurtDuelist(state, other, 2); break;
    case 'spark4': hurtDuelist(state, other, 4); break;
    case 'draw2': drawCards(state, who, 2); break;
    case 'sigil': who.sigils += 1; logLine(state, `🪙 ${who.name} gains a sigil (${who.sigils}).`); break;
    case 'mend':
      who.life = Math.min(who.maxLife, who.life + 5); who.shield += 3;
      logLine(state, `🍃 ${who.name} mends to ${who.life} life, +3 shield.`); break;
    case 'freeze': {
      const target = [...other.board].sort((a, b) => effectivePower(state, b) - effectivePower(state, a))[0];
      if (target) { target.frozen = true; target.ready = false; logLine(state, `❄️ ${target.name} is frozen solid.`); }
      else logLine(state, '❄️ The hex finds no foe and fizzles.');
      break;
    }
    case 'starfall': {
      for (const foe of [...other.board]) damageCreature(state, other, foe, 3);
      logLine(state, '🌠 Starfall rains on the whole board.');
      break;
    }
  }
}

// Harmony: two cards of one suit in a turn → +4 shield (once per suit).
// Cascade: three rising costs in a turn → draw a card. Both reward planning
// a hand instead of dumping the biggest card.
function checkCombos(state, side, who) {
  const played = state.playedThisTurn;
  const last = played[played.length - 1];
  const sameSuit = played.filter((c) => c.suit === last.suit).length;
  if (sameSuit === 2) {
    who.shield += 4;
    if (side === 'player') state.stats.harmonies++;
    logLine(state, `♪ HARMONY of ${SUITS[last.suit].name}! ${who.name} gains +4 shield.`);
  }
  const costs = played.map((c) => c.cost);
  const n = costs.length;
  if (n >= 3 && costs[n - 3] < costs[n - 2] && costs[n - 2] < costs[n - 1] && !state.cascadeDone) {
    state.cascadeDone = true;
    drawCards(state, who, 1);
    if (side === 'player') state.stats.cascades++;
    logLine(state, `🌊 CASCADE ${costs[n - 3]}→${costs[n - 2]}→${costs[n - 1]}! ${who.name} draws a card.`);
  }
  if (n === 1) state.cascadeDone = false;
}

// Legal attack targets: Bulwark allies first, else any foe or the duelist.
export function attackTargets(state, side) {
  const other = side === 'player' ? state.foe : state.player;
  const bulwarks = other.board.filter((c) => c.keywords.includes('bulwark'));
  return { creatures: bulwarks.length ? bulwarks : other.board, face: bulwarks.length === 0 };
}

export function damageCreature(state, owner, creature, amount) {
  if (amount <= 0) return;
  if (creature.wardUp) {
    creature.wardUp = false;
    logLine(state, `✨ ${creature.name}'s Ward shatters, blocking the hit.`);
    return;
  }
  creature.damage += amount;
  if (creature.damage >= creature.guard) {
    owner.board = owner.board.filter((c) => c !== creature);
    logLine(state, `💀 ${creature.name} falls from the table.`);
  }
}

// One attack: attacker trades Power with the defender, or hits face.
export function attack(state, side, attackerUid, targetUid /* null = face */) {
  const who = side === 'player' ? state.player : state.foe;
  const other = side === 'player' ? state.foe : state.player;
  const attacker = who.board.find((c) => c.uid === attackerUid);
  if (!attacker || !attacker.ready || state.over) return false;
  const legal = attackTargets(state, side);
  attacker.ready = false;
  const power = effectivePower(state, attacker);
  if (targetUid === null) {
    if (!legal.face) { attacker.ready = true; return false; }
    logLine(state, `⚔ ${attacker.name} strikes ${other.name} for ${power}!`);
    hurtDuelist(state, other, power);
    if (attacker.keywords.includes('drain')) heal(state, who, power);
  } else {
    const defender = legal.creatures.find((c) => c.uid === targetUid);
    if (!defender) { attacker.ready = true; return false; }
    logLine(state, `⚔ ${attacker.name} (${power}) clashes with ${defender.name} (${effectivePower(state, defender)}).`);
    damageCreature(state, other, defender, power);
    damageCreature(state, who, attacker, effectivePower(state, defender));
    if (attacker.keywords.includes('drain')) heal(state, who, power);
  }
  checkEnd(state);
  return true;
}

function heal(state, who, amount) {
  who.life = Math.min(who.maxLife, who.life + amount);
  logLine(state, `🌺 Drain heals ${who.name} to ${who.life}.`);
}

export function endTurn(state, side) {
  if (state.over) return;
  beginTurn(state, side === 'player' ? 'foe' : 'player');
}
