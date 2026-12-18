# Tianming Engine · 天命江湖

[![Verify](https://github.com/xxnshihaoren-sketch/Tianming-Engine/actions/workflows/verify.yml/badge.svg)](https://github.com/xxnshihaoren-sketch/Tianming-Engine/actions/workflows/verify.yml) · [Download the offline demo](https://github.com/xxnshihaoren-sketch/Tianming-Engine/releases/latest) · [中文试玩说明](README.zh-CN.md)

**Catch the first turn that broke a replay.** A dependency-free JavaScript simulator for turn-based narrative games. The same rules run in Node and a single offline HTML file. Ship a tiny bug report containing the initial seed and player actions, then compare two builds event by event.

[中文说明](README.zh-CN.md) · [API and rules](docs/API.md) · [Experiments](docs/TESTING.md) · [Contributing](CONTRIBUTING.md)

## Start here

Use Node 22 or 24 with npm. No install, account, API key, server, network or npm dependencies required. Run from the repository root.

```sh
npm run check
npm run build
npm run compare
```

Open **build/index.html** in a modern browser to play *Seven Days at the Ferry* (七日渡, Chinese). The CLI version is `npm run play -- 42`. Try helping the ferryman twice, then asking for a lesson. Hold the ferry token at sunset on day seven or earn the trust of the person who does. Each day an NPC can wrest the token away, including after your last move.

The simulation takes ideas from the single-player RPG 天命江湖. This standalone edition implements one contested item, symmetric relationships, fatigue, bounded learning, NPC decisions, ranking and replay. It contains a new example, no original game assets and no full-game save importer.

## A bug you can reproduce

```js
import { ferry } from './examples/ferry.js';
import { compareReplay } from './src/trace.js';

const raw = JSON.stringify({
  version: 1, scenario: 'ferry-v1', seed: 42,
  actions: ['help/lu', 'help/lu', 'study/lu']
});
const state = ferry.load(raw);
console.log(state.day, state.cast[0].skill); // 3 55

const changed = {
  ...ferry,
  choices: s => ferry.choices(s).filter(a => !a.startsWith('study/'))
};
console.log(compareReplay(ferry, changed, raw));
// { day: 3, action: 'study/lu', path: 'legal', before: true, after: false }
```

A final score comparison can miss this problem. The trace also checks the initial state, ordered events and intermediate RNG state. Inspect [the comparison example](examples/compare.js) or [write your own scenario](docs/API.md).

## What the experiment revealed

Across the same 256 seeds, helping the current holder got the allied ending 246 times. Training four days and then challenging the holder won the token 129 times. These are outcomes of two fixed policies in the demo. They say nothing about human play rates. [Inspect the method and limitations](docs/TESTING.md).

## Scope and next work

- Investigate the dominant help loop with a replay that fails after an NPC transfer.
- Make the CLI language selectable without touching the random stream.
- Explore explicit replay migrations before changing the current rules.

Early API. Keep the scenario ID and rule revision with any replay you intend to archive. See [security boundaries](SECURITY.md), [change history](CHANGELOG.md) and [MIT license](LICENSE).
