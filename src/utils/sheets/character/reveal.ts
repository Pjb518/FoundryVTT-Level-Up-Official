/**
 * Opens the page that lists what was found or gone to, unfolds it and brings it into view.
 *
 * Searches and filters on that page are cleared, so they can't hide it. Nothing is changed on the actor.
 */
import { tick } from 'svelte';

import { actorSheetTempSettings } from '#stores/ActorSheetTempSettingsStore.svelte.ts';
import { setRowOpen } from '#stores/rowPreferences.svelte.ts';
import { setFolded } from '#stores/sheets/foldedSections.svelte.ts';
import { getListView } from '#stores/sheets/listViews.svelte.ts';
import { getSheetView } from '#stores/sheetView.svelte.ts';
import type { Bonus } from '#utils/sheets/bonuses/getBonusList.ts';
import { getEffectGroups } from '#utils/sheets/effects/getEffectList.ts';
import { getTabVisibility } from '#utils/sheets/getTabVisibility.ts';
import { getFoldKey, getGroupFoldKey } from '#utils/sheets/lists/foldKeys.ts';
import { getFeatureGroups } from '#utils/sheets/lists/getFeatureList.ts';
import { getInteractionGroups } from '#utils/sheets/lists/getInteractionList.ts';
import { getBookOfSpell } from '#utils/sheets/lists/getSpellList.ts';
import { getStatBlockGroups, STAT_BLOCK_SECTIONS } from '#utils/sheets/lists/getStatBlockGroups.ts';
import { getOpenSpellBook, getSpellBooks } from '#utils/sheets/lists/spellBooks.ts';
import { openPage } from '#utils/sheets/openPage.ts';
import { groupItemsByType } from '#utils/view/groupItemsByType.ts';

import type { SettingSection } from './settings.ts';

const ITEM_PAGES: Record<string, string> = {
	object: 'inventory',
	feature: 'features',
	maneuver: 'maneuvers',
	hacking: 'hacking',
	spell: 'spells',
	interaction: 'interactions',
};

async function revealPage(sheet: any, actor: any, page: string) {
	openPage(actor, page);
	await tick();

	focus(sheet.element.querySelector('.a5e-tab-bar [aria-current="page"]'));
}

async function revealCore(sheet: any, actor: any, selector: string) {
	// Stays in Compact for what its header lists.
	const inCompact = sheet.element.querySelector(`.a5e-compact ${selector}`);
	if (inCompact) return mark(inCompact);

	// Unfolds the turn board's skills, which share their place with "Other".
	if (selector.startsWith('[data-skill') && getSheetView(actor.uuid) === 'combat') {
		await setRowOpen(getFoldKey(actor.uuid, 'core', 'combatOther'), false);
		await setRowOpen(getFoldKey(actor.uuid, 'core', 'combatSkills'), true);
	}

	openPage(actor, 'core');
	await tick();

	mark(sheet.element.querySelector(selector));
}

/** Stays on Core for a favorite shown there, and opens the item's sheet where no page lists it. */
async function revealItem(sheet: any, actor: any, item: any) {
	const selector = `[data-row][data-item-id="${item.id}"]`;
	const compactRow = await findCompactRow(sheet, actor, item, selector);
	if (compactRow) return openRow(compactRow);

	let row = sheet.element.querySelector(`.a5e-core ${selector}`);

	if (!row) {
		// Lists an NPC's Spellcasting Feature with its spells.
		const isSpellcasting =
			actor.type === 'npc' && getStatBlockGroups(actor).spellcasting.includes(item);
		const page = isSpellcasting ? 'spells' : ITEM_PAGES[item.type];
		const visibility: Record<string, boolean> = getTabVisibility(actor);
		if (!page || visibility[page] === false) return item.sheet.render(true);

		if (!isSpellcasting) await unfoldItem(actor, item, page);
		openPage(actor, page);
		await tick();

		row = sheet.element.querySelector(selector);
	}

	if (!row) return item.sheet.render(true);

	openRow(row);
}

async function revealEffect(sheet: any, actor: any, effect: any, group: string) {
	const settings = actorSheetTempSettings[actor.uuid];

	clearList(`${actor.uuid}|effects`);
	await setRowOpen(getGroupFoldKey(actor.uuid, 'effects', group), true);
	openPage(actor, 'effects');
	settings.currentEffectsTab = 'effects';
	await tick();

	const row = sheet.element.querySelector(`[data-effect-uuid="${effect.uuid}"]`);
	if (!row) return effect.sheet?.render(true);

	openRow(row);
}

/** Shows the row of the item or Active Effect that gives something, or else opens its sheet. */
async function revealSource(sheet: any, actor: any, source: any) {
	if (source.documentName === 'ActiveEffect') {
		const group = getEffectGroups(actor).find(({ effects }) =>
			effects.some((effect: any) => effect.uuid === source.uuid),
		);

		if (group) return revealEffect(sheet, actor, source, group.id);
	} else if (actor.items.get(source.id)?.uuid === source.uuid) {
		return revealItem(sheet, actor, source);
	}

	return source.sheet?.render(true);
}

