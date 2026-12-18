// effects-sound.js — drifting gold embers, floating damage numbers, and a
// tiny WebAudio synth (no audio files, no network). Feel is half the game.

export function startEmbers(canvas) {
  const ctx = canvas.getContext('2d');
  let motes = [];
  const resize = () => {
    canvas.width = innerWidth; canvas.height = innerHeight;
    motes = Array.from({ length: 70 }, () => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      r: 0.8 + Math.random() * 2.2, vy: -0.12 - Math.random() * 0.35,
      sway: Math.random() * Math.PI * 2,
    }));
  };
  resize();
  addEventListener('resize', resize);
  const tick = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const m of motes) {
      m.y += m.vy; m.sway += 0.01; m.x += Math.sin(m.sway) * 0.25;
      if (m.y < -6) { m.y = canvas.height + 6; m.x = Math.random() * canvas.width; }
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(242,193,78,0.55)';
      ctx.fill();
    }
    requestAnimationFrame(tick);
  };
  tick();
}

export function floatNumber(element, text, kind = '') {
  if (!element) return;
  const rect = element.getBoundingClientRect();
  const node = document.createElement('div');
  node.className = `float-number ${kind}`;
  node.textContent = text;
  node.style.left = `${rect.left + rect.width / 2 - 18}px`;
  node.style.top = `${rect.top - 8}px`;
  document.body.append(node);
  setTimeout(() => node.remove(), 1050);
}

let audio = null;
function tone(freq, dur = 0.14, type = 'triangle', gain = 0.06, when = 0) {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime + when;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(audio.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch { /* sound is garnish; never break the duel for it */ }
}

export const sounds = {
  playCard: () => { tone(520, 0.1); tone(780, 0.12, 'triangle', 0.05, 0.05); },
  attack: () => { tone(180, 0.16, 'sawtooth', 0.05); tone(90, 0.2, 'square', 0.04, 0.03); },
  hurt: () => tone(140, 0.22, 'sawtooth', 0.06),
  harmony: () => [523, 659, 784].forEach((f, i) => tone(f, 0.22, 'sine', 0.06, i * 0.07)),
  tide: () => { tone(392, 0.3, 'sine', 0.05); tone(587, 0.34, 'sine', 0.05, 0.1); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, 'triangle', 0.07, i * 0.13)),
  loss: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.42, 'triangle', 0.06, i * 0.15)),
};
