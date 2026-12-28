/** Searches the text of a Character's notes, and jumps to the words found. */
import { tick } from 'svelte';

import { actorSheetTempSettings } from '#stores/ActorSheetTempSettingsStore.svelte.ts';
import { setRowOpen } from '#stores/rowPreferences.svelte.ts';
import {
	getNoteSections,
	removeSecrets,
	type NoteText,
} from '#view/sheets/character/pages/getNotesPage.ts';
import { getFoldKey } from '#view/sheets/list/foldKeys.ts';

import { findExcerpts, type Excerpt } from './matchFind.ts';

/**
 * Gets the texts this user may search, as they are shown.
 *
 * GM notes are only among them for GMs, and secrets only for owners.
 */
async function getSearchableTexts(actor: any): Promise<SearchableText[]> {
	const { details } = actor.system;
	const viewer = !actor.isOwner;
	const sections = getNoteSections(details, {
		editing: false,
		viewer,
		gm: game.user?.isGM ?? false,
	});

	const texts = sections.flatMap((section) =>
		section.texts.map(async (field) => {
			const source = String(details[field] ?? '');
			const html = await foundry.applications.ux.TextEditor.implementation.enrichHTML(
				viewer ? removeSecrets(source) : source,
				{ secrets: !viewer, rollData: actor.getRollData(), relativeTo: actor },
			);
			const root = new DOMParser().parseFromString(html, 'text/html').body;

			return { section: section.id, field, blocks: getBlocks(root).map((b) => b.text) };
		}),
	);

	return Promise.all(texts);
}

function findQuotes(texts: SearchableText[], query: string): Quote[] {
	return texts.flatMap(({ section, field, blocks }) =>
		blocks
			.flatMap((text) => findExcerpts(text, query))
			.map((excerpt, index) => ({ ...excerpt, section, field, index, query: query.trim() })),
	);
}

/** Opens the Notes page on the quote, and marks the words until the next click. */
async function revealQuote(sheet: any, actor: any, quote: Quote) {
	const { section, field, index, query } = quote;

	await setRowOpen(getFoldKey(actor.uuid, 'notes', section), true);
	actorSheetTempSettings[actor.uuid].currentTab = 'notes';
	await tick();

	const text = await waitFor(sheet.element, `.a5e-note__text[data-note="${field}"]`);
	if (!text) return;

	const range = findRange(text, query, index);
	if (!range) return;

	const block = range.startContainer.parentElement!;
	unfold(text, block);

	CSS.highlights.set('a5e-found', new Highlight(range));
	window.addEventListener('pointerdown', () => CSS.highlights.delete('a5e-found'), {
		capture: true,
		once: true,
	});

	block.scrollIntoView({ block: 'center' });
	block.tabIndex = -1;
	block.focus({ preventScroll: true });
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
/** Splits a text's words by the paragraph, item or heading they stand in. */
function getBlocks(root: HTMLElement): Block[] {
	const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
	const blocks = new Map<Element, Block>();

	for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text) {
		const parent = node.parentElement!;
		// Buttons hold our own fold arrows and Foundry's reveal buttons.
		if (parent.closest('button')) continue;

		const element = parent.closest(BLOCKS) ?? root;
		const block = blocks.get(element) ?? { text: '', nodes: [] };
		block.text += node.data;
		block.nodes.push(node);
		blocks.set(element, block);
	}

	return [...blocks.values()];
}

/** Gets the range of one match, counting them in the order the search lists them. */
function findRange(root: HTMLElement, query: string, index: number): Range | null {
	const term = query.toLocaleLowerCase();
	let left = index;

	for (const { text, nodes } of getBlocks(root)) {
		const lower = text.toLocaleLowerCase();

		for (let at = lower.indexOf(term); at >= 0; at = lower.indexOf(term, at + term.length)) {
			if (left-- > 0) continue;

			const range = new Range();
			range.setStart(...getPosition(nodes, at));
			range.setEnd(...getPosition(nodes, at + term.length));
			return range;
		}
	}

	return null;
}

function getPosition(nodes: Text[], offset: number): [Text, number] {
	let rest = offset;

	for (const node of nodes) {
		if (rest <= node.length) return [node, rest];
		rest -= node.length;
	}

	const last = nodes.at(-1)!;
	return [last, last.length];
}

/** Clicks open the folded headings above a block. */
function unfold(root: HTMLElement, inner: Element) {
	let block: Element | null = inner;
	while (block && block.parentElement !== root) block = block.parentElement;

	const getLevel = (element: Element) => Number(/^H([1-4])$/.exec(element.tagName)?.[1] ?? 0);
	let level = (block && getLevel(block)) || 5;

	for (let above = block?.previousElementSibling; above; above = above.previousElementSibling) {
		const own = getLevel(above);
		if (!own || own >= level) continue;

		level = own;
		above.querySelector<HTMLElement>('.a5e-note__fold[aria-expanded="false"]')?.click();
	}
}

/** Waits for a text, which is only drawn once it is enriched. */
async function waitFor(root: HTMLElement, selector: string): Promise<HTMLElement | null> {
	for (let tries = 0; tries < 40; tries++) {
		const element = root.querySelector<HTMLElement>(selector);
		if (element) return element;

		await new Promise((resolve) => setTimeout(resolve, 50));
	}

	return null;
}

const BLOCKS = 'p, li, h1, h2, h3, h4, h5, h6, td, th, blockquote, section, div';

// ----------------------------------------------
// Types
// ----------------------------------------------
interface Block {
	text: string;
	nodes: Text[];
}

interface SearchableText {
	section: string;
	field: NoteText;
	blocks: string[];
}

interface Quote extends Excerpt {
	section: string;
	field: NoteText;
	/** Counts which match of its text this is. */
	index: number;
	query: string;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { findQuotes, getSearchableTexts, revealQuote, type Quote, type SearchableText };