async function revealCondition(sheet: any, actor: any, id: string) {
	const settings = actorSheetTempSettings[actor.uuid];

	openPage(actor, 'effects');
	settings.currentEffectsTab = 'conditions';
	await tick();

	mark(sheet.element.querySelector(`[data-condition-id="${id}"]`));
}

async function revealBonus(sheet: any, actor: any, bonus: Bonus) {
	clearList(`${actor.uuid}|bonuses`);
	await setRowOpen(getGroupFoldKey(actor.uuid, 'bonuses', bonus.type), true);
	openPage(actor, 'bonuses');
	await tick();

	mark(sheet.element.querySelector(`[data-bonus-id="${bonus.id}"]`));
}

async function revealSetting(
	sheet: any,
	actor: any,
	section: SettingSection['id'],
	path: string,
	carrying: boolean,
) {
	setFolded(section, false);
	openPage(actor, 'settings');
	await tick();

	if (carrying) {
		const toggle = sheet.element.querySelector('.a5e-carrying__toggle');
		if (toggle?.getAttribute('aria-expanded') === 'false') toggle.click();

		await tick();
	}

	// Focuses the row itself, so a key pressed next changes nothing.
	mark(sheet.element.querySelector(`[data-setting="${path}"]`));
}

/** Outlines what was found until the next click, and focuses it or its row's name. */
function mark(element: HTMLElement | null) {
	if (!element) return;

	element.setAttribute('data-found', '');
	element.scrollIntoView({ block: 'center' });
	focus(element.querySelector<HTMLElement>('[data-row-toggle]') ?? element);

	window.addEventListener('pointerdown', () => element.removeAttribute('data-found'), {
		capture: true,
		once: true,
	});
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function focus(element: HTMLElement | null) {
	if (!element) return;
	if (!element.matches('button, input, select, a')) element.tabIndex = -1;

	element.focus({ preventScroll: true });
}

/** Unfolds the group Compact lists the item in, and gets its row if it has one there. */
async function findCompactRow(
	sheet: any,
	actor: any,
	item: any,
	selector: string,
): Promise<HTMLElement | null> {
	if (!sheet.element.querySelector('.a5e-compact')) return null;

	const { groups, basicManeuvers, spellcasting } = getStatBlockGroups(actor);
	let section: string | undefined = STAT_BLOCK_SECTIONS.find((id) => groups[id].includes(item));
	if (item.type === 'spell' || spellcasting.includes(item)) section = 'spells';
	else if (basicManeuvers.includes(item)) section = 'basicManeuvers';
	if (!section) return null;

	await setRowOpen(getFoldKey(actor.uuid, 'compact', section), true);
	await tick();

	return sheet.element.querySelector(`.a5e-compact ${selector}`);
}

/** Outlines a row and opens it, to show what it can do. */
function openRow(row: HTMLElement) {
	mark(row);

	const toggle = row.querySelector<HTMLElement>('[data-row-toggle]');
	if (toggle?.getAttribute('aria-expanded') === 'false') toggle.click();
}

function clearList(key: string) {
	const view = getListView(key);

	view.search = '';
	view.choices = {};
	view.quick = undefined;
}

/** Clears the page's list, and opens the group and containers that hold the item. */
async function unfoldItem(actor: any, item: any, page: string) {
	const open = (group: string | number) =>
		setRowOpen(getGroupFoldKey(actor.uuid, page, group), true);

	if (page === 'spells') {
		const books = getSpellBooks(actor);
		const bookIds = books.map((book) => book.id);
		const book = getBookOfSpell(item, bookIds);

		// Swaps to the spell's own book, unless "All" already lists it.
		if (getOpenSpellBook(actor, books) !== 'all') {
			const settings = actorSheetTempSettings[actor.uuid];
			if (book) settings.currentSpellBook = book;

			settings.showAllSpellBooks = !book;
		}

		clearList(`${actor.uuid}|spells|${getOpenSpellBook(actor, books)}`);
		return open(item.system.level);
	}

	clearList(`${actor.uuid}|${page}`);

	if (page === 'maneuvers') return open(item.system.degree);

	if (page === 'features') {
		const group = getFeatureGroups(actor).find((g) => g.features.includes(item));
		return group && open(group.id);
	}

	if (page === 'interactions') {
		const group = getInteractionGroups(actor).find(
			(g) => g.interactions.includes(item) || g.rules.includes(item),
		);

		return group && open(group.type);
	}

	if (page !== 'inventory') return undefined;

	let top = item;
	const seen = new Set<any>();

	while (top.system.containerId && !seen.has(top)) {
		seen.add(top);
		const container = actor.items.find((other: any) => other.uuid === top.system.containerId);
		if (!container) break;

		await setRowOpen(getFoldKey(actor.uuid, page, container.id, 'contents'), true);
		top = container;
	}

	const groups = Object.entries(groupItemsByType([top], 'objectType'));
	return open(groups.find(([, items]) => items.length)?.[0] as string);
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export {
	mark,
	revealBonus,
	revealCondition,
	revealCore,
	revealEffect,
	revealItem,
	revealPage,
	revealSetting,
	revealSource,
};
