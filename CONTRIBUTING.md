# Contributing · 欢迎参与

English or Chinese issues and patches are welcome. Fork, create a topic branch, and run `npm run check`. Include one seed, actions, expected result and the first observed mismatch. Use only data you can distribute. A failing test with three actions is often more useful than a large save.

- Simulation changes belong in src. No DOM, clock, Math.random or network there.
- Add scenarios in examples with a unique revision ID and a deterministic fixture.
- Use textContent for game text. Keep the mobile demo usable without audio, networking or persistent storage.
- Change a rule and its tests together. Explain changes to the baseline table. Do not replace golden outputs just to make a failure disappear.
- Submit source files only. The single-file build is generated. Test the package from a clean working directory.

Good first contributions include a bilingual terminal prompt, a tiny scenario without the ferry story, and a regression for a last-day double transfer. Describe work already done before starting a broad rewrite.

欢迎提交中文问题。规则修改请附最短回放，注明第几天开始与预期不同。提交前运行测试，勿包含私人存档、外部素材或账号信息。
