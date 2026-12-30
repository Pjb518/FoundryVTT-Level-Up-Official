// Keeps one GM browser session open and runs posted code against it
// Start with `node session.mjs`, send with `./run.sh file.js`, stop with `./run.sh --stop`
// PW_USER picks the Foundry user and PW_PORT the port, for running several sessions
// Posted code is the body of an async function with `page`, `logs`, `login`, `snap`, `find` and `ref` in scope
import http from 'node:http';

import { chromium } from 'playwright';

import { launchOptions } from './gpu.mjs';
import { helpers } from './helpers.mjs';

const browser = await chromium.launch(launchOptions);
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
const { snap, find, ref } = helpers(page, process.env.PW_PORT ?? 30777);
const logs = [];
page.on('pageerror', (e) => logs.push(`pageerror ${e.message}`));
page.on(
	'console',
	(m) => ['error', 'warning'].includes(m.type()) && logs.push(`${m.type()} ${m.text()}`),
);

async function login() {
	await page.goto('http://localhost:30001/join');
	await page.selectOption(
		'select[name=userId]',
		{ label: process.env.PW_USER ?? 'Gamemaster' },
		{ timeout: 30000 },
	);
	await page.click('button[name=join]');
	await page.waitForFunction(() => window.game?.ready, null, { timeout: 150000 });
}

const AsyncFunction = (async () => {}).constructor;

http
	.createServer((req, res) => {
		let body = '';
		req.on('data', (c) => (body += c));
		req.on('end', async () => {
			if (req.url === '/stop') {
				res.end('stopped');
				await browser.close();
				process.exit(0);
			}
			try {
				const scope = { page, logs, login, snap, find, ref };
				const run = new AsyncFunction(...Object.keys(scope), body);
				const result = await run(...Object.values(scope));
				res.end(JSON.stringify(result, null, 1) ?? 'undefined');
			} catch (e) {
				res.end(`ERROR ${e.stack}`);
			}
		});
	})
	.listen(Number(process.env.PW_PORT ?? 30777), '127.0.0.1');

await login();
console.log('ready');
