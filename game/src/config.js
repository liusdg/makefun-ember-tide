// Ember & Tide — an original elemental trick-duel.
// All tuning numbers and the palette live here. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule depends on the physical screen size.

export const FIELD = { width: 1280, height: 720 };

// Four elemental suits. Each has a name, a glyph, a base colour and a bright colour.
export const SUITS = {
  ember:  { key: 'ember',  name: 'Ember',  glyph: '\u2668', base: '#7a1f12', bright: '#ff6b3d', dark: '#3a0d06' },
  tide:   { key: 'tide',   name: 'Tide',   glyph: '\u2248', base: '#123f6b', bright: '#4fc3f7', dark: '#06223e' },
  gale:   { key: 'gale',   name: 'Gale',   glyph: '\u2191', base: '#1c5e46', bright: '#5fe0a0', dark: '#083122' },
  stone:  { key: 'stone',  name: 'Stone',  glyph: '\u25c6', base: '#5a4632', bright: '#e0b978', dark: '#2c2013' },
};
export const SUIT_KEYS = ['ember', 'tide', 'gale', 'stone'];

// A deck is 40 cards: values 1..10 in each of the four suits.
export const DECK_VALUES = 10;

export const RULES = {
  handSize: 5,       // cards dealt to each side
  tricksToWin: 5,    // first to this many trick points wins the duel
  roundsMax: 18,     // hard cap so a duel always ends
};

// When both play the same suit, the higher value takes the trick. The trump suit beats any
// non-trump card regardless of value; between two trumps the higher value wins.
export const TRUMP_ROTATION = ['ember', 'tide', 'gale', 'stone'];

export const PALETTE = {
  bgTop: '#0a0e1c',
  bgBottom: '#141b31',
  arena: '#101a2e',
  arenaRing: '#2a3b63',
  emberGlow: 'rgba(255,107,61,0.30)',
  tideGlow: 'rgba(79,195,247,0.28)',
  gold: '#f4d58d',
  goldDim: '#8a7442',
  text: '#eef2fb',
  muted: '#93a0bd',
  panel: 'rgba(12,18,34,0.82)',
  hp: '#ff5470',
  hpBack: '#3a1a26',
  selection: '#ffe08a',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

// Where the per-browser best streak is kept.
export const BEST_KEY = 'ember-tide.best';

// Accessibility: the status line announces each trick result to screen readers.
export const ANNOUNCE = {
  start: 'Duel begins. Choose a card to lead.',
  take: 'You take the trick.',
  lose: 'The rival takes the trick.',
  win: 'Victory. The crown is yours.',
  defeat: 'Defeat. The rival claims the crown.',
};
