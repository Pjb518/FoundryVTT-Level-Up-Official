Foundry Playwright harness (dev world at http://localhost:30001/)

- `node session.mjs` (background) keeps one GM session on 127.0.0.1:30777
- `./run.sh file.js` runs an async function body there (`page`, `logs`, `login` in scope), curl gives up after 280s
- `./run.sh --stop` closes it
- `session.mjs` takes `PW_USER` and `PW_PORT`, `run.sh` takes `PW_PORT`
