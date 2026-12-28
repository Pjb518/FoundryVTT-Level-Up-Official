import { tick } from 'svelte';

/** Runs a change that may rebuild the focused control, then focuses the one that replaced it. */
async function keepFocus(control: HTMLElement, replacement: string, change: () => void) {
	const sheet = control.closest('.application');
	change();
	await tick();

	if (control.isConnected) return;
	sheet?.querySelector<HTMLElement>(replacement)?.focus({ preventScroll: true });
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { keepFocus };
