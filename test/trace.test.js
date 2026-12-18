import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ferry} from '../examples/ferry.js';
import {compareReplay} from '../src/trace.js';

const raw=JSON.stringify({version:1,scenario:'ferry-v1',seed:42,actions:['help/lu','help/lu','study/lu']});
test('same build, including replay after serialization',()=>{
  assert.equal(compareReplay(ferry,ferry,raw),null);
  assert.throws(()=>compareReplay(ferry,ferry,'{}'));
});
test('reports the first illegal action after an otherwise valid prefix',()=>{
  const candidate={...ferry,choices:s=>ferry.choices(s).filter(a=>!a.startsWith('study/'))};
  assert.deepEqual(compareReplay(ferry,candidate,raw),{
    day:3,action:'study/lu',path:'legal',before:true,after:false
  });
});
test('reports seed drift or changed events even if the winner is unaffected',()=>{
  const candidate={...ferry,start:seed=>({...ferry.start(seed),seed:0})};
  assert.equal(compareReplay(ferry,candidate,raw).day,0);
  for (const [scope,path] of [['events','events.0.actor'],['state','state.cast.0.skill']]) {
    const altered={...ferry,step(s,a){
      const result=ferry.step(s,a);
      if(scope==='events') result.events[0].actor='wrong';
      else result.state.cast[0].skill++;
      return result;
    }};
    const change=compareReplay(ferry,altered,raw);
    assert.equal(change.day,1);
    assert.equal(change.path,path);
  }
});
