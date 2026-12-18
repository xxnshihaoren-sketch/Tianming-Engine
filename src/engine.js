import { bond, clamp, counters, draw, duel, ranking } from './rules.js';
export { ranking, power, counters } from './rules.js';

const VERSION = 1;
const idPattern = /^[a-z][a-z0-9_-]{0,31}$/;
const validId = id => typeof id === 'string' && idPattern.test(id) && !(id in Object.prototype);
function requireValue(condition, message) {
  if (!condition) throw new TypeError(message);
}

function validateGame(game) {
  requireValue(game && validId(game.id), 'Invalid scenario id');
  requireValue(Number.isInteger(game.days) && game.days >= 1 && game.days <= 365, 'Invalid days');
  requireValue(Array.isArray(game.cast) && game.cast.length >= 2 && game.cast.length <= 64, 'Invalid cast');
  const ids = new Set();
  for (const a of game.cast) {
    requireValue(a && validId(a.id) && !ids.has(a.id), 'Invalid or duplicate actor');
    ids.add(a.id);
    requireValue(typeof a.name === 'string' && a.name.trim(), 'Invalid name');
    requireValue(typeof a.stance === 'string' && Object.hasOwn(counters, a.stance), 'Invalid stance');
    requireValue(['skill','potential'].every(k => Number.isInteger(a[k]))
      && a.skill >= 1 && a.skill <= a.potential && a.potential <= 200, 'Invalid skill or potential');
  }
  requireValue(ids.has(game.owner) && ids.has(game.player), 'Unknown owner or player');
}

export function createGame(scenario) {
  validateGame(scenario);
  // Copy only scenario inputs. Runtime fields cannot be injected through a character record.
  const { id, days, player, owner } = scenario;
  const cast = scenario.cast.map(({id, name, skill, potential, stance}) =>
    ({id, name, skill, potential, stance}));

  function start(seed = 1) {
    requireValue(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff, 'Invalid seed');
    return {
      scenario: id, initialSeed: seed, seed, day: 0, owner, player,
      cast: cast.map(a => ({...a, fame: 0, fatigue: 0, bonds: {}})),
      actions: [], ending: null
    };
  }

  function choices(state) {
    requireValue(state.scenario === id, 'Wrong scenario');
    if (state.ending) return [];
    const me = state.cast.find(a => a.id === player);
    const list = ['rest'];
    if (me.skill < me.potential) list.push('train');
    for (const other of state.cast) {
      if (other === me) continue;
      const trust = me.bonds[other.id] ?? 0;
      if (trust < 100) list.push('help/' + other.id);
      if (trust >= 40 && other.skill > me.skill && me.skill < me.potential)
        list.push('study/' + other.id);
      for (const stance of Object.keys(counters)) list.push('duel/' + other.id + '/' + stance);
    }
    return list;
  }

  function step(state, action) {
    requireValue(choices(state).includes(action), 'Illegal action: ' + String(action));
    const next = structuredClone(state);
    const log = [];
    const me = next.cast.find(a => a.id === player);
    const [verb, target, stance] = action.split('/');
    const other = next.cast.find(a => a.id === target);
    next.day++;
    next.actions.push(action);

    function train(actor, amount, mentor) {
      const before = actor.skill;
      actor.skill = Math.min(actor.potential, actor.skill + amount);
      actor.fatigue += 3;
      log.push({type: 'train', actor: actor.id, gain: actor.skill - before, mentor: mentor ?? null});
    }

    if (verb === 'rest') {
      me.fatigue = 0;
      log.push({type: 'rest', actor: player});
    } else if (verb === 'train') {
      train(me, 3);
    } else if (verb === 'help') {
      bond(me, other, 20);
      other.fatigue = Math.max(0, other.fatigue - 4);
      me.fame += 2;
      log.push({type: 'help', actor: player, target});
    } else if (verb === 'study') {
      train(me, Math.min(7, other.skill - me.skill), target);
    } else {
      duel(next, me, other, stance, log);
    }

    // One NPC initiative per day. Rivals prefer the holder or a stronger adversary.
    const pool = next.cast.filter(a => a !== me);
    const npc = pool[draw(next, pool.length)];
    const rivals = next.cast.filter(a => a !== npc && (npc.bonds[a.id] ?? 0) < 40);
    const priority = a => (a.id === next.owner ? 35 : 0) + a.skill - (npc.bonds[a.id] ?? 0);
    const rival = rivals.sort((a, b) => priority(b) - priority(a))[0];
    if (npc.fatigue >= 6) {
      npc.fatigue = 0;
      log.push({type: 'rest', actor: npc.id});
    } else if (rival && (npc.skill === npc.potential || draw(next, 100) < 52)) {
      duel(next, npc, rival, npc.stance, log);
    } else if (npc.skill < npc.potential) {
      train(npc, 1 + draw(next, 3));
    } else {
      log.push({type: 'rest', actor: npc.id});
      npc.fatigue = 0;
    }
    for (const a of next.cast) a.fatigue = clamp(a.fatigue - 1, 0, 15);
    if (next.day === days) {
      const trust = me.bonds[next.owner] ?? 0;
      next.ending = next.owner === player ? 'holder' : trust >= 40 ? 'ally' : 'lost';
    }
    return { state: next, events: log };
  }

  function save(state) {
    requireValue(state.scenario === id, 'Wrong scenario');
    return JSON.stringify({version: VERSION, scenario: id, seed: state.initialSeed, actions: state.actions});
  }

  function load(text) {
    requireValue(typeof text === 'string' && text.length <= 32768, 'Invalid replay size');
    const data = JSON.parse(text);
    requireValue(data?.version === VERSION && data.scenario === id, 'Unknown version or scenario');
    requireValue(Object.hasOwn(data, 'seed') && Array.isArray(data.actions)
      && data.actions.length <= days, 'Invalid replay');
    return data.actions.reduce((state, action) => step(state, action).state, start(data.seed));
  }

  return Object.freeze({ start, choices, step, save, load, ranking });
}
