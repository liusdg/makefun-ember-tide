// Pure rules engine for Ember & Tide. No DOM here: the renderer and the shot stage both drive
// this same world, so a screenshot is a genuinely played frame, never a painted fake.

import { DECK_VALUES, RULES, SUIT_KEYS, TRUMP_ROTATION } from './config.js';
import { shuffle } from './random.js';

export const EVENT_TRICK = 1;
export const EVENT_WIN = 2;
export const EVENT_LOSE = 4;

function buildDeck() {
  const deck = [];
  for (const suit of SUIT_KEYS) {
    for (let v = 1; v <= DECK_VALUES; v += 1) deck.push({ suit, value: v, id: `${suit}-${v}` });
  }
  return deck;
}

// Does card a beat card b, given the round's trump suit?
function beats(a, b, trump) {
  const aTrump = a.suit === trump;
  const bTrump = b.suit === trump;
  if (aTrump && !bTrump) return true;
  if (!aTrump && bTrump) return false;
  if (a.suit === b.suit) return a.value > b.value;
  // Neither is trump and suits differ: the leading suit wins.
  return a.suit === b.suit ? a.value > b.value : false;
}

// Resolve a trick when the lead suit is known. Trump beats lead; otherwise lead suit wins.
function resolveTrick(lead, follow, trump) {
  const leadIsTrump = lead.suit === trump;
  const followIsTrump = follow.suit === trump;
  if (followIsTrump && !leadIsTrump) return { winner: 'player', card: follow };
  if (leadIsTrump && !followIsTrump) return { winner: 'enemy', card: lead };
  if (lead.suit === follow.suit) {
    return follow.value > lead.value
      ? { winner: 'player', card: follow }
      : { winner: 'enemy', card: lead };
  }
  // follow did not follow suit and is not trump: lead keeps the trick.
  return { winner: 'enemy', card: lead };
}

export function createWorld(rng) {
  const deck = shuffle(buildDeck(), rng);
  const state = {
    playerHand: deck.slice(0, RULES.handSize),
    enemyHand: deck.slice(RULES.handSize, RULES.handSize * 2),
    stock: deck.slice(RULES.handSize * 2),
    playerScore: 0,
    enemyScore: 0,
    round: 1,
    trump: TRUMP_ROTATION[0],
    lead: null,          // { card, side } for the current half-trick
    playerPlayed: null,
    enemyPlayed: null,
    lastTrick: null,     // { winner, playerCard, enemyCard }
    banner: '',
    over: false,
    won: false,
    selected: -1,
  };

  function draw(side) {
    const hand = side === 'player' ? state.playerHand : state.enemyHand;
    if (state.stock.length > 0 && hand.length < RULES.handSize) hand.push(state.stock.pop());
  }

  function chooseEnemyCard() {
    const hand = state.enemyHand;
    if (hand.length === 0) return null;
    // A modest strategy: if the player has led, try to beat with the lowest winning card;
    // otherwise lead the highest non-trump card. Deterministic, no hidden state.
    let best = 0;
    if (state.lead && state.lead.side === 'player') {
      const lead = state.lead.card;
      let pick = -1;
      for (let i = 0; i < hand.length; i += 1) {
        if (beats(hand[i], lead, state.trump) && (pick === -1 || hand[i].value < hand[pick].value)) pick = i;
      }
      best = pick === -1 ? hand.findIndex((c) => c.value === Math.min(...hand.map((x) => x.value))) : pick;
    } else {
      for (let i = 0; i < hand.length; i += 1) {
        if (hand[i].value > hand[best].value) best = i;
      }
    }
    return best < 0 ? 0 : best;
  }

  // The player plays hand[index]; the enemy answers; the trick is scored.
  function playPlayer(index) {
    if (state.over || index < 0 || index >= state.playerHand.length) return 0;
    const playerCard = state.playerHand.splice(index, 1)[0];
    state.playerPlayed = playerCard;
    if (!state.lead) state.lead = { card: playerCard, side: 'player' };

    const eIdx = chooseEnemyCard();
    const enemyCard = state.enemyHand.splice(eIdx, 1)[0];
    state.enemyPlayed = enemyCard;

    let winner;
    if (state.lead.side === 'player') winner = resolveTrick(playerCard, enemyCard, state.trump).winner;
    else winner = 'player'; // enemy led earlier (not used in current flow)

    if (winner === 'player') state.playerScore += 1;
    else state.enemyScore += 1;

    state.lastTrick = { winner, playerCard, enemyCard };
    state.banner = winner === 'player' ? 'You take the trick' : 'Rival takes the trick';

    draw('player');
    draw('enemy');
    state.selected = -1;
    state.lead = null;
    state.playerPlayed = null;
    state.enemyPlayed = null;

    let events = EVENT_TRICK;

    if (state.playerScore >= RULES.tricksToWin) {
      state.over = true;
      state.won = true;
      state.banner = 'The crown is yours';
      events |= EVENT_WIN;
    } else if (state.enemyScore >= RULES.tricksToWin) {
      state.over = true;
      state.won = false;
      state.banner = 'The rival claims the crown';
      events |= EVENT_LOSE;
    } else if (state.round >= RULES.roundsMax || state.stock.length === 0) {
      state.over = true;
      state.won = state.playerScore > state.enemyScore;
      state.banner = state.won ? 'You lead on points' : 'Rival leads on points';
      events |= state.won ? EVENT_WIN : EVENT_LOSE;
    } else {
      state.round += 1;
      state.trump = TRUMP_ROTATION[(state.round - 1) % TRUMP_ROTATION.length];
    }
    return events;
  }

  function reset() {
    const fresh = shuffle(buildDeck(), rng);
    state.playerHand = fresh.slice(0, RULES.handSize);
    state.enemyHand = fresh.slice(RULES.handSize, RULES.handSize * 2);
    state.stock = fresh.slice(RULES.handSize * 2);
    state.playerScore = 0;
    state.enemyScore = 0;
    state.round = 1;
    state.trump = TRUMP_ROTATION[0];
    state.lead = null;
    state.playerPlayed = null;
    state.enemyPlayed = null;
    state.lastTrick = null;
    state.banner = '';
    state.over = false;
    state.won = false;
    state.selected = -1;
  }

  return { state, playPlayer, reset, chooseEnemyCard, beats };
}
