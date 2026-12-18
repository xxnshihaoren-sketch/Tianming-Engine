# Reproduction notes

Reference run on Linux with Node 24.24.0. Run `npm run check` at the project root. The GitHub workflow also targets Node 22. A configured target is not a verified run.

The suite covers defender ties, all nine stance pairs, custody in both directions, learning bounds, reciprocal trust, terminal states, malformed saves, a 365-turn replay, deterministic views, the standalone bundle and tracing changes in actions, events and state. The HTML integration test uses a small DOM stub. For a browser check, open build/index.html, help Lu twice with seed 42, refresh on day three and verify 讨教 is still enabled. Verify invalid input does not erase a valid replay.

## Baseline for ferry-v1

```sh
npm run simulate -- 256
npm run compare
npm run coverage
```

Seed i is the low 32 bits of i × 2654435761 for i = 0…255. All three policies use exactly those seeds. Each run checks a single valid owner, fatigue bounds, potential and complete replay round trips. Transfer counts include multiple transfers in one day.

| Policy | Holder | Ally | Lost | Transfers |
| --- | ---: | ---: | ---: | ---: |
| Rest every day | 0 | 0 | 256 | 63 |
| Help current holder, otherwise rest | 0 | 246 | 10 | 36 |
| Train four days, then counter the holder or rest if holding | 129 | 0 | 127 | 227 |

These are 768 deterministic simulations, not players, downloads or a prediction of real win rates. Repeated favors leave little incentive to take risks. Before rebalancing, test whether requiring a favor on two separate visits changes the tradeoff. Keep the v1 fixture for existing replays.

## Regression procedure

1. Preserve the smallest failing replay, build tag and scenario revision.
2. Compare both builds on the same input with compareReplay. The supplied demonstration deliberately removes the third-day lesson from the candidate.
3. Check RNG consumption before changing expected numbers. If the change is intentional, version the scenario or replay reader and document old-save behavior.
4. Rebuild twice and compare SHA-256 for build/index.html. Run at 320, 375 and 430 CSS pixels. Review the terminal ending and a corrupted replay manually.
