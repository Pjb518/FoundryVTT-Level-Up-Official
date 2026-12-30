import { pressedKeys } from '#stores/pressedKeysStore.svelte.ts';
import { endConcentration, isConcentratingOn } from '#utils/concentration.ts';
import { deleteWithConfirmation } from '#utils/deleteWithConfirmation.ts';
import { setEquippedState } from '#utils/setEquippedState.ts';
import { getTabVisibility } from '#utils/sheets/getTabVisibility.ts';
import { getContainerOrders, takeOut } from '#utils/sheets/inventory/containers.ts';
import { combineStacks, findTwin } from '#utils/sheets/inventory/stacks.ts';
import {
	getSpellState,
	getStateUpdate,
	SPELL_STATES,
	type SpellState,
} from '#utils/sheets/lists/getSpellList.ts';
import {
	getAutomaticSection,
	STAT_BLOCK_SECTIONS,
} from '#utils/sheets/lists/getStatBlockGroups.ts';
import { openPage } from '#utils/sheets/openPage.ts';
import { getKeyPressAsOptions } from '#utils/view/getKeyPressAsOptions.ts';

import { getGoToTab } from './getInteractionDetails.ts';
import { configureCommand, deleteCommand, duplicateCommand, shareCommand } from './rowCommands.ts';

/** Uses an item or one of its Actions through the system's activation. */
function useItem(item: any, actionId: string | null = null) {
	// Skips the choice of Action for a Follower, taking one with a use left.
	if (!actionId && item.actor?.type === 'follower' && item.actions?.count > 1) {
		const actions: [string, any][] = [...item.actions.entries()];
		const ready = actions.find(([, { uses }]) => !uses?.max || uses.value > 0);
		actionId = (ready ?? actions[0])[0];
	}

	item.activate(actionId, getKeyPressAsOptions(pressedKeys));
}

/**
 * Lists what this user may do with an item, or one of its Actions, in groups.
 *
 * The menu and the buttons of an opened row are both drawn from this list.
 */
