import { createSubscriber } from 'svelte/reactivity';

/**
 * Makes a subscriber that reruns its readers when one of the hooks fires.
 *
 * `matches` gets the hook's document, and the options of update hooks.
 */
function subscribeToHooks(
	hooks: readonly string[],
	matches?: (document: any, updateOptions?: any) => boolean,
): () => void {
	return createSubscriber((update) => {
		const ids = hooks.map((hook) => {
			const id = Hooks.on(hook as any, (...args: any[]) => {
				const updateOptions = hook.startsWith('update') ? args[2] : undefined;
				if (!matches || matches(args[0], updateOptions)) update();
			});

			return [hook, id] as const;
		});

		return () => {
			for (const [hook, id] of ids) Hooks.off(hook as any, id);
		};
	});
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { subscribeToHooks };
