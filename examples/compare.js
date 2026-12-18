import {ferry} from './ferry.js';
import {compareReplay} from '../src/trace.js';

// Reproduce a regression where a UI refactor hides a legal lesson.
const candidate = {
  ...ferry,
  choices(state) {
    return ferry.choices(state).filter(a => !a.startsWith('study/'));
  }
};
const replay = '{"version":1,"scenario":"ferry-v1","seed":42,"actions":["help/lu","help/lu","study/lu"]}';
console.log(compareReplay(ferry, candidate, replay));
