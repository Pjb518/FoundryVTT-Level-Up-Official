import fs from 'node:fs';
import path from 'node:path';

import { svelte, vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import type { Plugin, UserConfig } from 'vite';

const ROOT_DIR = import.meta.dirname;

/** Pushes edits to lang/en.json to the browser so translations update without a reload. */
function langHotReload(): Plugin {
	const langFile = path.resolve(ROOT_DIR, 'public/lang/en.json');

	return {
		name: 'a5e-lang-hot-reload',
		apply: 'serve',
		configureServer(server) {
			// publicDir lives outside the root, so watch the file explicitly.
			server.watcher.add(langFile);
			server.watcher.on('change', (file) => {
				if (path.resolve(file) !== langFile) return;
				server.ws.send({
					type: 'custom',
					event: 'a5e:lang-update',
					data: { path: 'systems/a5e/lang/en.json' },
				});
			});
		},
	};
}

/** Collects the condition effect definitions so ConditionManager can read them synchronously. */
function collectConditionSources() {
	const dir = path.resolve(ROOT_DIR, 'packs/conditions');

	return fs
		.readdirSync(dir)
		.filter((file) => file.endsWith('.json'))
		.sort()
		.map((file) => JSON.parse(fs.readFileSync(path.join(dir, file), 'utf-8')));
}

const config: UserConfig = {
	root: 'src/',
	base: '/systems/a5e/',
	publicDir: path.resolve(ROOT_DIR, 'public'),
	server: {
		port: 30001,
		open: true,
		proxy: {
			'^(/systems/a5e/(assets|style.css))': 'http://localhost:30000',
			'^(?!/systems/a5e)': 'http://localhost:30000',
			'/socket.io': {
				target: 'ws://localhost:30000',
				ws: true,
			},
		},
	},
	build: {
		outDir: path.resolve(ROOT_DIR, 'dist'),
		emptyOutDir: true,
		sourcemap: true,
		rolldownOptions: {
			output: {
				keepNames: true,
			},
		},
		lib: {
			name: 'Level Up: Advanced 5e',
			entry: path.resolve(ROOT_DIR, 'src/a5e.ts'),
			formats: ['es'],
			fileName: 'a5e',
		},
	},
	define: {
		CONDITION_SOURCES: JSON.stringify(collectConditionSources()),
	},
	plugins: [
		langHotReload(),
		svelte({
			compilerOptions: {
				compatibility: { componentApi: 4 },
			},
			preprocess: vitePreprocess(),
			onwarn: (warning, handler) => {
				// Foundry doesn't follow accessibility rules.
				if (warning.message.includes('<a> element should have an href attribute')) return;
				if (warning.code === 'a11y_click_events_have_key_events') return;

				handler?.(warning);
			},
		}),
	],
};

export default config;
