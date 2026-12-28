import { generateExpandedChanges } from '#documents/activeEffect/utils/generateExpandedChanges.ts';
import { prepareAlignment } from '#utils/view/helpers/prepareAlignment.ts';
import { prepareArmorProficiencies } from '#utils/view/helpers/prepareArmorProficiencies.ts';
import { prepareConditionImmunities } from '#utils/view/helpers/prepareConditionImmunities.ts';
import { prepareConditionResistances } from '#utils/view/helpers/prepareConditionResistances.ts';
import { prepareCreatureSize } from '#utils/view/helpers/prepareCreatureSize.ts';
import { prepareCreatureTypes } from '#utils/view/helpers/prepareCreatureTypes.ts';
import { prepareDamageImmunities } from '#utils/view/helpers/prepareDamageImmunities.ts';
import { prepareDamageResistances } from '#utils/view/helpers/prepareDamageResistances.ts';
import { prepareDamageVulnerabilities } from '#utils/view/helpers/prepareDamageVulnerabilities.ts';
import { prepareLanguageProficiencies } from '#utils/view/helpers/prepareLanguageProficiencies.ts';
import { prepareManeuverTraditions } from '#utils/view/helpers/prepareManeuverTraditions.ts';
import { prepareMovementData } from '#utils/view/helpers/prepareMovementData.ts';
import { prepareSenses } from '#utils/view/helpers/prepareSenses.ts';
import { prepareToolProficiencies } from '#utils/view/helpers/prepareToolProficiencies.ts';
import { prepareWeaponProficiencies } from '#utils/view/helpers/prepareWeaponProficiencies.ts';

