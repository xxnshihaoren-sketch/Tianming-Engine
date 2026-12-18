# Rules and API · 0.1

Use ES modules with structuredClone. The library has no DOM access, implicit clock, fetch or global mutable world. Pass only state returned by this instance. Application code owns display, storage and story text.

## A minimal custom scenario

```js
import {createGame} from './src/engine.js';
const game = createGame({
  id:'ford-v1', days:3, player:'ren', owner:'gu',
  cast:[
    {id:'ren', name:'任', skill:48, potential:60, stance:'guard'},
    {id:'gu', name:'顾', skill:53, potential:55, stance:'strike'}
  ]
});
const start = game.start(7);
const {state, events} = game.step(start, 'duel/gu/guard');
console.log(events, game.ranking(state));
const restored = game.load(game.save(state));
console.log(game.choices(restored));
```

IDs are lowercase ASCII with digits, underscores and hyphens, start with a letter, exclude inherited object names and span 1–32 characters. Choose a distinct scenario ID for changed rules, roster, attributes or order. The engine validates IDs and copies the cast. Days range from 1 to 365. Use 2–64 characters, unique actor IDs, nonblank names and integers 1 ≤ skill ≤ potential ≤ 200. Owner and player must be present. Cast order resolves stable ties and affects seeded NPC choices.

| Call | Result |
| --- | --- |
| start(seed = 1) | Fresh state. Unsigned 32-bit integer including zero. |
| choices(state) | Available action strings in stable order. Empty on completion. |
| step(state, action) | New state and ordered events. Invalid choices throw TypeError before any draw. |
| ranking(state) | Descending array of id, name, score. Does not advance time. |
| save(state) | JSON string of version, scenario, seed and actions only. |
| load(text) | Replays all legal actions. Rejects unsupported saves. JSON syntax errors propagate. |
| power(state, actor) | Skill plus 8 for the holder, minus fatigue. Exported from src/engine.js. |
| compareReplay(left, right, text) | From src/trace.js. Returns null if the replay matches, else first differing day, path, before and after, plus action after day zero. |

## What happens in one turn

1. Player rests (clear fatigue), trains (+3 skill bounded by potential, +3 fatigue), helps someone (+20 mutual trust and +2 fame for self, −4 fatigue for target), studies or duels. Example IDs are `rest`, `train`, `help/lu`, `study/lu`, `duel/lu/guard`. Study needs trust ≥40, a stronger teacher by skill and room to grow. It grants up to 7 skill without passing the teacher or potential. Only one player action is legal per turn.
2. One uniformly drawn NPC acts. At fatigue ≥6 they rest. Eligible rivals have trust <40. Priority is skill +35 for holding the token minus trust. At potential the NPC always challenges an eligible rival. Below potential the threshold is 52 out of 100. Otherwise they train for 1–3 points or rest at cap.
3. Everyone sheds one fatigue, clamped to 0–15. On the final day, check ownership first (holder), then player trust with the last holder ≥40 (ally), else lost. Victory after the player move alone is provisional.

Duel totals equal power plus independent integer draws in [0,10]. The challenger gets +10 for a counter, −10 if countered. Strike beats feint, feint beats guard, guard beats strike. The defender wins ties. Winner fame +6 and fatigue +2, loser fame −3 (floor zero) and fatigue +5. Both lose 12 trust, bounded to ±100. Only a defeated holder transfers the token. Rank adds round(min(140, 0.36 × fame)) to power. Fame does not affect combat.

## Events and compatibility

- rest carries actor. train carries actor, gain and nullable mentor. help carries actor and target.
- duel carries actor, target, stance, edge, attack, defense and winner. transfer immediately follows a change of custody and carries from and to.
- Seed step is (1664525 × seed + 1013904223) mod 2³². Event order and draw order are part of the contract. No cryptographic randomness.
- Compare consumes legal **reference** data. Candidate rejection via choices is reported before stepping. Exceptions from a broken candidate propagate. It checks only the chosen path, not alternatives never taken. Use plain acyclic JSON-shaped states and events.
- Per step the full state is copied, then NPC targets are sorted. With n actors and d logged actions, worst-case memory per current state is O(n² + d) including dense bonds. Replays start from day zero. The limits above suit short campaigns.
