// deck-builder.js — seeded shuffle and fair 26-card decks for both duelists.
import { CARD_POOL } from './card-data.js';

// Small deterministic PRNG so a ?seed= duel (and every screenshot) repeats.
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function shuffle(deck, rng) {
  const out = [...deck];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Two copies of every card in the chosen suits, trimmed to a smooth curve:
// cheap cards twice, the 6–7 cost legends once, so hands always have a play.
export function buildDeck(suits, rng) {
  const ids = [];
  for (const card of CARD_POOL) {
    if (!suits.includes(card.suit)) continue;
    ids.push(card.id);
    if (card.cost <= 5) ids.push(card.id);
  }
  return shuffle(ids, rng).slice(0, 26);
}

// The challenger always brings all four suits: every Tide turn is a decision.
export function buildPlayerDeck(rng) {
  return buildDeck(['ember', 'tide', 'thorn', 'star'], rng);
}

export function buildRivalDeck(rival, rng) {
  return buildDeck(rival.suits, rng);
}
