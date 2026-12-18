// Canvas renderer for Ember & Tide. Draws four screens: title, play, victory, defeat.
// Everything is original art: elemental gradients, hand-drawn-style glyphs, a stone table,
// banners and pips. Pure draw calls from the shared world state.

import { FIELD, PALETTE, FONT, SUITS, RULES } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSE = 'lose';

const W = FIELD.width;
const H = FIELD.height;

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = '600', font = FONT) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function starfield(ctx, t) {
  // Deterministic scattered motes; a slow parallax drift driven by time t (seconds).
  ctx.save();
  for (let i = 0; i < 70; i += 1) {
    const sx = (i * 149 + 37) % W;
    const sy = (i * 83 + 19) % H;
    const r = 0.6 + (i % 3) * 0.5;
    const a = 0.10 + 0.16 * (0.5 + 0.5 * Math.sin(t * 0.7 + i));
    ctx.globalAlpha = a;
    ctx.fillStyle = i % 4 === 0 ? PALETTE.gold : '#cfe0ff';
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function background(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, PALETTE.bgTop);
  g.addColorStop(1, PALETTE.bgBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  starfield(ctx, t);
}

function elementSigil(ctx, cx, cy, radius, suit, alpha) {
  const s = SUITS[suit];
  ctx.save();
  ctx.globalAlpha = alpha;
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  glow.addColorStop(0, s.bright);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = Math.min(1, alpha * 2.2);
  text(ctx, s.glyph, cx, cy + radius * 0.34, radius * 1.1, s.bright);
  ctx.restore();
}

// Draw one face-up card at (x,y) with size w x h.
function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const s = SUITS[card.suit];
  const faceDown = !!opts.faceDown;
  const dim = !!opts.dim;
  ctx.save();
  if (dim) ctx.globalAlpha = 0.55;

  // shadow
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = '#05080f';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  if (opts.selected) {
    ctx.lineWidth = 4;
    ctx.strokeStyle = PALETTE.selection;
    roundRect(ctx, x + 1, y + 1, w - 2, h - 2, 12);
    ctx.stroke();
    ctx.shadowColor = PALETTE.selection;
    ctx.shadowBlur = 18;
  }

  if (faceDown) {
    const bg = ctx.createLinearGradient(x, y, x + w, y + h);
    bg.addColorStop(0, '#1d2740');
    bg.addColorStop(1, '#0c1424');
    roundRect(ctx, x + 3, y + 3, w - 6, h - 6, 10);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = '#38507a';
    ctx.lineWidth = 2;
    ctx.stroke();
    // emblem
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = 'rgba(120,160,230,0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-22, -22, 44, 44);
    ctx.restore();
    text(ctx, '\u2726', x + w / 2, y + h / 2 + 9, 30, '#6f8dc0');
    ctx.restore();
    return;
  }

  // card face: parchment-to-element gradient
  const face = ctx.createLinearGradient(x, y, x, y + h);
  face.addColorStop(0, '#f7f3e8');
  face.addColorStop(0.62, '#e8e2d2');
  face.addColorStop(1, '#cabfa9');
  roundRect(ctx, x + 3, y + 3, w - 6, h - 6, 10);
  ctx.fillStyle = face;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = s.base;
  ctx.stroke();

  // inner art panel
  const artX = x + 12, artY = y + 34, artW = w - 24, artH = h - 92;
  const art = ctx.createLinearGradient(artX, artY, artX, artY + artH);
  art.addColorStop(0, s.base);
  art.addColorStop(1, s.dark);
  roundRect(ctx, artX, artY, artW, artH, 7);
  ctx.fillStyle = art;
  ctx.fill();

  // faint rays in the art
  ctx.save();
  roundRect(ctx, artX, artY, artW, artH, 7);
  ctx.clip();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = s.bright;
  for (let i = 0; i < 5; i += 1) {
    const rx = artX + artW * (i + 0.5) / 5;
    ctx.beginPath();
    ctx.moveTo(rx, artY + artH);
    ctx.lineTo(rx - 26, artY);
    ctx.lineTo(rx + 26, artY);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // big suit glyph in the art
  text(ctx, s.glyph, artX + artW / 2, artY + artH * 0.72, Math.min(artW, artH) * 0.95, s.bright);

  // value corners
  text(ctx, String(card.value), x + 16, y + 28, 24, '#1b2233', 'left', '800');
  text(ctx, String(card.value), x + w - 16, y + h - 14, 22, '#1b2233', 'right', '800');
  text(ctx, s.glyph, x + 30, y + 26, 15, s.base, 'left');
  text(ctx, s.glyph, x + w - 30, y + h - 12, 14, s.base, 'right');

  // name plate
  text(ctx, `${s.name} ${card.value}`, x + w / 2, y + h - 30, 15, '#2a2f3d', 'center', '700');
  ctx.restore();
}

function drawScoreRibbon(ctx, score, target, x, y, w, label, color) {
  ctx.save();
  roundRect(ctx, x, y, w, 30, 15);
  ctx.fillStyle = PALETTE.panel;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, label, x + 12, y + 20, 13, PALETTE.muted, 'left', '600');
  // pips
  const startX = x + w - 18 - (target - 1) * 20;
  for (let i = 0; i < target; i += 1) {
    const px = startX + i * 20;
    ctx.beginPath();
    ctx.arc(px, y + 15, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = i < score ? color : 'rgba(255,255,255,0.10)';
    ctx.fill();
    if (i < score) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 10;
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }
  ctx.restore();
}

function drawTitle(ctx, t, best) {
  background(ctx, t);
  // ceremonial sigils
  elementSigil(ctx, 190, 560, 240, 'ember', 0.5);
  elementSigil(ctx, 1090, 160, 240, 'tide', 0.5);
  elementSigil(ctx, 1080, 600, 180, 'gale', 0.35);
  elementSigil(ctx, 200, 150, 180, 'stone', 0.35);

  // decorative card fan below the prompt pill (kept clear of the text)
  const fan = [
    { suit: 'ember', value: 7, rot: -0.22 },
    { suit: 'tide', value: 9, rot: -0.08 },
    { suit: 'gale', value: 4, rot: 0.08 },
    { suit: 'stone', value: 10, rot: 0.22 },
  ];
  for (const f of fan) {
    ctx.save();
    ctx.translate(W / 2, 640);
    ctx.rotate(f.rot);
    drawCard(ctx, f, -52, -150, 104, 150, {});
    ctx.restore();
  }

  // title plaque
  ctx.save();
  roundRect(ctx, W / 2 - 380, 128, 760, 190, 22);
  const plaque = ctx.createLinearGradient(0, 128, 0, 318);
  plaque.addColorStop(0, 'rgba(10,14,28,0.86)');
  plaque.addColorStop(1, 'rgba(20,27,49,0.72)');
  ctx.fillStyle = plaque;
  ctx.fill();
  ctx.strokeStyle = PALETTE.goldDim;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.shadowColor = 'rgba(255,107,61,0.6)';
  ctx.shadowBlur = 26;
  text(ctx, 'EMBER', W / 2 - 116, 232, 86, '#ff8a56', 'right', '800');
  ctx.shadowColor = 'rgba(79,195,247,0.6)';
  text(ctx, '&', W / 2, 222, 46, PALETTE.gold, 'center', '700');
  text(ctx, 'TIDE', W / 2 + 116, 232, 86, '#6fd0f7', 'left', '800');
  ctx.restore();
  text(ctx, '\u707c \u6f6e \u4e4b \u4e89', W / 2, 274, 26, PALETTE.text, 'center', '600');
  text(ctx, 'An elemental trick duel \u2014 take 5 tricks to claim the crown', W / 2, 300, 16, PALETTE.muted, 'center', '500');

  // prompt pill (pulsing)
  const pulse = 0.6 + 0.4 * Math.sin(t * 2.2);
  ctx.save();
  ctx.globalAlpha = pulse;
  roundRect(ctx, W / 2 - 170, 350, 340, 48, 24);
  ctx.fillStyle = 'rgba(244,213,141,0.14)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
  text(ctx, 'Press SPACE or click to begin', W / 2, 382, 18, PALETTE.gold, 'center', '700');

  if (best > 0) text(ctx, `Best win streak: ${best}`, W / 2, 690, 14, PALETTE.muted, 'center', '600');
  text(ctx, 'SPACE / click: start & play   \u2022   \u2190 \u2192 or 1\u20135: select card', W / 2, 712, 12, 'rgba(147,160,189,0.6)', 'center', '500');
}

function drawPlay(ctx, state, t) {
  background(ctx, t);

  // stone arena table
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(W / 2, H / 2 + 10, 470, 250, 0, 0, Math.PI * 2);
  const table = ctx.createRadialGradient(W / 2, H / 2 - 40, 40, W / 2, H / 2, 470);
  table.addColorStop(0, '#1b2b4a');
  table.addColorStop(0.7, PALETTE.arena);
  table.addColorStop(1, '#080d18');
  ctx.fillStyle = table;
  ctx.fill();
  ctx.strokeStyle = PALETTE.arenaRing;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(244,213,141,0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(W / 2, H / 2 + 10, 448, 232, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // header: rival ribbon + round + trump
  drawScoreRibbon(ctx, state.enemyScore, RULES.tricksToWin, W / 2 - 150, 18, 300, 'RIVAL', PALETTE.hp);
  text(ctx, `Round ${state.round} / ${RULES.roundsMax}`, 150, 40, 15, PALETTE.text, 'left', '700');
  const ts = SUITS[state.trump];
  text(ctx, `Trump: ${ts.name} ${ts.glyph}`, W - 150, 40, 15, ts.bright, 'right', '700');

  // rival hand (face down fan) at top, below the score ribbon
  const n = state.enemyHand.length;
  for (let i = 0; i < n; i += 1) {
    const x = W / 2 + (i - (n - 1) / 2) * 62 - 34;
    ctx.save();
    ctx.translate(x + 34, 168);
    ctx.rotate((i - (n - 1) / 2) * 0.03);
    drawCard(ctx, state.enemyHand[i], -34, -88, 68, 96, { faceDown: true });
    ctx.restore();
  }

  // last trick / played cards in the middle
  if (state.lastTrick) {
    const lt = state.lastTrick;
    drawCard(ctx, lt.enemyCard, W / 2 - 150, 250, 116, 160, {});
    drawCard(ctx, lt.playerCard, W / 2 + 34, 286, 116, 160, {});
    const wx = lt.winner === 'player' ? W / 2 + 92 : W / 2 - 92;
    text(ctx, lt.winner === 'player' ? '\u25b2' : '\u25bc', wx, 246, 26,
      lt.winner === 'player' ? '#7fe0a0' : '#ff8090', 'center', '800');
    text(ctx, lt.winner === 'player' ? 'YOU' : 'RIVAL', wx, 468, 13,
      lt.winner === 'player' ? '#7fe0a0' : '#ff8090', 'center', '700');
  } else {
    // awaiting first play
    for (let k = 0; k < 2; k += 1) {
      roundRect(ctx, W / 2 - 62 + k * 124, 300, 104, 146, 12);
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    text(ctx, 'Lead a card', W / 2, 340, 16, PALETTE.muted, 'center', '600');
  }

  // banner above the table
  if (state.banner) {
    ctx.save();
    ctx.globalAlpha = 0.92;
    roundRect(ctx, W / 2 - 160, 196, 320, 34, 17);
    ctx.fillStyle = PALETTE.panel;
    ctx.fill();
    ctx.restore();
    text(ctx, state.banner, W / 2, 220, 15, PALETTE.gold, 'center', '700');
  }

  // player score ribbon + instruction
  drawScoreRibbon(ctx, state.playerScore, RULES.tricksToWin, W / 2 - 150, H - 40, 300, 'YOU', '#7fe0a0');
  text(ctx, 'Choose a card \u2192', 150, H - 26, 14, PALETTE.muted, 'left', '600');

  // player hand (face up fan, selectable)
  const hn = state.playerHand.length;
  const cardW = 104, cardH = 150;
  const spread = Math.min(120, 620 / Math.max(1, hn));
  for (let i = 0; i < hn; i += 1) {
    const cx = W / 2 + (i - (hn - 1) / 2) * spread;
    const lifted = i === state.selected ? 26 : 0;
    const y = H - 196 - lifted;
    ctx.save();
    ctx.translate(cx, y + cardH);
    ctx.rotate((i - (hn - 1) / 2) * 0.018);
    drawCard(ctx, state.playerHand[i], -cardW / 2, -cardH, cardW, cardH,
      { selected: i === state.selected });
    ctx.restore();
  }
}

function drawEnd(ctx, won, state, t, best) {
  background(ctx, t);
  elementSigil(ctx, W / 2, H / 2, 460, won ? 'gale' : 'ember', 0.32);

  if (won) {
    // golden rays
    ctx.save();
    ctx.translate(W / 2, H / 2 - 20);
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = PALETTE.gold;
    for (let i = 0; i < 18; i += 1) {
      ctx.rotate(Math.PI / 9);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-16, -520);
      ctx.lineTo(16, -520);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.save();
  roundRect(ctx, W / 2 - 340, 150, 680, 400, 26);
  const plaque = ctx.createLinearGradient(0, 150, 0, 550);
  plaque.addColorStop(0, 'rgba(10,14,28,0.92)');
  plaque.addColorStop(1, 'rgba(20,27,49,0.86)');
  ctx.fillStyle = plaque;
  ctx.fill();
  ctx.strokeStyle = won ? PALETTE.gold : '#6a3346';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  const title = won ? 'VICTORY' : 'DEFEAT';
  ctx.save();
  ctx.shadowColor = won ? 'rgba(244,213,141,0.7)' : 'rgba(255,84,112,0.6)';
  ctx.shadowBlur = 30;
  text(ctx, title, W / 2, 300, 92, won ? PALETTE.gold : PALETTE.hp, 'center', '800');
  ctx.restore();
  text(ctx, won ? '\u51a0\u665c\u5728\u624b' : '\u51a0\u665c\u843d\u5165\u65c1\u624b', W / 2, 344, 26, PALETTE.text, 'center', '600');

  text(ctx, `You ${state.playerScore}  \u2014  ${state.enemyScore} Rival`, W / 2, 412, 30, PALETTE.text, 'center', '700');
  text(ctx, state.banner, W / 2, 448, 16, PALETTE.muted, 'center', '500');

  ctx.save();
  const pulse = 0.6 + 0.4 * Math.sin(t * 2.2);
  ctx.globalAlpha = pulse;
  roundRect(ctx, W / 2 - 160, 476, 320, 44, 22);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fill();
  ctx.restore();
  text(ctx, 'SPACE / click to play again', W / 2, 506, 17, PALETTE.gold, 'center', '700');
  if (best > 0) text(ctx, `Best win streak: ${best}`, W / 2, 590, 14, PALETTE.muted, 'center', '600');
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    ctx,
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const cw = Math.max(1, Math.round(rect.width * dpr));
      const ch = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      ctx.setTransform(cw / W, 0, 0, ch / H, 0, 0);
    },
    draw(state, screen, time, best) {
      this.resize();
      ctx.clearRect(0, 0, W, H);
      if (screen === SCREEN_TITLE) drawTitle(ctx, time, best);
      else if (screen === SCREEN_WIN || screen === SCREEN_LOSE) drawEnd(ctx, screen === SCREEN_WIN, state, time, best);
      else drawPlay(ctx, state, time);
    },
  };
}
