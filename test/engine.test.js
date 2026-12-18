import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame, ranking, power} from '../src/engine.js';
import {bond, counters, duel} from '../src/rules.js';
import {ferry, describe} from '../examples/ferry.js';

const run = (actions, seed=42) => actions.reduce((s,a) => ferry.step(s,a).state, ferry.start(seed));
const sample = {
  id:'duel-v1', days:12, player:'a', owner:'b',
  cast:[
    {id:'a',name:'A',skill:10,potential:15,stance:'strike'},
    {id:'b',name:'B',skill:12,potential:12,stance:'guard'}
  ]
};
test('seed 42 locks duel math, RNG order and defender ties', () => {
  const original = ferry.start(42);
  const {state,events} = ferry.step(original,'duel/lu/guard');
  assert.deepEqual(original,ferry.start(42));
  assert.equal(state.seed,110225632);
  assert.deepEqual(events.map(e=>[e.attack,e.defense,e.edge,e.winner]),[[60,65,10,'lu'],[63,63,10,'lu']]);
  assert.equal(state.cast[0].bonds.lu,-12);
  assert.equal(state.cast[1].bonds.you,-12);
});
test('stance matrix and ownership transfer work in both directions', () => {
  for (const a in counters) for (const b in counters) {
    const s = ferry.start(12);
    s.cast[1].stance = b;
    s.cast[0].skill = 120;
    const log = [];
    duel(s,s.cast[0],s.cast[1],a,log);
    assert.equal(log[0].edge,a === b ? 0 : counters[a]===b ? 10 : -10);
    assert.deepEqual(log[1],{type:'transfer',from:'lu',to:'you'});
    assert.equal(s.owner,'you');
    assert.equal(power(s,s.cast[0]),126);
    s.cast[0].skill = 10;
    duel(s,s.cast[0],s.cast[1],a,log);
    assert.equal(s.owner,'lu');
  }
});
test('two favors unlock a lesson, limited by teacher skill', () => {
  const s = run(['help/lu','help/lu']);
  assert.ok(ferry.choices(s).includes('study/lu'));
  assert.equal(ferry.step(s,'study/lu').state.cast[0].skill,55);
  assert.ok(!ferry.choices(ferry.start()).includes('study/lu'));
});
test('character inputs are copied and stat caps enforced', () => {
  const input = structuredClone(sample);
  const game = createGame(input);
  input.cast[0].name = 'Changed';
  let s = game.start(0);
  for (let i=0;i<2;i++) s = game.step(s,'train').state;
  assert.equal(s.cast[0].name,'A');
  assert.equal(s.cast[0].skill,15);
  assert.ok(!game.choices(s).includes('train'));
  bond(...s.cast,500);
  assert.equal(s.cast[1].bonds.a,100);
  bond(...s.cast,-500);
  assert.equal(s.cast[1].bonds.a,-100);
});
test('replay reconstructs live campaign, preserves the next turn and omits injected state', () => {
  const s = run(['train','help/lu','rest']);
  const raw = ferry.save(s);
  const restored = ferry.load(raw);
  assert.deepEqual(restored,s);
  assert.equal(ferry.load(JSON.stringify({...JSON.parse(raw),owner:'bogus'})).owner,s.owner);
  assert.deepEqual(ferry.step(restored,'duel/shi/strike'),ferry.step(s,'duel/shi/strike'));
  assert.throws(()=>createGame(sample).load(raw));
});
test('invalid characters and scenarios are rejected', () => {
  for (const bad of [null,{days:0},{days:366},{owner:'nobody'},{player:'nobody'},{cast:[]},{id:'constructor'}])
    assert.throws(()=>createGame(bad && {...sample,...bad}));
  for (const bad of [{id:'b'},{stance:'__proto__'},{potential:2},{name:''},{skill:NaN},{id:'toString'}])
    assert.throws(()=>createGame({...sample,cast:[{...sample.cast[0],...bad},sample.cast[1]]}));
});
test('reject malformed or impossible replays', () => {
  const data = JSON.parse(ferry.save(ferry.start()));
  for (const seed of [-1,0.1,2**32,'4',null]) assert.throws(()=>ferry.start(seed));
  for (const patch of [{seed:undefined},{version:4},{actions:['train/unknown']},
    {actions:['study/lu']},{actions:['duel/you/feint']},{actions:Array(8).fill('rest')}])
    assert.throws(()=>ferry.load(JSON.stringify({...data,...patch})));
  for (const text of [null,'{','null',' '.repeat(32769)]) assert.throws(()=>ferry.load(text));
});
test('observe, befriend and challenge reach all endings, terminal states reject input', () => {
  const seen = new Set();
  for (let seed=0;seed<40;seed++) {
    for (const tactic of ['rest','help','train']) {
      let state = ferry.start(seed);
      while (!state.ending) {
        const options = ferry.choices(state);
        let action = tactic === 'help' ? 'help/'+state.owner : tactic;
        if (tactic==='train' && state.day===5) action='duel/lu/guard';
        const next = ferry.step(state,options.includes(action)?action:'rest');
        state = next.state;
        for (const e of next.events) assert.ok(describe(e,state));
        for (const actor of state.cast) for(const [id,value] of Object.entries(actor.bonds))
          assert.equal(state.cast.find(n=>n.id===id).bonds[actor.id],value);
      }
      assert.equal(state.day,7);
      seen.add(state.ending);
      assert.deepEqual(ferry.choices(state),[]);
      assert.throws(()=>ferry.step(state,'rest'));
    }
  }
  assert.deepEqual([...seen].sort(),['ally','holder','lost']);
});
test('views do not mutate state or consume a random draw', () => {
  const s = ferry.start(0xffffffff);
  const copy = structuredClone(s);
  const list = ranking(s);
  list[0].score = -1;
  assert.equal(ranking(s)[0].score,65);
  assert.deepEqual(s,copy);
});

test('a trusted NPC at potential does not attack the only ally', () => {
  const game = createGame(sample);
  const state = game.start(9);
  bond(...state.cast,40);
  const next = game.step(state,'rest');
  assert.deepEqual(next.events,[{type:'rest',actor:'a'},{type:'rest',actor:'b'}]);
});

test('longest identifiers and full year fit a replay', () => {
  const target='b'.repeat(32);
  const game=createGame({...sample,days:365,owner:target,cast:[sample.cast[0],{...sample.cast[1],id:target}]});
  let state=game.start(7);
  for(let i=0;i<365;i++) state=game.step(state,'duel/'+target+'/strike').state;
  assert.deepEqual(game.load(game.save(state)),state);
});
