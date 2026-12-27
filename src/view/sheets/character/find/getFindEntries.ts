/** Lists everything "Find anything" can find on a Character, apart from the words in its texts. */
import { isSkillOpen, toggleSkillOpen } from '#stores/openSkillsStore.svelte.ts';
import { pressedKeys } from '#stores/pressedKeysStore.svelte.ts';
import { getConditionTiles, isConditionActive } from '#utils/view/conditionStates.ts';
import { getKeyPressAsOptions } from '#utils/view/getKeyPressAsOptions.ts';
import { rollInitiative } from '#utils/view/rollInitiative.ts';

import getDefaultInitiativeFormula from '../../../../combat/getDefaultInitiativeFormula.ts';
import { getDeterministicBonus } from '../../../../dice/getDeterministicBonus.ts';
import { getAbilityRows, getSkillRows } from '../../core/getCoreRows.ts';
import { getRowData } from '../../rows/getRowData.ts';
import { useItem } from '../../rows/getRowFunctions.ts';
import { getEffectGroups } from '../effects/getEffectList.ts';
import { getTimeLeft } from '../effects/getTimeLeft.ts';
import { getCharacterTabs } from '../getCharacterTabs.ts';
import { getTabVisibility } from '../getTabVisibility.ts';
import { getBonusGroups } from '../pages/getBonusList.ts';
import { getBonusValue } from '../pages/getBonusValue.ts';
import {
	getCarryingSettings,
	getSettingSections,
	getSettingValue,
	type Setting,
	type SettingSection,
} from '../settings/settings.ts';
import { canUseRow } from './matchFind.ts';
import {
	revealBonus,
	revealCondition,
	revealCore,
	revealEffect,
	revealItem,
	revealPage,
	revealSetting,
} from './reveal.ts';

const ORIGIN_TYPES = ['class', 'archetype', 'heritage', 'culture', 'background', 'destiny'];

