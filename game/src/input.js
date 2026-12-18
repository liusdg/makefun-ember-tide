// Input: mouse clicks (with hover) and keyboard. Exposes queued actions to main.js.

export const ACTION_CONFIRM = 1;   // Space / Enter / click empty space on title/end
export const ACTION_PLAY = 2;      // a card was clicked; index in .index
export const ACTION_LEFT = 4;
export const ACTION_RIGHT = 8;

export function createInput(canvas, fieldWidth) {
  const pending = [];
  let hover = -1;
  let hoverCount = 0;

  function setHover(i) {
    hover = i;
    hoverCount = pending.length;
  }

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    // Card hit region is the player's fan near the bottom.
    const hn = window.__handCount || 0;
    if (hn === 0) { setHover(-1); return; }
    const spread = Math.min(120, 620 / Math.max(1, hn));
    const cardW = 104;
    let found = -1;
    for (let i = 0; i < hn; i += 1) {
      const cx = fieldWidth / 2 + (i - (hn - 1) / 2) * spread;
      const x = (event.clientX - rect.left) / rect.width * fieldWidth;
      const y = (event.clientY - rect.top) / rect.height * 720;
      const lifted = i === hover ? 26 : 0;
      const top = 720 - 196 - lifted;
      if (x >= cx - cardW / 2 && x <= cx + cardW / 2 && y >= top && y <= top + 150) found = i;
    }
    setHover(found);
  });

  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width * fieldWidth;
    const y = (event.clientY - rect.top) / rect.height * 720;
    const hn = window.__handCount || 0;
    if (hn > 0 && y > 720 - 210) {
      const spread = Math.min(120, 620 / Math.max(1, hn));
      const cardW = 104;
      for (let i = 0; i < hn; i += 1) {
        const cx = fieldWidth / 2 + (i - (hn - 1) / 2) * spread;
        if (x >= cx - cardW / 2 && x <= cx + cardW / 2 && y >= 720 - 230) {
          pending.push({ type: ACTION_PLAY, index: i });
          return;
        }
      }
    }
    pending.push({ type: ACTION_CONFIRM });
  });

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space' || event.code === 'Enter') {
      event.preventDefault();
      pending.push({ type: ACTION_CONFIRM });
    } else if (event.code === 'ArrowLeft') {
      pending.push({ type: ACTION_LEFT });
    } else if (event.code === 'ArrowRight') {
      pending.push({ type: ACTION_RIGHT });
    } else if (event.code >= 'Digit1' && event.code <= 'Digit5') {
      pending.push({ type: ACTION_PLAY, index: Number(event.code.slice(5)) - 1 });
    }
  });

  return {
    get hover() { return hoverCount === pending.length ? hover : -1; },
    take() { return pending.splice(0); },
    setHandCount(n) { window.__handCount = n; },
  };
}
