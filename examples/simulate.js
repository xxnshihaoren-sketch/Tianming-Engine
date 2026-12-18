import assert from 'node:assert/strict';
import {ferry} from './ferry.js';

const count = Number(process.argv[2] ?? 256);
if (!Number.isInteger(count) || count < 1 || count > 10000)
  throw RangeError('Supply 1 to 10000 seeds');

const policies = {
  watch: () => 'rest',
  aid: s => s.owner === s.player ? 'rest' : 'help/' + s.owner,
  contest: s => {
    if (s.day < 4) return 'train';
    if (s.owner === s.player) return 'rest';
    const holder = s.cast.find(a => a.id === s.owner);
    return 'duel/' + s.owner + '/' + ({guard:'feint', feint:'strike', strike:'guard'})[holder.stance];
  }
};
for (const [policy, choose] of Object.entries(policies)) {
  const endings = {holder:0, ally:0, lost:0};
  let transfers = 0;
  for (let i = 0; i < count; i++) {
    // Spread neighboring seed numbers over the uint32 range.
    let state = ferry.start(Math.imul(i, 2654435761) >>> 0);
    while (!state.ending) {
      const action = choose(state);
      const result = ferry.step(state, ferry.choices(state).includes(action) ? action : 'rest');
      state = result.state;
      transfers += result.events.filter(e => e.type === 'transfer').length;
      assert.equal(state.cast.filter(a => a.id === state.owner).length, 1);
      assert.ok(state.cast.every(a => a.skill <= a.potential && a.fatigue >= 0 && a.fatigue <= 15));
    }
    assert.deepEqual(ferry.load(ferry.save(state)), state);
    endings[state.ending]++;
  }
  console.log(JSON.stringify({policy, count, endings, transfers}));
}
