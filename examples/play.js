import {createInterface} from 'node:readline/promises';
import {ferry, describe, prologue, endings, forms} from './ferry.js';

const input = createInterface({input:process.stdin, output:process.stdout});
let state = ferry.start(Number(process.argv[2] ?? 42));
console.log(prologue, '刚克巧，巧克守，守克刚。相克 ±10，平手守方胜。');
try {
  while (!state.ending) {
    console.table(state.cast.map(a => ({
      id:a.id, 人物:a.name, 招路:forms[a.stance], 功力:a.skill,
      疲劳:a.fatigue, 交情:a.bonds.you ?? 0, 铜牌:a.id === state.owner
    })));
    const choices = ferry.choices(state);
    console.log(choices.map((a,i) => i + ' ' + a).join('  '));
    const answer = (await input.question('第' + (state.day+1) + '日 · 输入序号，q 退出 > ')).trim();
    if (answer === 'q') break;
    const action = choices[answer];
    if (!choices.includes(action)) continue;
    const result = ferry.step(state, action);
    state = result.state;
    for (const e of result.events) console.log(describe(e,state));
  }
  if (state.ending) console.log(endings[state.ending]);
  console.log(ferry.save(state));
} finally { input.close(); }
