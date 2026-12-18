import { ferry, describe, forms, prologue, endings } from '../examples/ferry.js';
import { power } from '../src/engine.js';

const get = id => document.getElementById(id);
const key = 'tianming-demo:ferry-v1';
let state = ferry.start(42);
let selected = 'lu';
const history = [];
get('goal').textContent = prologue;

function button(label, fn) {
  const el = document.createElement('button');
  el.type = 'button';
  el.textContent = label;
  el.onclick = fn;
  return el;
}

function advance(action) {
  const result = ferry.step(state,action);
  state = result.state;
  history.unshift('第' + state.day + '日 · ' + result.events.map(e=>describe(e,state)).join(''));
}

function render() {
  const actor = id => state.cast.find(a=>a.id===id);
  const me = actor(state.player);
  const target = actor(selected);
  const trust = me.bonds[selected] ?? 0;
  const choices = ferry.choices(state);
  get('day').textContent = state.ending ? '渡价已定' : '第 ' + (state.day+1) + ' / 7 日';
  get('log').textContent = history[0] || '卢半篙在船头等你。先替他扛两趟包，可以讨教一招。';
  get('end').textContent = endings[state.ending] ?? '';
  get('stats').textContent = '功力 ' + me.skill + '　疲劳 ' + me.fatigue + '　实力 ' +
    power(state,me) + '　持牌 · ' + actor(state.owner).name;
  get('targets').replaceChildren(...state.cast.filter(a=>a!==me).map(a=>{
    const el = button(a.name,()=>{selected=a.id;render();});
    el.setAttribute('aria-pressed',String(a.id===selected));
    const info = document.createElement('span');
    info.textContent = forms[a.stance] + ' · 实力 ' + power(state,a);
    const relation = document.createElement('b');
    relation.textContent = '交情 ' + (me.bonds[a.id] ?? 0);
    el.append(info,relation);
    return el;
  }));
  get('against').textContent = state.ending ? '江湖再会' : '与' + target.name + '过招';
  get('hint').textContent = state.ending ? '用同一种子重开，试试另一条路。' :
    '帮工交情 +20，满 40 可向功力更高者讨教。练功 +3，歇息清疲劳。比武交情 −12。' +
    (trust>=40?'这位朋友不会主动挑战你。':'');
  const options = Object.entries(forms).map(([s,label])=>['duel/'+selected+'/'+s,label+'招']);
  options.push(['help/'+selected,'帮工'], ['study/'+selected,'讨教'], ['train','练功'], ['rest','歇息']);
  get('actions').replaceChildren(...(state.ending?[]:options.map(([action,label])=>{
    const el = button(label,()=>{advance(action);persist();render();});
    el.disabled = !choices.includes(action);
    return el;
  })));
  get('ranks').replaceChildren(...ferry.ranking(state).map((a,i)=>{
    const span=document.createElement('span');
    span.textContent=(i+1)+' '+a.name+' '+a.score;
    return span;
  }));
  get('history').replaceChildren(...history.map(text=>{
    const p=document.createElement('p');p.textContent=text;return p;
  }));
}

function persist() {
  get('error').textContent='';
  get('code').value=ferry.save(state);
  try { localStorage.setItem(key,get('code').value); }
  catch { get('error').textContent='自动保存不可用，请复制回放码。'; }
}

function resume(raw) {
  const checked=ferry.load(raw);
  state=ferry.start(checked.initialSeed);
  selected='lu';
  history.length=0;
  for (const action of checked.actions) advance(action);
  get('seed').value=String(checked.initialSeed);
}

get('restore').onclick=()=>{
  try { resume(get('code').value);persist();render(); }
  catch { get('error').textContent='回放码无效，原进度保留。'; }
};
get('resetCode').onclick=()=>{get('code').value=ferry.save(state);};
get('restart').onclick=()=>{
  const seed=get('seed').value.trim();
  if (!/^\d+$/.test(seed) || Number(seed)>4294967295) {
    get('error').textContent='种子应为 0 至 4294967295 的整数。';return;
  }
  if (state.day && !state.ending && !confirm('重开会替换当前进度，继续吗？')) return;
  resume(ferry.save(ferry.start(Number(seed))));persist();render();
};
try {
  const raw=localStorage.getItem(key);
  if(raw) resume(raw);
} catch { get('error').textContent='暂时无法读取上一次进度。'; }
get('code').value=ferry.save(state);
render();
