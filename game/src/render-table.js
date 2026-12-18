// render-table.js — everything the judge (and player) sees: title suits and
// rivals, both hands, both boards, life orbs, sigils, Tide and intent chips.
import { RIVALS, SUITS, SUIT_ORDER } from './card-data.js';
import { effectivePower } from './duel-rules.js';
import { rivalIntent } from './opponent-ai.js';

const $ = (id) => document.getElementById(id);
export const els = {
  title: $('title-screen'), duel: $('duel-screen'), win: $('win-screen'), loss: $('loss-screen'),
  suitRow: $('suit-row'), rivalLadder: $('rival-ladder'),
  rivalPortrait: $('rival-portrait'), rivalName: $('rival-name'), rivalIntent: $('rival-intent'),
  rivalHand: $('rival-hand'), rivalBoard: $('rival-board'), rivalLife: $('rival-life'),
  rivalShield: $('rival-shield'), rivalDeck: $('rival-deck'),
  playerBoard: $('player-board'), playerHand: $('player-hand'), playerLife: $('player-life'),
  playerShield: $('player-shield'), playerDeck: $('player-deck'), sigilRow: $('sigil-row'),
  roundChip: $('round-chip'), tideChip: $('tide-chip'), comboChip: $('combo-chip'),
  turnChip: $('turn-chip'), log: $('duel-log'), toast: $('toast'), endTurn: $('end-turn'),
};

export function showScreen(name) {
  for (const key of ['title', 'duel', 'win', 'loss']) {
    els[key].classList.toggle('hidden', key !== name);
  }
}

export function renderTitle(selectedRivalId, onPickRival) {
  els.suitRow.innerHTML = SUIT_ORDER.map((key) => {
    const s = SUITS[key];
    return `<div class="suit-card" style="--suit:${s.colour}">
      <div class="suit-glyph">${s.glyph}</div><b>${s.name.toUpperCase()}</b><span>${s.creed}</span></div>`;
  }).join('');
  els.rivalLadder.innerHTML = '';
  for (const rival of RIVALS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `rival-card${rival.id === selectedRivalId ? ' selected' : ''}`;
    button.innerHTML = `<span class="rival-face">${rival.face}</span>
      <span class="rival-rank">${rival.rank}</span><b>${rival.name}</b>
      <span>❤️ ${rival.life} life</span><p>${rival.blurb}</p>`;
    button.addEventListener('click', () => onPickRival(rival.id));
    els.rivalLadder.append(button);
  }
}

const KEYWORD_LABEL = { swift: '⚡ SWIFT', ward: '✨ WARD', bulwark: '🧱 BULWARK', drain: '🌺 DRAIN', bloom: '🌱 BLOOM' };

// One card face: cost gem, suit shape, big art, readable text, power/guard.
export function cardElement(state, card, { inHand = false, index = 0 } = {}) {
  const suit = SUITS[card.suit];
  const node = document.createElement('div');
  node.className = `card${card.kind === 'spell' ? ' spell' : ''}`;
  node.style.setProperty('--suit', suit.colour);
  node.style.animationDelay = `${index * 0.05}s`;
  node.dataset.uid = card.uid;
  const tideBonus = card.suit === state.tide && card.kind === 'ally' ? ' 🌊+2' : '';
  const stats = card.kind === 'ally'
    ? `<div class="stats"><span class="power">⚔ ${effectivePower(state, card)}</span>
       <span class="guard">🛡 ${card.guard - card.damage}</span></div>` : '';
  const keywords = card.keywords.length
    ? `<div class="keyword-row">${card.keywords.map((k) => `<span class="keyword">${KEYWORD_LABEL[k]}</span>`).join('')}</div>` : '';
  node.innerHTML = `
    <div class="cost" title="Cost in sigils">${card.cost}</div>
    <div class="suit-tag" title="${suit.name}">${suit.glyph}</div>
    <div class="card-name">${card.name}${inHand ? ` <span class="key">${index + 1}</span>` : ''}</div>
    <div class="card-art">${card.art}</div>
    ${keywords}
    <div class="card-text">${card.text}${tideBonus ? `<br><b>🌊 Tide +2 Power</b>` : ''}</div>
    ${stats}
    ${card.wardUp ? '<div class="ward-badge" title="Ward up">✨</div>' : ''}`;
  return node;
}

function renderBoard(state, container, duelist, { mine, attackerUid, targetUids, onCardClick }) {
  container.innerHTML = '';
  if (!duelist.board.length) {
    container.innerHTML = `<div class="board-empty">${mine ? 'Your allies stand here — play a card below' : 'The rival board is empty — strike freely!'}</div>`;
    return;
  }
  duelist.board.forEach((card, i) => {
    const node = cardElement(state, card, { index: i });
    if (mine && card.ready && state.turn === 'player' && !state.over) node.classList.add('ready');
    if (mine && !card.ready) node.classList.add('sleeping');
    if (card.uid === attackerUid) node.classList.add('attacker');
    if (targetUids?.has(card.uid)) node.classList.add('targetable');
    if (card.frozen) node.title = 'Frozen — skips its next attack';
    node.addEventListener('click', () => onCardClick?.(card, mine));
    container.append(node);
  });
}

