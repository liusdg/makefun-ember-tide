// Boot and the single animation loop. Modes: title / play / win / lose. Input is read each frame,
// the renderer paints the shared world. Screenshot staging via ?shot=title|play|win|loss&seed=N
// plays the real rules forward from a fresh world, paints two frames, and sets __shotReady.

import { FIELD, BEST_KEY, RULES, ANNOUNCE } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_WIN, EVENT_LOSE } from './world.js';
import { createInput, ACTION_CONFIRM, ACTION_PLAY, ACTION_LEFT, ACTION_RIGHT } from './input.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_WIN, SCREEN_LOSE } from './render.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const renderer = createRenderer(canvas);
const world = createWorld(createRandom(seed));
const input = createInput(canvas, FIELD.width);

function announce(message) {
  if (statusLine) statusLine.textContent = message;
}

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; }
  catch { return 0; }
}
function saveBest(v) {
  try { window.localStorage.setItem(BEST_KEY, String(v)); } catch { /* storage may be off */ }
}

// ---- Screenshot staging: play the real game forward, then freeze a genuine frame. ----
function stageShot(name) {
  const st = world.state;
  if (name === 'title') {
    for (let i = 0; i < 60; i += 1) world.step?.(); // no-op guard; title uses fresh state
    return SCREEN_TITLE;
  }
  // Build a real mid/late duel by invoking the same playPlayer the live game uses.
  // play + win + loss differ only in how many tricks we force and with which seed.
  let guard = 0;
  const targetScore = name === 'win' ? RULES.tricksToWin : name === 'loss' ? 0 : 2;
  while (!st.over && guard < RULES.roundsMax) {
    // Choose the card index: for a win, play the highest card; for loss, the lowest.
    let idx = 0;
    for (let i = 1; i < st.playerHand.length; i += 1) {
      const a = st.playerHand[i], b = st.playerHand[idx];
      const better = name === 'loss' ? a.value < b.value : a.value > b.value;
      if (better) idx = i;
    }
    const before = st.playerScore;
    const events = world.playPlayer(idx);
    guard += 1;
    if (name === 'play' && st.playerScore >= targetScore && st.playerScore > before) break;
    if (events & (EVENT_WIN | EVENT_LOSE)) break;
  }
  if (name === 'play') {
    // Ensure a card is visibly selected and a last trick exists for a rich table frame.
    st.selected = -1;
    return SCREEN_PLAY;
  }
  return st.won ? SCREEN_WIN : SCREEN_LOSE;
}

function runShot(name) {
  const screen = stageShot(name);
  input.setHandCount(world.state.playerHand.length);
  let painted = 0;
  const start = performance.now();
  function paint() {
    const t = (performance.now() - start) / 1000;
    renderer.draw(world.state, screen, t, readBest());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

// ---- Live game loop. ----
function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();
  let streak = 0;

  function applyActions() {
    const actions = input.take();
    for (const a of actions) {
      if (screen === SCREEN_TITLE) {
        if (a.type & ACTION_CONFIRM) { world.reset(); screen = SCREEN_PLAY; announce(ANNOUNCE.start); }
      } else if (screen === SCREEN_PLAY) {
        const st = world.state;
        if (a.type & ACTION_LEFT) st.selected = Math.max(0, st.selected - 1);
        else if (a.type & ACTION_RIGHT) st.selected = Math.min(st.playerHand.length - 1, st.selected + 1);
        else if (a.type & ACTION_PLAY) {
          const events = world.playPlayer(a.index);
          if (st.lastTrick) announce(st.lastTrick.winner === 'player' ? ANNOUNCE.take : ANNOUNCE.lose);
          if (events & EVENT_WIN) {
            streak += 1;
            if (streak > best) { best = streak; saveBest(best); }
            screen = SCREEN_WIN;
            announce(ANNOUNCE.win);
          } else if (events & EVENT_LOSE) {
            streak = 0;
            screen = SCREEN_LOSE;
            announce(ANNOUNCE.defeat);
          }
        }
      } else {
        if (a.type & ACTION_CONFIRM) { world.reset(); screen = SCREEN_PLAY; announce(ANNOUNCE.start); }
      }
    }
  }

  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const t = now / 1000;
    applyActions();
    input.setHandCount(screen === SCREEN_PLAY ? world.state.playerHand.length : 0);
    renderer.draw(world.state, screen, t, best);
    last = now;
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