/** Lists a creature's traits as pills, each with what gave it. */
function getTraitGroups(actor: any): TraitGroup[] {
	const grants = [...(actor.grants?.values() ?? [])] as any[];
	const changes = getEffectChanges(actor);
	const { system } = actor;
	const source = actor._source.system;

	/** Pairs a pill with its sources, where each key may come from somewhere else. */
	function pill(label: string, keys: string[], lookup: Lookup): TraitPill {
		const found: TraitSource[] = [];
		let setByHand = false;

		for (const key of keys) {
			const granted = grants.filter((grant) => lookup.isGranting(grant, key));
			const changed = changes.filter((change) => lookup.isChanging(change, key));

			found.push(...granted.map(getGrantSource), ...changed.map(getEffectSource));
			setByHand ||= !granted.length && (!changed.length || lookup.isStored(key));
		}

		if (setByHand) found.push({ kind: 'hand', name: '' });

		const sources = [...new Map(found.map((s) => [`${s.kind}|${s.name}|${s.level}`, s])).values()];
		return { label, sources };
	}

	/** Looks up a list such as languages, which grants and Effects add keys to. */
	function listLookup(path: string, isGranting: Lookup['isGranting']): Lookup {
		return {
			isGranting,
			isChanging: (change, key) => change.key === path && change.values.includes(key),
			isStored: (key) => [foundry.utils.getProperty(actor._source, path)].flat().includes(key),
		};
	}

	function listPills(
		path: string,
		keys: string[],
		prepare: (data: any) => string[],
		isGranting: Lookup['isGranting'],
	): TraitPill[] {
		const lookup = listLookup(path, isGranting);

		return keys
			.map((key) => {
				const data = foundry.utils.expandObject({ [path]: [key] });
				return pill(prepare({ ...data, type: actor.type })[0], [key], lookup);
			})
			.sort(compareLabels);
	}

	function traitPills(type: string, keys: string[], prepare: (data: any) => string[]) {
		return listPills(`system.traits.${type}`, keys, prepare, (grant, key) =>
			isTraitGrant(grant, type, key),
		);
	}

	function proficiencyPills(
		type: string,
		path: string,
		keys: string[],
		prepare: (data: any) => string[],
	) {
		return listPills(path, keys, prepare, (grant, key) => isProficiencyGrant(grant, type, key));
	}

	function weaponPills(): TraitPill[] {
		const path = 'system.proficiencies.weapons';
		const lookup = listLookup(path, (grant, key) => isProficiencyGrant(grant, 'weapon', key));
		let rest: string[] = [...system.proficiencies.weapons];
		const pills: TraitPill[] = [];

		for (const category of ['simple', 'martial', 'rare', 'miscellaneous']) {
			const all = Object.keys(CONFIG.A5E.weaponsPlural[category]);
			if (!all.every((key) => rest.includes(key))) continue;

			rest = rest.filter((key) => !all.includes(key));
			pills.push(pill(_loc(`A5E.weapons.categories.${category}`), all, lookup));
		}

		for (const key of rest) {
			const data = { system: { proficiencies: { weapons: [key] } } };
			pills.push(pill(prepareWeaponProficiencies(data)[0] || key, [key], lookup));
		}

		return pills.sort(compareLabels);
	}

	/** Builds movement or senses, which are distances that bonuses and Effects change. */
	function distancePills(
		type: 'movement' | 'senses',
		prepare: (data: any) => string[],
	): TraitPill[] {
		const contextKey = type === 'movement' ? 'movementTypes' : 'senses';
		const covers = (bonus: any, key: string) => !!bonus?.context?.[contextKey]?.includes(key);
		const isGrantBonus = (grant: any) =>
			grant.applied.grantType === 'bonus' && grant.applied.bonusType === type;

		const grantedIds = new Set(grants.filter(isGrantBonus).map((g) => g.applied.bonusId));

		const lookup: Lookup = {
			isGranting: (grant, key) =>
				isGrantBonus(grant) && covers(system.bonuses[type]?.[grant.applied.bonusId], key),

			isChanging: (change, key) =>
				change.key.startsWith(`system.attributes.${type}.${key}.`) ||
				(key === 'fly' && change.key === 'system.attributes.movement.traits.hover') ||
				(change.key === `flags.a5e.effects.bonuses.${type}` &&
					change.values.some((bonus) => covers(bonus, key))),

			isStored: (key) =>
				source.attributes[type][key]?.distance > 0 ||
				source.attributes[type][key]?.unit === 'unlimited' ||
				Object.entries(source.bonuses?.[type] ?? {}).some(
					([id, bonus]) => !grantedIds.has(id) && covers(bonus, key),
				),
		};

		const { [type]: distances } = system.attributes;

		return Object.keys(distances)
			.filter((key) => key !== 'traits')
			.flatMap((key) => {
				const data = { [key]: distances[key] };
				// Skips an empty entry, which would choke the senses helper and only movement has.
				if (distances.traits) data.traits = distances.traits;
				const [label] = prepare({ system: { attributes: { [type]: data } } });

				return label ? [pill(label, [key], lookup)] : [];
			});
	}

	function conditionResistancePills(): TraitPill[] {
		const entries = Object.entries<any>(system.traits.conditionResistances ?? {});

		return entries
			.flatMap(([id, entry]) => {
				const conditionResistances = { [id]: entry };
				const [label] = prepareConditionResistances({
					system: { traits: { conditionResistances } },
				});

				if (!label) return [];

				// Treats only un-stored entries as an Effect's, as Effects add them under new ids.
				const isStored = id in (source.traits.conditionResistances ?? {});

				return pill(label, [id], {
					isGranting: (grant) => !!grant.applied.resistanceIds?.includes(id),

					isChanging: (change) =>
						!isStored &&
						change.key === 'flags.a5e.effects.conditionResistances' &&
						change.values.some((value) =>
							(value.condition ? [value] : Object.values<any>(value)).some(
								(added) => added?.condition === entry.condition,
							),
						),

					isStored: () => isStored,
				});
			})
			.sort(compareLabels);
	}

	function creatureTypePills(): TraitPill[] {
		const path = 'system.details.creatureTypes';
		const pills = listPills(
			path,
			system.details.creatureTypes,
			prepareCreatureTypesOnly,
			(grant, key) => isTraitGrant(grant, 'creatureTypes', key),
		);

		for (const [flag, name] of [
			['isShapechanger', 'shapechanger'],
			['isSquad', 'squad'],
			['isSwarm', 'swarm'],
		]) {
			if (!system.details[flag]) continue;

			pills.push(
				pill(_loc(`A5E.details.creature.labels.${name}`), [flag], {
					isGranting: () => false,
					isChanging: (change, key) => change.key === `system.details.${key}`,
					isStored: (key) => !!source.details[key],
				}),
			);
		}

		return pills;
	}

	const groups: (TraitGroup | false)[] = [
		{
			id: 'movement',
			heading: 'A5E.details.movement.title',
			dialogMethod: 'configureMovement',
			propertyKey: 'system.attributes.movement',
			pills: distancePills('movement', prepareMovementData),
		},
		{
			id: 'senses',
			heading: 'A5E.senses.special',
			dialogMethod: 'configureSenses',
			propertyKey: 'system.attributes.senses',
			pills: distancePills('senses', prepareSenses),
		},
		{
			id: 'languages',
			heading: 'A5E.details.languages',
			dialogMethod: 'configureLanguages',
			propertyKey: 'system.proficiencies.languages',
			pills: proficiencyPills(
				'languages',
				'system.proficiencies.languages',
				system.proficiencies.languages,
				prepareLanguageProficiencies,
			),
		},
		{
			id: 'conditionImmunities',
			heading: 'A5E.traits.headings.conditions.immunities',
			dialogMethod: 'configureConditionImmunities',
			propertyKey: 'system.traits.conditionImmunities',
			pills: traitPills(
				'conditionImmunities',
				system.traits.conditionImmunities,
				prepareConditionImmunities,
			),
		},
		{
			id: 'conditionResistances',
			heading: 'A5E.traits.headings.conditions.resistances',
			dialogMethod: 'configureConditionResistances',
			propertyKey: 'system.traits.conditionResistances',
			pills: conditionResistancePills(),
		},
		{
			id: 'damageImmunities',
			heading: 'A5E.traits.headings.damage.immunities',
			dialogMethod: 'configureDamageImmunities',
			propertyKey: 'system.traits.damageImmunities',
			pills: traitPills(
				'damageImmunities',
				system.traits.damageImmunities,
				prepareDamageImmunities,
			),
		},
		{
			id: 'damageResistances',
			heading: 'A5E.traits.headings.damage.resistances',
			dialogMethod: 'configureDamageResistances',
			propertyKey: 'system.traits.damageResistances',
			pills: traitPills(
				'damageResistances',
				system.traits.damageResistances,
				prepareDamageResistances,
			),
		},
		{
			id: 'damageVulnerabilities',
			heading: 'A5E.traits.headings.damage.vulnerabilities',
			dialogMethod: 'configureDamageVulnerabilities',
			propertyKey: 'system.traits.damageVulnerabilities',
			pills: traitPills(
				'damageVulnerabilities',
				system.traits.damageVulnerabilities,
				prepareDamageVulnerabilities,
			),
		},
		actor.type === 'character' && {
			id: 'traditions',
			heading: 'A5E.maneuvers.headings.traditionPlural',
			dialogMethod: 'configureManeuverTraditions',
			propertyKey: 'system.proficiencies.traditions',
			pills: proficiencyPills(
				'tradition',
				'system.proficiencies.traditions',
				system.proficiencies.traditions ?? [],
				prepareManeuverTraditions,
			),
		},
		{
			id: 'weapons',
			heading: 'A5E.weapons.proficiencies',
			dialogMethod: 'configureWeaponProficiencies',
			propertyKey: 'system.proficiencies.weapons',
			pills: weaponPills(),
		},
		{
			id: 'armor',
			heading: 'A5E.armorClass.headings.proficiencies',
			dialogMethod: 'configureArmorProficiencies',
			propertyKey: 'system.proficiencies.armor',
			pills: proficiencyPills(
				'armor',
				'system.proficiencies.armor',
				system.proficiencies.armor,
				prepareArmorProficiencies,
			),
		},
		{
			id: 'tools',
			heading: 'A5E.tools.proficiencies',
			dialogMethod: 'configureToolProficiencies',
			propertyKey: 'system.proficiencies.tools',
			pills: proficiencyPills(
				'tool',
				'system.proficiencies.tools',
				system.proficiencies.tools,
				prepareToolProficiencies,
			),
		},
		{
			id: 'size',
			heading: 'A5E.traits.size.title',
			dialogMethod: 'configureSizeCategory',
			propertyKey: 'system.traits.size',
			pills: [
				pill(
					prepareCreatureSize(actor)[0],
					[system.traits.size],
					listLookup('system.traits.size', (grant, key) => isTraitGrant(grant, 'size', key)),
				),
			],
		},
		{
			id: 'creatureTypes',
			heading: 'A5E.details.creature.labels.types',
			dialogMethod: 'configureCreatureTypes',
			propertyKey: 'system.details.creatureTypes',
			pills: creatureTypePills(),
		},
		{
			id: 'alignment',
			heading: 'A5E.traits.headings.alignments',
			dialogMethod: 'configureAlignment',
			propertyKey: 'system.traits.alignment',
			pills: traitPills('alignment', system.traits.alignment ?? [], prepareAlignment),
		},
	];

	return groups.filter((group) => !!group);
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------

/** Collects the changes of running Effects, with "all of them" keys spelled out. */
function getEffectChanges(actor: any): EffectChange[] {
	const changes: any[] = [];

	for (const effect of actor.allApplicableEffects()) {
		if (!effect.active) continue;

		for (const { key, type, value } of effect.system.getChanges()) {
			if (key && type !== 'subtract') changes.push({ key, value, effect });
		}
	}

	generateExpandedChanges(changes);

	return changes.map(({ key, value, effect }) => {
		const all = /^flags\.a5e\.effects\.(damage\w+|conditionImmunities)\.all$/.exec(key)?.[1];
		if (!all) return { key, values: [parseValue(value)].flat(), effect };

		const config = all === 'conditionImmunities' ? 'conditions' : 'damageTypes';
		return { key: `system.traits.${all}`, values: Object.keys(CONFIG.A5E[config]), effect };
	});
}

/** Reads list and object values, which an Effect may store as JSON text. */
function parseValue(value: unknown): any {
	if (typeof value !== 'string' || !/^\s*[[{]/.test(value)) return value;

	try {
		return JSON.parse(value);
	} catch {
		return value;
	}
}

function getGrantSource(grant: any): TraitSource {
	const isClassLevel = grant.item?.type === 'class' && grant.levelType === 'class';

	return {
		kind: 'grant',
		name: grant.item?.name ?? grant.name,
		level: isClassLevel ? grant.level : undefined,
	};
}

function getEffectSource({ effect }: EffectChange): TraitSource {
	const item = effect.parent?.documentName === 'Item' ? effect.parent.name : null;
	const name = item && item !== effect.name ? `${effect.name} (${item})` : effect.name;

	return { kind: 'effect', name };
}

function isTraitGrant(grant: any, type: string, key: string): boolean {
	const { grantType, traitType, selected, upgraded } = grant.applied;
	if (grantType !== 'trait') return false;

	// Handles a damage resistance upgraded into an immunity instead.
	if (traitType === 'damageResistances' && upgraded?.includes(key)) {
		return type === 'damageImmunities';
	}

	if (traitType !== type) return false;
	return type === 'size' ? selected[0] === key : selected.includes(key);
}

function isProficiencyGrant(grant: any, type: string, key: string): boolean {
	const { grantType, selected } = grant.applied;

	if (type === 'languages' && isTraitGrant(grant, type, key)) return true;
	return grantType === 'proficiency' && selected.includes(`${type}:${key}`);
}

/** Leaves out the shapechanger, squad and swarm labels, which get their own sources. */
function prepareCreatureTypesOnly({ system }: any): string[] {
	return prepareCreatureTypes({
		system: { details: { creatureTypes: system.details.creatureTypes } },
	});
}

function compareLabels(a: TraitPill, b: TraitPill): number {
	return a.label.toLowerCase().localeCompare(b.label.toLowerCase());
}

// ----------------------------------------------
// Types
// ----------------------------------------------

type TraitSource = {
	kind: 'grant' | 'effect' | 'hand';
	name: string;
	/** Holds the class level that granted it. */
	level?: number;
};

type TraitPill = { label: string; sources: TraitSource[] };

type TraitGroup = {
	id: string;
	heading: string;
	dialogMethod: string;
	propertyKey: string;
	pills: TraitPill[];
};

type EffectChange = { key: string; values: any[]; effect: any };

type Lookup = {
	isGranting: (grant: any, key: string) => boolean;
	isChanging: (change: EffectChange, key: string) => boolean;
	isStored: (key: string) => boolean;
};

// ----------------------------------------------
// Exports
// ----------------------------------------------

export type { TraitGroup, TraitPill, TraitSource };
export { getTraitGroups };