function renderVitals(lifeEl, shieldEl, deckEl, duelist) {
  lifeEl.textContent = duelist.life;
  shieldEl.textContent = `🛡 ${duelist.shield}`;
  shieldEl.classList.toggle('hidden', duelist.shield <= 0);
  deckEl.textContent = `🂠 Deck ${duelist.deck.length} · Hand ${duelist.hand.length}`;
}

export function renderDuel(state, ui) {
  const { attackerUid = null, targetUids = new Set(), onHandCard, onBoardCard } = ui;
  els.rivalPortrait.textContent = state.rival.face;
  els.rivalPortrait.classList.toggle('attackable', attackerUid !== null && ui.faceTargetable);
  els.rivalName.textContent = `${state.rival.name} — ${state.rival.rank.split('·')[1]?.trim() ?? ''}`;
  const intent = rivalIntent(state);
  els.rivalIntent.textContent = `${intent.icon} ${intent.label}`;
  els.rivalHand.innerHTML = state.foe.hand.map(() => '<div class="card-back">◆</div>').join('');
  renderBoard(state, els.rivalBoard, state.foe, { mine: false, attackerUid, targetUids, onCardClick: onBoardCard });
  renderBoard(state, els.playerBoard, state.player, { mine: true, attackerUid, targetUids, onCardClick: onBoardCard });
  renderVitals(els.rivalLife, els.rivalShield, els.rivalDeck, state.foe);
  renderVitals(els.playerLife, els.playerShield, els.playerDeck, state.player);

  els.playerHand.innerHTML = '';
  state.player.hand.forEach((card, i) => {
    const node = cardElement(state, card, { inHand: true, index: i });
    if (card.cost > state.player.sigils) node.classList.add('unaffordable');
    node.addEventListener('click', () => onHandCard?.(i));
    els.playerHand.append(node);
  });

  const p = state.player;
  els.sigilRow.innerHTML =
    `<span class="sigil-label">SIGILS </span>` +
    '◆'.repeat(p.sigils) + `<span class="spent">${'◆'.repeat(Math.max(0, p.maxSigils - p.sigils))}</span>` +
    ` <span class="sigil-label">${p.sigils}/${p.maxSigils}</span>`;

  const tide = SUITS[state.tide];
  els.roundChip.textContent = `Round ${state.round}`;
  els.tideChip.textContent = `🌊 Tide crowns ${tide.glyph} ${tide.name} — +2 Power`;
  els.tideChip.style.borderColor = tide.colour;
  const suitCounts = {};
  for (const c of state.playedThisTurn) suitCounts[c.suit] = (suitCounts[c.suit] ?? 0) + 1;
  const harmonySuit = SUIT_ORDER.find((s) => suitCounts[s] === 1);
  els.comboChip.classList.toggle('hidden', !(state.turn === 'player' && harmonySuit));
  if (harmonySuit) els.comboChip.textContent = `♪ One more ${SUITS[harmonySuit].glyph} ${SUITS[harmonySuit].name} = Harmony +4 shield`;
  els.turnChip.textContent = state.over
    ? (state.over === 'win' ? '🏆 Victory!' : '💀 Defeat')
    : state.turn === 'player' ? '✦ Your turn' : `${state.rival.face} ${state.rival.name} is thinking…`;
  els.endTurn.disabled = state.turn !== 'player' || Boolean(state.over);
  els.log.innerHTML = state.log.map((line) => `<div>${line}</div>`).join('');
}

let toastTimer = null;
export function showToast(text, ms = 1500) {
  els.toast.textContent = text;
  els.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.add('hidden'), ms);
}

export function renderEnd(state, won) {
  const s = state.stats;
  const html = `
    <div class="stat-box"><b>${state.round}</b><span>Rounds</span></div>
    <div class="stat-box"><b>${s.cardsPlayed}</b><span>Cards played</span></div>
    <div class="stat-box"><b>${s.damageDealt}</b><span>Damage dealt</span></div>
    <div class="stat-box"><b>${s.harmonies} ♪</b><span>Harmonies</span></div>
    <div class="stat-box"><b>${Math.max(0, state.player.life)} ❤️</b><span>Life left</span></div>`;
  document.getElementById(won ? 'win-stats' : 'loss-stats').innerHTML = html;
  document.getElementById(won ? 'win-flavour' : 'loss-flavour').textContent = won
    ? `${state.rival.name} bows over the gilded table. Gold leaf rains; the Tide applauds.`
    : `${state.rival.name} keeps your name in the Court floor — for now. The Tide will turn again.`;
}
