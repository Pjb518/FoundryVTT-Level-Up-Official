import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

import { createInertProxy } from '#moduleMigration/indexConfig/createInertProxy.mjs';
import { createRecordingProxy } from '#moduleMigration/indexConfig/createRecordingProxy.mjs';
import { mergeIntoTarget } from '#moduleMigration/indexConfig/mergeIntoTarget.mjs';

const HOOK_ORDER = ['init', 'i18nInit', 'setup', 'ready'];

export async function recordIndexConfigChanges(modulePath, manifest) {
	const scriptPaths = [...(manifest.esmodules ?? []), ...(manifest.scripts ?? [])]
		.map((relativePath) => path.join(modulePath, relativePath))
		.filter((scriptPath) => fs.existsSync(scriptPath));

	const recording = { assignments: [], pathsByProxy: new WeakMap(), targetsByProxy: new WeakMap() };
	const scriptSources = [];
	const failures = [];

	for (const scriptPath of scriptPaths) {
		const source = fs.readFileSync(scriptPath, { encoding: 'utf-8' });
		scriptSources.push({ scriptPath, source });
		console.log(
			`\n--- Running ${path.basename(scriptPath)} outside Foundry to record its CONFIG.A5E changes ---`,
		);
		console.log(
			source.length > 4000 ? `${source.slice(0, 4000)}\n… (${source.length} characters)` : source,
		);

		const hookCallbacks = new Map(HOOK_ORDER.map((hookName) => [hookName, []]));
		const registerHook = (hookName, callback) => hookCallbacks.get(hookName)?.push(callback);
		const context = vm.createContext({
			CONFIG: { A5E: createRecordingProxy([], recording) },
			Hooks: { once: registerHook, on: registerHook, call: () => true, callAll: () => true },
			game: createInertProxy(),
			ui: createInertProxy(),
			foundry: { utils: { mergeObject: mergeIntoTarget } },
			console,
		});

		try {
			vm.runInContext(source, context, { filename: scriptPath, timeout: 5000 });
			for (const hookName of HOOK_ORDER) {
				for (const callback of hookCallbacks.get(hookName)) await callback();
			}
		} catch (error) {
			failures.push(`${path.basename(scriptPath)} could not run outside Foundry: ${error.message}`);
		}
	}

	return { assignments: recording.assignments, scriptSources, failures };
}