/** Builds the entries, where only an unlocked sheet lists hidden Objects. */
function getFindEntries(context: FindContext): FindEntry[] {
	return [
		...getRollEntries(context),
		...getItemEntries(context),
		...getBonusEntries(context),
		...getEffectEntries(context),
		...getConditionEntries(context),
		...getSettingEntries(context),
		...getPageEntries(context),
	];
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
/** Rolls skills, checks and saves as their rows do, or opens them where the rows don't roll. */
function getRollEntries({ actor, sheet, isLocked }: FindContext): FindEntry[] {
	const rolls = actor.isOwner && isLocked;
	const entries: FindEntry[] = [];
	const add = (name: string, kind: string, side: string, icon: string, run: () => unknown) =>
		entries.push({ name, kind: _loc(kind), side, icon: `fa-solid ${icon}`, run });
	const roll = (run: (options: any) => unknown, show: () => unknown) =>
		rolls ? () => run(getKeyPressAsOptions(pressedKeys)) : show;

	for (const skill of getSkillRows(actor)) {
		const key = skill.key;
		add(
			skill.name,
			'A5E.find.kinds.skill',
			skill.modifier,
			'fa-dice-d20',
			roll(
				(options) => actor.rollSkillCheck(key, options),
				() => revealCore(sheet, actor, `[data-skill="${key}"]`),
			),
		);

		for (const { name } of skill.specialties) {
			entries.push({
				name,
				kind: _loc('A5E.find.specialty', { skill: skill.name }),
				side: skill.modifier,
				icon: 'fa-solid fa-dice-d20',
				run: roll(
					(options) =>
						actor.rollSkillCheck(key, { expertiseDice: 1, speciality: name, ...options }),
					() => {
						if (!isSkillOpen(actor.uuid, key)) toggleSkillOpen(actor.uuid, key);
						const selector = `[data-skill="${key}"] [data-specialty="${CSS.escape(name)}"]`;
						return revealCore(sheet, actor, selector);
					},
				),
			});
		}
	}

	for (const ability of getAbilityRows(actor)) {
		const { key, name } = ability;
		const card = `[data-ability="${key}"]`;

		add(
			_loc('A5E.find.check', { ability: name }),
			'A5E.find.kinds.ability',
			ability.check,
			'fa-dice-d20',
			roll(
				(options) => actor.rollAbilityCheck(key, options),
				() => revealCore(sheet, actor, card),
			),
		);
		add(
			_loc('A5E.find.save', { ability: name }),
			'A5E.find.kinds.save',
			ability.save,
			'fa-shield',
			roll(
				(options) => actor.rollSavingThrow(key, options),
				() => revealCore(sheet, actor, card),
			),
		);
	}

	if (rolls) {
		const bonus = getDeterministicBonus(getDefaultInitiativeFormula(actor), actor.getRollData());

		add(
			_loc('A5E.find.initiative'),
			'A5E.find.kinds.roll',
			formatModifier(bonus ?? 0),
			'fa-dice-d20',
			() => rollInitiative(actor),
		);
	}

	return entries;
}

function getItemEntries({ actor, sheet, isLocked }: FindContext): FindEntry[] {
	const items: any[] = [...actor.items];
	const byUuid = new Map(items.map((item) => [item.uuid, item]));
	const isHidden = (item: any): boolean => {
		if (item.type !== 'object') return false;
		if (item.system.hidden) return true;

		const container = byUuid.get(item.system.containerId);
		return !!container && isHidden(container);
	};

	return items
		.filter((item) => !isLocked || !isHidden(item))
		.map((item) => {
			if (ORIGIN_TYPES.includes(item.type)) {
				return {
					name: item.name,
					kind: _loc(`TYPES.Item.${item.type}`),
					side: '',
					img: item.img,
					run: () => item.sheet.render(true),
				};
			}

			const data = getRowData(actor, item, null);
			// An item with uses of its own lists its only Action below, with uses of its own.
			const sub = data.actionIds.length === 1 ? getRowData(actor, item, data.actionIds[0]) : null;
			const ammo = (sub ?? data).ammo;
			const loaded = ammo?.options.find((option) => option.id === ammo.selected);

			const usable =
				actor.isOwner &&
				canUseRow({
					actionCount: item.actions?.count ?? 0,
					spent: data.spent || !!sub?.spent,
					short: data.short,
					outOfStock: (data.usesQuantity && !item.system.quantity) || loaded?.quantity === 0,
				});

			let verb = 'show';
			if (usable) verb = item.type === 'spell' ? 'cast' : 'use';

			return {
				name: item.name,
				kind: _loc(`A5E.find.kinds.${verb}`),
				side: data.facts.join(', '),
				img: data.img,
				run: usable ? () => useItem(item) : () => revealItem(sheet, actor, item),
			};
		});
}

function getBonusEntries({ actor, sheet }: FindContext): FindEntry[] {
	// Without its page, a Bonus has nowhere to be shown.
	if (!getTabVisibility(actor).bonuses) return [];

	return getBonusGroups(actor)
		.flatMap((group) => group.bonuses)
		.map((bonus) => ({
			name: bonus.name,
			kind: _loc('A5E.find.kinds.bonus'),
			side: getBonusValue(actor, bonus.type, bonus.data).text,
			img: bonus.img,
			run: () => revealBonus(sheet, actor, bonus),
		}));
}

function getEffectEntries({ actor, sheet, round }: FindContext): FindEntry[] {
	return getEffectGroups(actor).flatMap((group) =>
		group.effects.map((effect) => ({
			name: effect.name,
			kind: _loc('A5E.find.kinds.effect'),
			side:
				group.id === 'inactive'
					? _loc('A5E.find.inactive')
					: (getTimeLeft(effect, round)?.short ?? ''),
			img: effect.img,
			run: () => revealEffect(sheet, actor, effect, group.id),
		})),
	);
}

function getConditionEntries({ actor, sheet }: FindContext): FindEntry[] {
	const manager = game.a5e.ConditionManager;

	return getConditionTiles().map((condition) => {
		const { id, _id, img } = condition;
		let side = '';
		if (isConditionActive(actor, condition)) {
			side = manager.isLeveled(id)
				? _loc('A5E.find.level', { level: actor.effects.get(_id)?.system.level?.value ?? 0 })
				: _loc('A5E.find.active');
		}

		return {
			name: _loc(condition.name),
			kind: _loc('A5E.find.kinds.condition'),
			side,
			img: img as string,
			run: () => revealCondition(sheet, actor, id),
		};
	});
}

function getSettingEntries({ actor, sheet }: FindContext): FindEntry[] {
	if (!actor.isOwner || actor.pack) return [];

	const toEntry = (section: SettingSection['id'], setting: Setting, carrying: boolean) => {
		const name = _loc(setting.label);

		return {
			name: carrying ? _loc('A5E.find.carrying', { name: name.toLocaleLowerCase() }) : name,
			kind: _loc('A5E.find.kinds.setting'),
			side: getSettingText(actor, setting),
			icon: 'fa-solid fa-gear',
			run: () => revealSetting(sheet, actor, section, setting.path, carrying),
		};
	};

	return [
		...getSettingSections().flatMap(({ id, settings }) =>
			settings
				.filter((setting) => setting.isShown?.(actor) ?? true)
				.map((setting) => toEntry(id, setting, false)),
		),
		...getCarryingSettings().map((setting) => toEntry('inventory', setting, true)),
	];
}

function getPageEntries({ actor, sheet }: FindContext): FindEntry[] {
	return getCharacterTabs(actor)
		.filter((tab) => tab.display ?? true)
		.map((tab) => ({
			name: _loc(tab.label ?? tab.name),
			kind: _loc('A5E.find.kinds.page'),
			side: '',
			icon: tab.icon as string,
			run: () => revealPage(sheet, actor, tab.name),
		}));
}

function getSettingText(actor: any, setting: Setting): string {
	const value = getSettingValue(actor, setting);

	if (setting.kind === 'check') return _loc(value ? 'A5E.find.on' : 'A5E.find.off');
	if (setting.kind === 'ability') {
		const abilities: Record<string, string> = CONFIG.A5E.abilities;
		return _loc(abilities[String(value)] ?? '');
	}

	return String(value ?? '');
}

function formatModifier(value: number): string {
	return value < 0 ? `−${Math.abs(value)}` : `+${value}`;
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface FindContext {
	actor: any;
	sheet: any;
	isLocked: boolean;
	/** The round of the actor's fight, or null outside one. */
	round: number | null;
}

interface FindEntry {
	name: string;
	kind: string;
	side: string;
	icon?: string;
	img?: string;
	run: () => unknown;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getFindEntries, type FindContext, type FindEntry };
