// demo-scenes.js — staged, deterministic scenes for the entry screenshots
// (?shot=table|title|win|loss). Real renders of the game's own code and
// state: a mid-duel table with both hands and boards, then the end screens.
import { RIVALS } from './card-data.js';
import { instantiate, logLine, newDuel } from './duel-rules.js';

function place(state, side, cardId, { ready = true, damage = 0 } = {}) {
  const card = instantiate(cardId);
  card.ready = ready;
  card.damage = damage;
  state[side].board.push(card);
  return card;
}

function hold(state, side, cardIds) {
  state[side].hand = cardIds.map((id) => instantiate(id));
}

// The cover: round 5, Tide crowning Ember, a Harmony one card away, a
// Bulwark to break, Ward up, shields and life on both sides, intent shown.
export function tableScene() {
  const state = newDuel(RIVALS[2], 7);
  state.round = 5;
  state.tide = 'ember';
  state.turn = 'player';
  state.player.life = 14; state.player.shield = 4;
  state.player.maxSigils = 6; state.player.sigils = 4;
  state.player.deck = state.player.deck.slice(0, 13);
  state.foe.life = 11; state.foe.shield = 2;
  state.foe.maxSigils = 6; state.foe.sigils = 0;
  state.foe.deck = state.foe.deck.slice(0, 12);
  state.player.board = []; state.foe.board = [];
  place(state, 'foe', 'pearl-warden');
  place(state, 'foe', 'mist-oracle');
  place(state, 'foe', 'ash-duelist', { damage: 1 });
  place(state, 'player', 'comet-rider');
  place(state, 'player', 'vampire-orchid');
  place(state, 'player', 'briar-sprite').power = 3;
  state.player.board[2].guard = 4; // bloomed twice
  hold(state, 'player', ['cinder-imp', 'spark-lance', 'verdant-mend', 'aurum-dragon']);
  hold(state, 'foe', ['frost-hex', 'magma-brute', 'gilded-page', 'second-sight']);
  state.playedThisTurn = [instantiate('ash-duelist')];
  state.log = [];
  logLine(state, '🌊 Round 5 — the Tide crowns ▲ Ember (+2 Power).');
  logLine(state, '⚔ Comet Rider clashes with Pearl Warden (2).');
  logLine(state, '♪ One more ▲ Ember card sings Harmony: +4 shield.');
  state.stats = { cardsPlayed: 11, damageDealt: 15, harmonies: 2, cascades: 1 };
  return state;
}

export function winScene() {
  const state = tableScene();
  state.over = 'win';
  state.foe.life = 0;
  state.player.life = 9;
  state.round = 8;
  state.stats = { cardsPlayed: 19, damageDealt: 26, harmonies: 3, cascades: 2 };
  return state;
}

export function lossScene() {
  const state = tableScene();
  state.over = 'loss';
  state.player.life = 0;
  state.foe.life = 6;
  state.round = 9;
  state.stats = { cardsPlayed: 17, damageDealt: 20, harmonies: 2, cascades: 1 };
  return state;
}
