// main.js — input and turn flow: title → duel → win/loss, mouse + keyboard.
// Rules live in duel-rules.js, the rival in opponent-ai.js, pixels in
// render-table.js; this file only wires clicks and keys to them.
import { RIVALS } from './card-data.js';
import {
  attack, attackTargets, endTurn, newDuel, playBlocker, playCard,
} from './duel-rules.js';
import { rivalTurnSteps } from './opponent-ai.js';
import { els, renderDuel, renderEnd, renderTitle, showScreen, showToast } from './render-table.js';
import { floatNumber, sounds, startEmbers } from './effects-sound.js';
import { lossScene, tableScene, winScene } from './demo-scenes.js';

startEmbers(document.getElementById('ember-canvas'));

let selectedRivalId = RIVALS[0].id;
let state = null;
let attackerUid = null;
let busy = false;

const rival = () => RIVALS.find((r) => r.id === selectedRivalId);

function refresh() {
  if (!state) return;
  const legal = attackerUid !== null ? attackTargets(state, 'player') : { creatures: [], face: false };
  renderDuel(state, {
    attackerUid,
    targetUids: new Set(legal.creatures.map((c) => c.uid)),
    faceTargetable: legal.face,
    onHandCard: playFromHand,
    onBoardCard: clickBoardCard,
  });
}

function playFromHand(index) {
  if (busy || !state || state.turn !== 'player' || state.over) return;
  const card = state.player.hand[index];
  if (!card) return;
  const blocker = playBlocker(state, 'player', card);
  if (blocker) { showToast(blocker, 1200); return; }
  const logBefore = state.log.join('|');
  playCard(state, 'player', index);
  attackerUid = null;
  sounds.playCard();
  if (state.log.some((l) => l.includes('HARMONY')) && !logBefore.includes('HARMONY')) {
    sounds.harmony(); showToast('♪ HARMONY! +4 shield');
    floatNumber(els.playerLife, '+4 🛡', 'gold');
  }
  refresh();
  maybeEnd();
}

function clickBoardCard(card, mine) {
  if (busy || !state || state.turn !== 'player' || state.over) return;
  if (mine) {
    if (!card.ready) { showToast(card.frozen ? '❄️ Frozen this turn.' : '💤 Not ready — it attacks next turn.', 1100); return; }
    attackerUid = attackerUid === card.uid ? null : card.uid;
    refresh();
    return;
  }
  if (attackerUid === null) { showToast('Pick one of your ready allies first (green ring).', 1200); return; }
  const foeLifeBefore = state.foe.life;
  if (attack(state, 'player', attackerUid, card.uid)) {
    sounds.attack();
    attackerUid = null;
    refresh();
    if (state.foe.life < foeLifeBefore) floatNumber(els.rivalLife, `-${foeLifeBefore - state.foe.life}`);
    maybeEnd();
  } else {
    showToast('🧱 A Bulwark must be attacked first!', 1300);
  }
}

function attackFace() {
  if (busy || !state || attackerUid === null || state.turn !== 'player') return;
  const before = state.foe.life;
  if (attack(state, 'player', attackerUid, null)) {
    sounds.attack();
    attackerUid = null;
    refresh();
    floatNumber(els.rivalLife, `-${before - state.foe.life}`);
    maybeEnd();
  } else {
    showToast('🧱 Break the Bulwark before striking the rival!', 1300);
  }
}

function maybeEnd() {
  if (!state?.over) return false;
  busy = true;
  const won = state.over === 'win';
  setTimeout(() => {
    renderEnd(state, won);
    showScreen(won ? 'win' : 'loss');
    (won ? sounds.win : sounds.loss)();
    busy = false;
  }, 1100);
  showToast(won ? '🏆 VICTORY!' : '💀 DEFEAT', 1100);
  return true;
}

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function runRivalTurn() {
  busy = true;
  attackerUid = null;
  endTurn(state, 'player'); // rival draws, sigils refill, Bloom ticks
  refresh();
  await pause(750);
  for (const step of rivalTurnSteps(state)) {
    if (state.over) break;
    const playerLifeBefore = state.player.life;
    step();
    refresh();
    if (state.player.life < playerLifeBefore) {
      sounds.hurt();
      floatNumber(els.playerLife, `-${playerLifeBefore - state.player.life}`);
    }
    await pause(950);
  }
  if (maybeEnd()) return;
  endTurn(state, 'foe'); // back to you: Tide turns, sigils grow
  sounds.tide();
  busy = false;
  refresh();
  showToast(`🌊 Round ${state.round} — your turn`, 1100);
}

function startDuel() {
  const seed = Number(new URLSearchParams(location.search).get('seed')) || (Date.now() % 100000);
  state = newDuel(rival(), seed);
  attackerUid = null;
  busy = false;
  showScreen('duel');
  refresh();
  showToast(`⚔ ${rival().name} — break the Court!`, 1400);
}

function toTitle() {
  state = null;
  renderTitle(selectedRivalId, pickRival);
  showScreen('title');
}

function pickRival(id) {
  selectedRivalId = id;
  renderTitle(selectedRivalId, pickRival);
}

document.getElementById('start-duel').addEventListener('click', startDuel);
els.endTurn.addEventListener('click', () => {
  if (!busy && state && state.turn === 'player' && !state.over) runRivalTurn();
});
els.rivalPortrait.addEventListener('click', attackFace);
document.getElementById('win-again').addEventListener('click', () => {
  const next = RIVALS[Math.min(RIVALS.length - 1, RIVALS.findIndex((r) => r.id === selectedRivalId) + 1)];
  selectedRivalId = next.id;
  startDuel();
});
document.getElementById('loss-retry').addEventListener('click', startDuel);
document.getElementById('win-title-button').addEventListener('click', toTitle);
document.getElementById('loss-title-button').addEventListener('click', toTitle);

addEventListener('keydown', (event) => {
  if (!state || els.duel.classList.contains('hidden')) {
    if (event.key === 'Enter' && !els.title.classList.contains('hidden')) startDuel();
    return;
  }
  if (event.key >= '1' && event.key <= '7') playFromHand(Number(event.key) - 1);
  else if (event.key === ' ' || event.key === 'Enter') {
    event.preventDefault();
    if (!busy && state.turn === 'player' && !state.over) runRivalTurn();
  } else if (event.key === 'Escape') { attackerUid = null; refresh(); }
  else if (event.key.toLowerCase() === 'f') attackFace();
});

// Screenshot scenes: ?shot=table|title|win|loss renders a staged real state.
const shot = new URLSearchParams(location.search).get('shot');
if (shot) document.body.classList.add('no-anim'); // settled frame for screenshots
if (shot === 'table') {
  state = tableScene();
  selectedRivalId = state.rival.id;
  showScreen('duel');
  refresh();
} else if (shot === 'win' || shot === 'loss') {
  state = shot === 'win' ? winScene() : lossScene();
  renderEnd(state, shot === 'win');
  showScreen(shot);
} else {
  toTitle();
  if (shot === 'title') selectedRivalId = RIVALS[2].id, renderTitle(selectedRivalId, pickRival);
}
