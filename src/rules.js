// The v5.3.2 world generator uses the same 32-bit LCG. Never consume it in a view.
export function draw(state, count) {
  state.seed = (Math.imul(1664525, state.seed) + 1013904223) >>> 0;
  return Math.floor(state.seed / 4294967296 * count);
}

export const clamp = (n, min, max) => Math.max(min, Math.min(n, max));

export function bond(a, b, delta) {
  const value = clamp((a.bonds[b.id] ?? 0) + delta, -100, 100);
  a.bonds[b.id] = b.bonds[a.id] = value;
}

export function power(state, actor) {
  return actor.skill + (actor.id === state.owner ? 8 : 0) - actor.fatigue;
}

export function ranking(state) {
  return state.cast.map(a => ({
    id: a.id, name: a.name,
    score: power(state, a) + Math.round(Math.min(140, a.fame * 0.36))
  })).sort((a, b) => b.score - a.score);
}

// Each stance beats exactly one other stance. Compare in integer units.
export const counters = Object.freeze({ strike: 'feint', feint: 'guard', guard: 'strike' });

export function duel(state, challenger, rival, stance, log) {
  const edge = stance === rival.stance ? 0 : counters[stance] === rival.stance ? 10 : -10;
  const attack = power(state, challenger) + edge + draw(state, 11);
  const defense = power(state, rival) + draw(state, 11);
  const [winner, loser] = attack > defense ? [challenger, rival] : [rival, challenger];
  winner.fame += 6;
  loser.fame = Math.max(0, loser.fame - 3);
  winner.fatigue += 2;
  loser.fatigue += 5;
  bond(challenger, rival, -12);
  log.push({ type: 'duel', actor: challenger.id, target: rival.id, stance,
    edge, attack, defense, winner: winner.id });
  if (loser.id === state.owner) {
    state.owner = winner.id;
    log.push({ type: 'transfer', from: loser.id, to: winner.id });
  }
}
