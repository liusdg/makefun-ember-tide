// Deterministic PRNG so a ?seed=N always rebuilds the exact same duel and screenshots.

export function createRandom(seed) {
  let s = (seed >>> 0) || 0x9e3779b9;
  return function next() {
    // xorshift32
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

// Fisher-Yates with the supplied rng. Returns a new array.
export function shuffle(input, rng) {
  const out = input.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
