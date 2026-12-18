// opponent-ai.js — a rival whose choices you can read and counter.
// Its next intent is telegraphed on the table all through your turn, and
// its play follows the same Tide / Harmony / Cascade rules you do.
import { SUITS } from './card-data.js';
import {
  attack, attackTargets, effectivePower, playBlocker, playCard,
} from './duel-rules.js';

// What the rival is about to do, in one readable chip. Honest by construction:
// it is computed from the same hand the AI will play from.
export function rivalIntent(state) {
  const foe = state.foe;
  const affordable = foe.hand.filter((c) => !playBlocker(state, 'foe', c) || c.cost <= foe.maxSigils + 1);
  const biggest = [...affordable].sort((a, b) => b.cost - a.cost)[0];
  const boardPower = foe.board.reduce((sum, c) => sum + effectivePower(state, c), 0);
  if (state.player.life <= boardPower && boardPower > 0) {
    return { icon: '☠️', label: `Intent: LETHAL — ${boardPower} power on board` };
  }
  if (!biggest) return { icon: '🛡', label: 'Intent: Guard — saving sigils' };
  if (biggest.kind === 'spell' && biggest.effect === 'freeze') {
    return { icon: '❄️', label: 'Intent: Hex — freeze your strongest ally' };
  }
  if (biggest.kind === 'spell' && biggest.effect === 'starfall') {
    return { icon: '🌠', label: 'Intent: Starfall — 3 damage to all your allies' };
  }
  if (biggest.suit === state.tide) {
    return { icon: '🌊', label: `Intent: Tide strike — ${SUITS[biggest.suit].name} card, +2 Power` };
  }
  if (biggest.kind === 'ally' && biggest.keywords.includes('bulwark')) {
    return { icon: '🧱', label: 'Intent: Bulwark — a wall is coming' };
  }
  if (biggest.kind === 'spell') return { icon: '✨', label: `Intent: Spell — ${biggest.name}` };
  return { icon: '⚔', label: `Intent: Deploy — a ${biggest.cost}◆ ${SUITS[biggest.suit].name} ally` };
}

// Score a play the way a sharp duelist would: board presence, Tide bonus,
// Harmony completion, and removal value, scaled by the rival's skill.
function scorePlay(state, card) {
  let score = card.cost * 2;
  if (card.suit === state.tide) score += 3;
  if (card.kind === 'ally') score += (card.power + card.guard) / 2;
  if (card.keywords.includes('bulwark')) score += 2;
  if (card.keywords.includes('swift')) score += 1.5;
  if (card.effect === 'starfall') score += state.player.board.length * 2.2;
  if (card.effect === 'freeze') score += state.player.board.length ? 3 : -4;
  if (card.effect === 'mend') score += state.foe.life < 10 ? 4 : -2;
  const suitPlayed = state.playedThisTurn.filter((c) => c.suit === card.suit).length;
  if (suitPlayed === 1) score += 3; // completing Harmony
  return score;
}

// One full rival turn, as a list of steps main.js can animate with pauses.
// Each step mutates the state; rendering between steps shows the story.
export function rivalTurnSteps(state) {
  const steps = [];
  const skill = state.rival.skill;
  steps.push(() => {
    // Play cards greedily until nothing good is affordable. Low-skill
    // rivals sometimes pass on the best line; the Queen never does.
    for (let guard = 0; guard < 8 && !state.over; guard++) {
      const options = state.foe.hand
        .map((card, index) => ({ card, index, score: scorePlay(state, card) }))
        .filter(({ card }) => !playBlocker(state, 'foe', card))
        .sort((a, b) => b.score - a.score);
      if (!options.length) break;
      const pick = state.rng() < skill ? options[0] : options[Math.floor(state.rng() * options.length)];
      if (pick.score < 0.5) break;
      playCard(state, 'foe', pick.index);
    }
  });
  steps.push(() => {
    // Attack: trade up when a kill is free, otherwise go face — unless a
    // Bulwark forces the issue. Drain and lethal lines are always taken.
    for (const attacker of [...state.foe.board]) {
      if (state.over || !attacker.ready) continue;
      const legal = attackTargets(state, 'foe');
      const power = effectivePower(state, attacker);
      const freeKill = legal.creatures.find(
        (c) => power >= c.guard - c.damage && effectivePower(state, c) < attacker.guard - attacker.damage,
      );
      const mustTrade = legal.creatures.length && !legal.face;
      if (freeKill && state.rng() < skill + 0.25) attack(state, 'foe', attacker.uid, freeKill.uid);
      else if (mustTrade) {
        const weakest = [...legal.creatures].sort((a, b) => a.guard - b.guard)[0];
        attack(state, 'foe', attacker.uid, weakest.uid);
      } else attack(state, 'foe', attacker.uid, null);
    }
  });
  return steps;
}
