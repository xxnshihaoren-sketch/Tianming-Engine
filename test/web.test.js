import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';

function open(html, storage) {
  const element = () => ({
    textContent:'', value:'', children:[],
    setAttribute(k,v) { this[k]=v; },
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children=nodes; }
  });
  const nodes=Object.fromEntries([...html.matchAll(/ id="(\w+)"/g)].map(m=>[m[1],element()]));
  const document={getElementById:id=>nodes[id],createElement:element};
  const script=html.split('<script>')[1].split('</script>')[0];
  vm.runInNewContext(script,{document,localStorage:storage,structuredClone,confirm:()=>true});
  return nodes;
}

test('standalone bundle works offline, reloads and rejects a broken code without overwriting', () => {
  execFileSync(process.execPath,['tools/build.js']);
  const html=readFileSync('build/index.html','utf8');
  assert.doesNotMatch(html,/<script[^>]+src=|https?:\/\//);
  const db=new Map();
  const storage={getItem:k=>db.get(k), setItem:(k,v)=>db.set(k,v)};
  let view=open(html,storage);
  const act = label => {
    const btn=view.actions.children.find(el=>el.textContent===label);
    assert.equal(btn.disabled,false);
    btn.onclick();
  };
  act('帮工');act('帮工');act('讨教');
  const code=view.code.value;
  view=open(html,storage);
  assert.equal(view.code.value,code);
  assert.equal(view.history.children.length,3);
  view.code.value='broken';
  view.restore.onclick();
  assert.match(view.error.textContent,/无效/);
  assert.equal([...db.values()][0],code);
  for(let i=0;i<4;i++)act('歇息');
  assert.ok(view.end.textContent);
  assert.equal(view.actions.children.length,0);
  view.seed.value='0';
  view.restart.onclick();
  assert.equal(view.end.textContent,'');
  view.code.value=code;
  view.restore.onclick();
  assert.equal(view.code.value,code);
  const blocked=open(html,{});
  blocked.actions.children[0].onclick();
  assert.match(blocked.error.textContent,/不可用/);
});