function getRowFunctions(
	item: any,
	actionId: string | null,
	{ editing, onSplit }: RowFunctionOptions,
): RowGroup[] {
	if (!item.actor?.isOwner) return [];

	const groups = actionId
		? getActionFunctions(item, actionId, editing)
		: getItemFunctions(item, { editing, onSplit });

	// Keeps only what changes nothing, as a locked compendium refuses every change.
	const offered = item.actor.isEditable
		? groups
		: groups.map((group) => ({
				...group,
				commands: group.commands.filter(({ id }) => KEPT_WHEN_LOCKED.includes(id)),
			}));

	return offered.filter((group) => group.commands.length);
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
const KEPT_WHEN_LOCKED = ['use', 'share', 'goTo'];

function getActionFunctions(item: any, actionId: string, editing: boolean): RowGroup[] {
	const action = item.actions.get(actionId);

	return [
		{
			commands: [
				useCommand(action.name, () => useItem(item, actionId)),
				shareCommand(() => item.shareItemDescription(action, {})),
				...getConcentrationFunctions(item, actionId),
			],
		},
		{
			commands: editing
				? [
						configureCommand(() => item.actions.configure(actionId)),
						...(item.actor.type === 'follower'
							? []
							: [duplicateCommand(() => item.actions.duplicate(actionId))]),
						deleteCommand(() => item.actions.remove(actionId)),
					]
				: [],
		},
	];
}

function getItemFunctions(item: any, { editing, onSplit }: RowFunctionOptions): RowGroup[] {
	const isObject = item.type === 'object';
	const { favorite, hidden, objectType } = item.system;
	const hasActions = !!item.actions?.count;

	const isFollower = item.actor.type === 'follower';

	const first: RowCommand[] = [
		useCommand(item.name, () => useItem(item), hasActions),
		shareCommand(() => item.shareItemDescription(null, {})),
		...getConcentrationFunctions(item),
	];

	// Leaves favorites and copies out for a Follower, which has no page to use them on.
	if (!isFollower) {
		first.push({
			id: 'favorite',
			icon: 'fa-solid fa-star',
			label: _loc(favorite ? 'A5E.rows.unfavorite' : 'A5E.rows.favorite'),
			brief: _loc(favorite ? 'A5E.rows.unfavoriteBrief' : 'A5E.rows.favoriteBrief'),
			run: () => item.toggleFavorite(),
		});
	}

	const tab = getGoToTab(item);
	if (tab && (tab === 'inventory' || getTabVisibility(item.actor)[tab])) {
		first.push(goToCommand(item.actor, tab));
	}

	const groups: RowGroup[] = [{ commands: first }];
	if (isObject) {
		groups.push(...getObjectStateFunctions(item));
		groups.push({ commands: getStackFunctions(item, onSplit) });
		if (objectType === 'container') groups.push(getContentsOrderFunctions(item));
	}

	if (item.type === 'spell') groups.push(...getSpellFunctions(item));

	if (item.actor.type === 'npc' && (item.type === 'feature' || (isObject && hasActions))) {
		groups.push(getSectionFunctions(item));
	}

	if (editing) {
		const commands = [configureCommand(() => item.configureItem())];

		if (item.type === 'spell') {
			const book = item.actor.spellBooks?.get(item.system.spellBook);
			if (book && hasActions) {
				commands.push({
					id: 'consumer',
					icon: 'fa-solid fa-bolt',
					label: _loc('A5E.spellsPage.addConsumer'),
					run: () => book.addSpellConsumers([item]),
				});
			}
		}

		if (isObject) {
			commands.push({
				id: 'hide',
				icon: hidden ? 'fa-solid fa-eye' : 'fa-solid fa-eye-slash',
				label: _loc(hidden ? 'A5E.rows.showWhenLocked' : 'A5E.rows.hideWhenLocked'),
				run: () => item.update({ 'system.hidden': !hidden }),
			});
		}

		if (objectType !== 'container' && !isFollower) {
			commands.push(duplicateCommand(() => item.duplicateItem()));
		}

		commands.push(deleteCommand(() => deleteWithConfirmation(item)));
		groups.push({ commands });
	}

	return groups;
}

function getConcentrationFunctions(item: any, actionId: string | null = null): RowCommand[] {
	if (!isConcentratingOn(item.actor, item, actionId)) return [];

	return [
		{
			id: 'endConcentration',
			icon: 'fa-solid fa-xmark',
			label: _loc('A5E.effectsPage.endConcentration'),
			run: () => endConcentration(item.actor),
		},
	];
}

function getSpellFunctions(item: any): RowGroup[] {
	const icons: Record<SpellState, string> = {
		unprepared: 'fa-regular fa-book',
		prepared: 'fa-solid fa-book',
		always: 'fa-solid fa-book-sparkles',
		innate: 'fa-solid fa-hand-sparkles',
	};
	const isCantrip = item.system.level === 0;
	const current = getSpellState(item);
	const states = isCantrip ? (['unprepared', 'innate'] as const) : SPELL_STATES;

	const groups: RowGroup[] = [
		{
			label: _loc(isCantrip ? 'A5E.spellsPage.whatItIs' : 'A5E.spells.prepared'),
			commands: states.map((state) => ({
				id: `spell-${state}`,
				icon: icons[state],
				label: _loc(
					isCantrip && state === 'unprepared'
						? 'A5E.spells.levels.0'
						: `A5E.spellsPage.states.${state}`,
				),
				checked: isCantrip ? (state === 'innate') === (current === 'innate') : state === current,
				run: () => item.update(getStateUpdate(state)),
			})),
		},
	];

	// Skips At will for a cantrip, which costs nothing anyway.
	if (!isCantrip) {
		const { atWill } = item.system;

		groups.push({
			commands: [
				{
					id: 'atWill',
					icon: 'fa-solid fa-infinity',
					label: _loc('A5E.spellsPage.atWill'),
					checked: atWill,
					run: () => item.update({ 'system.atWill': !atWill }),
				},
			],
		});
	}

	const books = [...(item.actor.spellBooks?.values() ?? [])];
	if (books.length > 1) {
		groups.push({
			label: _loc('A5E.spellsPage.book'),
			asList: books.length > 3,
			commands: books.map((book: any) => ({
				id: `book-${book._id}`,
				icon: 'fa-solid fa-book-open',
				label: book.name,
				checked: item.system.spellBook === book._id,
				run: () => item.update({ 'system.spellBook': book._id }),
			})),
		});
	}

	return groups;
}

/** Offers the stat block group an NPC's item goes in, over the automatic one. */
function getSectionFunctions(item: any): RowGroup {
	const chosen: string = item.flags?.a5e?.section ?? '';
	const sections = [...STAT_BLOCK_SECTIONS, ...(item.type === 'feature' ? ['pool'] : [])];
	const name = (id: string) => _loc(`A5E.section.names.${id}`);
	const automatic = name(getAutomaticSection(item) ?? 'unlisted');

	return {
		label: _loc('A5E.section.label'),
		asList: true,
		commands: ['', ...sections].map((id) => ({
			id: `section-${id || 'automatic'}`,
			icon: 'fa-solid fa-layer-group',
			label: id ? name(id) : _loc('A5E.section.automatic', { name: automatic }),
			checked: chosen === id,
			run: () => setSection(item, id),
		})),
	};
}

function setSection(item: any, section: string) {
	// Leaves one pool chosen by hand, as only the first would count.
	const others =
		section === 'pool'
			? item.actor.items.filter((i: any) => i !== item && i.flags?.a5e?.section === 'pool')
			: [];

	return item.actor.updateEmbeddedDocuments(
		'Item',
		[item, ...others].map((i: any) => ({
			_id: i.id,
			'flags.a5e.section': i === item ? section : '',
		})),
	);
}

function getObjectStateFunctions(item: any): RowGroup[] {
	const { EQUIPPED_STATES, DAMAGED_STATES, equippedStates, damagedStates } = CONFIG.A5E;
	const system = item.system;
	const concealed = system.unidentified && !game.user?.isGM;
	const groups: RowGroup[] = [];

	if (system.containerId) {
		const container = item.actor.items.find((other: any) => other.uuid === system.containerId);

		groups.push({
			commands: [
				{
					id: 'takeOut',
					icon: 'fa-solid fa-arrow-up-from-bracket',
					label: container
						? _loc('A5E.rows.takeOutOf', { name: container.name })
						: _loc('A5E.rows.takeOut'),
					brief: _loc('A5E.rows.takeOut'),
					run: () => takeOut(item),
				},
			],
		});
	} else {
		const icons = {
			[EQUIPPED_STATES.EQUIPPED]: 'fa-solid fa-shield-halved',
			[EQUIPPED_STATES.CARRIED]: 'fa-solid fa-person-carry-box',
			[EQUIPPED_STATES.NOT_CARRIED]: 'fa-solid fa-tents',
		};

		groups.push({
			label: _loc('A5E.rows.whereItIs'),
			commands: [
				EQUIPPED_STATES.EQUIPPED,
				EQUIPPED_STATES.CARRIED,
				EQUIPPED_STATES.NOT_CARRIED,
			].map((state) => ({
				id: `equipped-${state}`,
				icon: icons[state],
				label: _loc(equippedStates[state]),
				checked: system.equippedState === state,
				run: () => setEquippedState(item, state),
			})),
		});
	}

	if (system.requiresAttunement && !concealed) {
		groups.push({
			commands: [
				{
					id: 'attune',
					icon: system.attuned ? 'fa-solid fa-link-slash' : 'fa-solid fa-link',
					label: _loc(system.attuned ? 'A5E.rows.endAttunement' : 'A5E.rows.attune'),
					run: () => item.toggleAttunement(),
				},
			],
		});
	}

	if (!game.settings.get('a5e', 'hideBrokenAndDamaged')) {
		const icons = {
			[DAMAGED_STATES.INTACT]: 'fa-solid fa-heart',
			[DAMAGED_STATES.DAMAGED]: 'fa-solid fa-heart-crack',
			[DAMAGED_STATES.BROKEN]: 'fa-solid fa-heart-pulse',
		};

		groups.push({
			label: _loc('A5E.rows.condition'),
			commands: [DAMAGED_STATES.INTACT, DAMAGED_STATES.DAMAGED, DAMAGED_STATES.BROKEN].map(
				(state) => ({
					id: `damaged-${state}`,
					icon: icons[state],
					label: _loc(damagedStates[state]),
					checked: system.damagedState === state,
					run: () => item.update({ 'system.damagedState': state }),
				}),
			),
		});
	}

	return groups;
}

function getStackFunctions(item: any, onSplit?: () => void): RowCommand[] {
	const commands: RowCommand[] = [];
	const { quantity, objectType } = item.system;

	if (onSplit && objectType !== 'container' && quantity > 1) {
		const label = _loc('A5E.rows.split');
		commands.push({ id: 'split', icon: 'fa-solid fa-code-branch', label, run: onSplit });
	}

	const twin = findTwin(item);
	if (twin) {
		const where = twin.system.containerId
			? item.actor.items.find((other: any) => other.uuid === twin.system.containerId)
			: null;
		let key = 'A5E.rows.combineWith';
		if (twin.system.containerId !== item.system.containerId) {
			key = where ? 'A5E.rows.combineWithInside' : 'A5E.rows.combineWithOutside';
		}

		commands.push({
			id: 'combine',
			icon: 'fa-solid fa-code-merge',
			label: _loc(key, { quantity: twin.system.quantity, name: where?.name }),
			brief: _loc('A5E.rows.combine'),
			run: () => combineStacks(item, twin),
		});
	}

	return commands;
}

function getContentsOrderFunctions(item: any): RowGroup {
	const { containerSortMethod: method, containerSortDirection: direction } = item.system;

	return {
		label: _loc('A5E.rows.contentsOrder'),
		asList: true,
		commands: getContainerOrders().map((order) => ({
			id: `contents-${order.id}`,
			icon: 'fa-solid fa-sort',
			label: order.label,
			checked: order.method === method && (method === 'none' || order.direction === direction),
			run: () =>
				item.update({
					'system.containerSortMethod': order.method,
					'system.containerSortDirection': order.direction,
				}),
		})),
	};
}

function useCommand(name: string, run: () => unknown, hasActions = true): RowCommand {
	return {
		id: 'use',
		icon: 'fa-solid fa-dice-d20',
		label: _loc(hasActions ? 'A5E.rows.use' : 'A5E.rows.postToChat', { name }),
		isUse: true,
		run,
	};
}

function goToCommand(actor: any, tab: string): RowCommand {
	return {
		id: 'goTo',
		icon: 'fa-solid fa-arrow-right',
		label: _loc('A5E.interactionsPage.goTo', { tab: _loc(`A5E.tabs.${tab}`) }),
		run: () => {
			openPage(actor, tab);
		},
	};
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface RowCommand {
	id: string;
	icon: string;
	label: string;
	/** Holds a shorter label for the button in an opened row. */
	brief?: string;
	/** Marks one choice of a labelled group. */
	checked?: boolean;
	/** Shows a menu entry that has nothing to do right now. */
	disabled?: boolean;
	/** Marks what clicking the art does too, so it gets no button. */
	isUse?: boolean;
	run: () => unknown;
}

interface RowGroup {
	/** Names the thing the commands are choices of. */
	label?: string;
	/** Lists the choices to pick from in an opened row, when too many for buttons. */
	asList?: boolean;
	commands: RowCommand[];
}

interface RowFunctionOptions {
	editing: boolean;
	/** Starts splitting the stack in its row. Left out where that isn't possible. */
	onSplit?: () => void;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getRowFunctions, useItem, type RowCommand, type RowGroup };
