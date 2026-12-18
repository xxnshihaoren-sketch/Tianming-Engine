// Compare two compatible builds against the same input. Report the first
// changed event, state or newly rejected action instead of only the ending.
function firstChange(a, b, path) {
  if (Object.is(a,b)) return null;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' ||
      Array.isArray(a) !== Array.isArray(b)) return {path, before:a, after:b};
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) {
    const diff = firstChange(a[key], b[key], path + '.' + key);
    if (diff) return diff;
  }
  return null;
}

export function compareReplay(reference, candidate, raw) {
  const {initialSeed, actions} = reference.load(raw);
  let left = reference.start(initialSeed);
  let right = candidate.start(initialSeed);
  const initial = firstChange(left, right, 'state');
  if (initial) return {day:0, ...initial};
  for (const [i, action] of actions.entries()) {
    if (!candidate.choices(right).includes(action))
      return {day:i+1, action, path:'legal', before:true, after:false};
    const a = reference.step(left,action);
    const b = candidate.step(right,action);
    const change = firstChange(a.events,b.events,'events') || firstChange(a.state,b.state,'state');
    if (change) return {day:i+1, action, ...change};
    left = a.state;
    right = b.state;
  }
  return null;
}
