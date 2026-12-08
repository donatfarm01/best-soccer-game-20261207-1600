// Ember Coast Cup — bootstrap and game loop.
// Live play runs on requestAnimationFrame. With ?shot=start|play|goal|end
// the game instead renders one frozen, deterministic frame (seeded) so the
// screenshots are reproducible: same URL, same pixels.

import { createMatch, update, applyShot, drainEvents } from './game.js';
import { draw } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seedParam = params.get('seed');
const seed = seedParam ? Number(seedParam) || 1 : (Date.now() % 2147483647) || 1;
const shot = params.get('shot');

let match = createMatch(seed);
const input = createInput(canvas);
const audio = createAudio();

window.addEventListener('keydown', () => audio.unlock(), { once: true });
window.addEventListener('pointerdown', () => audio.unlock(), { once: true });

function handleEvents() {
  for (const ev of drainEvents(match)) {
    if (ev.type === 'goal') {
      audio.cheer();
      audio.whistle(false);
    } else if (ev.type === 'shoot' || ev.type === 'kick') {
      audio.kick();
    } else if (ev.type === 'whistle' || ev.type === 'whistle-long') {
      audio.whistle(ev.type === 'whistle-long');
    } else if (ev.type === 'save') {
      audio.click();
    }
  }
  if (match.phase === 'fulltime' && input.wasPressed('KeyR')) {
    match = createMatch(seed);
  }
  if (input.wasPressed('KeyM')) audio.toggleMute();
}

if (shot) {
  // Deterministic screenshot render: one frozen frame, repainted as-is.
  applyShot(match, shot);
  const frozenT = { start: 0.8, play: 2.4, goal: 0.9, end: 1.5 }[shot] ?? 1.0;
  draw(ctx, match, frozenT);
  const repaint = () => {
    draw(ctx, match, frozenT);
    requestAnimationFrame(repaint);
  };
  requestAnimationFrame(repaint);
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000));
    last = now;
    handleEvents();
    match = update(match, input, dt);
    draw(ctx, match, now / 1000);
    input.endFrame();
    requestAnimationFrame(frame);
  };
  draw(ctx, match, 0);
  requestAnimationFrame(frame);
}

// Debug/testing hook: the play-test reads match state through this.
window.__soccer = {
  get match() {
    return match;
  },
  get phase() {
    return match.phase;
  },
  restart() {
    match = createMatch(seed);
  },
};
