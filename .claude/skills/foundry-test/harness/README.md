Foundry Playwright harness (dev world at http://localhost:30001/)

- `node session.mjs` (background) keeps one GM session on 127.0.0.1:30777
- `./run.sh file.js` runs an async function body there (`page`, `logs`, `login`, `snap`, `find`, `ref` in scope), curl gives up after 280s
- `await find('Athletics')` or a regex returns the matching lines of the page snapshot, `await ref('e15').click()` acts on a ref from it, `await snap()` writes the whole snapshot to a file and returns the path
- `./run.sh --stop` closes it
- `session.mjs` takes `PW_USER` and `PW_PORT`, `run.sh` takes `PW_PORT`
