---
name: foundry-test
description: Test the a5e system in the running dev Foundry world with Playwright. Use only when the user asks for Foundry or in-game testing, or for writing tester briefs for it.
---

# Testing in Foundry

Test only when the user asks. Otherwise run static checks and say the change is untested in Foundry.

## World

- Foundry v14 behind vite at http://localhost:30001/, world `a5e-dev`, user `Gamemaster` (no password).
- A world load takes 10-60 s, so give scripts timeouts of 150 s or more.
- `dist/packs` is what Foundry reads. To test pack changes, see `docs/agents/packs.md`.
- Changes to `public/system.json` (such as new document types) need a Foundry restart. Symptom: `"onUse" is not a valid type`.

## Harness

`harness/` in this skill folder, used from inside it (`npm install` there if `node_modules` is missing). `harness/README.md` lists the scripts. It is pinned to `playwright@1.65.2` to match the cached chromium.

- `node session.mjs` in the background keeps one session, `./run.sh file.js` posts a script to it, `./run.sh --stop` closes it.
- To locate something, use `find` and `ref` (see the README) before dumping HTML or guessing selectors. Refs go stale when the page changes, so find again. The canvas is not in the snapshot.
- `PW_USER` and `PW_PORT` pick the account and port.
- `gpu.mjs` draws on the NVIDIA GPU. Any other script that launches chromium uses the same `launchOptions`. `PW_CPU=1` draws in software, which overloads the machine with several browsers open. `UNMASKED_RENDERER_WEBGL` should name the GeForce, not SwiftShader.

## Parallel testers

- One session per account. Add temporary `PW GM <n>` and `PW Player <n>` users, GM port 3078n and Player port 3079n, and delete them after the run.
- Never stop or restart the shared Foundry, never activate a scene (use `scene.view()`), and only read chat messages of your own user or documents.
- Vite reloads every tester's page on a source change, so testers edit only their progress file.
- Testers log `PASS`, `FAIL` or `NOT TESTED` per check to that file as they go, so a fresh tester can continue from it. Replace a tester over 200k tokens.
- Report progress to the user at the start and every 5 minutes.

## Test documents

- Name every one `PW …`. Change or delete only documents you created, and keep them until the user says to delete.
- Restore any setting you change.

## How to test

- Test like a user: put content on a sheet, card or journal, click with real mouse events, look at what appears. Creating documents through the API is fine, calling the code under test directly is not a test.
- Take screenshots for anything visual.
- Keep each script under about a minute, put a timeout inside every `page.evaluate` (a hang otherwise reports a misleading "page closed"), and check several things per script.
- A failure counts once repeated with your own script ruled out.

## Gotchas

- Open dialogs block scripts: `combat.endCombat()` (click "Yes" with DOM `.click()`), creating a `class` item (Apply Grants, "Submit"). Prefer `combat.delete()` or an auto-click interval.
- Action ids are `foundry.utils.randomID()`, or the schema drops them.
- Combatants created raw need `flags: {a5e: {}}`.
- Grants added through `ItemGrantsManager.addGrant` need `grantType`, feature grants need `selectionLimit`.
