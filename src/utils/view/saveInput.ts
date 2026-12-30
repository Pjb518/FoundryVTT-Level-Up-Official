import { tick } from 'svelte';

/**
 * Saves what a field was given, then shows what the document holds.
 *
 * Warns where that isn't what was typed, such as after a refused update or an unreadable entry.
 * For a checkbox, `expected` and `read` are booleans.
 */
async function saveInput(
	input: HTMLInputElement | HTMLSelectElement,
	expected: unknown,
	save: () => unknown,
	read: () => unknown,
	/** Gets what was stored, where the field shows something worked out from it. */
	readSaved: () => unknown = read,
) {
	// Takes the name first, as a redraw may remove the field.
	const name =
		input.getAttribute('aria-label') || input.labels?.[0]?.textContent?.trim() || input.value;

	try {
		await save();
	} catch (error) {
		console.error(`a5e | Couldn't save "${name}".`, error);
	}

	await tick();

	if (input instanceof HTMLInputElement && input.type === 'checkbox') input.checked = !!read();
	else input.value = String(read() ?? '');

	if (String(readSaved() ?? '') !== String(expected ?? '')) {
		ui.notifications.warn(_loc('A5E.inputNotSaved', { name }));
	}
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { saveInput };
