import { isBlank } from './getNotesPage.ts';

/**
 * Opens Foundry's editor on a text of the actor.
 *
 * Saves however the editor goes away, unless its changes were discarded.
 */
function noteEditor(node: HTMLElement, options: NoteEditorOptions) {
	const { actor, field, name, enriched, onDone } = options;
	const path = options.path ?? `system.details.${field}`;

	const element = foundry.applications.elements.HTMLProseMirrorElement.create({
		name: path,
		value: foundry.utils.getProperty(actor._source, path) as string,
		enriched,
		documentUUID: actor.uuid,
		toggled: true,
		collaborate: false,
		compact: false,
	} as any) as any;

	/** Keeps the text as the editor first wrote it, so opening alone never counts as a change. */
	let opened: string | null = null;
	let done = false;
	let asking = false;

	function save() {
		if (done || opened === null) return;
		done = true;

		const value: string = element.value;
		if (value !== opened) void actor.update({ [path]: isBlank(value) ? '' : value });
	}

	function close() {
		done = true;
		onDone();
	}

	async function askToDiscard() {
		if (opened === null || element.value === opened) return close();
		if (asking) return;

		asking = true;
		const discard = await foundry.applications.api.DialogV2.confirm({
			window: { title: _loc('A5E.notesPage.discard.title') },
			content: `<p>${_loc('A5E.notesPage.discard.content', { name })}</p>`,
			classes: ['a5e-dialog'],
			rejectClose: false,
		});
		asking = false;

		if (discard) close();
		else element.focus();
	}

	function onKeyDown(event: KeyboardEvent) {
		const saves = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's';
		if (!saves && event.key !== 'Escape') return;

		// Keeps the key from Foundry, which would close the window on Escape.
		event.preventDefault();
		event.stopPropagation();

		if (!saves) void askToDiscard();
		else if (!done && opened !== null) element.save();
	}

	element.addEventListener('plugins', (event: any) => {
		const { ProseMirror } = globalThis as any;
		event.detail.highlightDocumentMatches = ProseMirror.ProseMirrorHighlightMatchesPlugin.build(
			ProseMirror.defaultSchema,
		);
	});
	element.addEventListener('open', () => {
		opened = element.value;
		element.focus();
		node.scrollIntoView({ block: 'nearest' });
	});
	element.addEventListener('close', () => {
		save();
		// Closes while being removed too, when the page's state must not change.
		if (element.isConnected) onDone();
	});

	// Keeps the editor's changes away from the sheet's own form.
	const stop = (event: Event) => event.stopPropagation();
	node.addEventListener('change', stop);
	node.addEventListener('keydown', onKeyDown, true);

	node.append(element);
	element.open = true;

	return {
		destroy() {
			save();
			node.removeEventListener('change', stop);
			node.removeEventListener('keydown', onKeyDown, true);
		},
	};
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface NoteEditorOptions {
	actor: any;
	field: string;
	/** Holds where the text is stored, if not among the actor's details. */
	path?: string;
	/** Names the text, to ask about it. */
	name: string;
	enriched: string;
	/** Runs when the editor is finished with and can be taken away. */
	onDone: () => void;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { noteEditor };
