import type {
	EnricherDefinition,
	EnricherText,
	KnownValues,
	Owner,
	ParseResult,
} from '#managers/A5eEnricherManager.ts';

import { isFormula, readParameters } from './syntax.ts';
import {
	createInvalidEnricher,
	createRollElement,
	findRollers,
	getEnricherOwner,
	getOwner,
	postEnricherMessage,
} from './utils.ts';

const damage: EnricherDefinition<DamageArguments> = {
	name: 'damage',

	parse: parseDamage,

	getText(args, options) {
		return args.label || getDefaultLabel(args.rolls, getOwner(options));
	},

	async render(args, options) {
		const { rolls } = args;
		const invalid = rolls.find(({ formula }) => !Roll.validate(formula));
		if (invalid) return createInvalidEnricher(`Invalid formula: ${invalid.formula}.`);

		const label = args.label || getDefaultLabel(rolls, getOwner(options));

		return createRollElement(label, { rolls: JSON.stringify(rolls), label: args.label });
	},

	async click(link) {
		const rolls: DamageEnricherRoll[] = JSON.parse(link.dataset.rolls!);
		const { actor, item } = await getEnricherOwner(link);
		// Takes one roller only, as selected tokens are usually the targets
		const roller = actor ?? findRollers(link, canRoll)[0] ?? null;

		if (!roller && rolls.some(({ formula }) => formula.includes('@'))) {
			ui.notifications?.error(_loc('A5E.enrichers.noRoller'));
			return;
		}

		await postDamageCard(rolls, roller, item, link.dataset.label);
	},
};

// ----------------------------------------------
// Helpers
// ----------------------------------------------

/**
 * Reads `2d6[fire] + 1d8[cold]`, where a type covers everything since the one before it.
 *
 * A formula with no type at all is read as a single untyped roll.
 */
function parseDamage(
	{ parts, label }: EnricherText,
	known: KnownValues,
): ParseResult<DamageArguments> {
	const parameters = readParameters(parts);
	if ('error' in parameters) return parameters;

	const { first, options } = parameters.args;
	if (!first) return { error: 'No formula provided.' };
	if (parts.length > 1 || Object.keys(options).length) {
		return { error: 'Damage enrichers take no options.' };
	}

	const rolls = readRolls(first, [...known.damageTypes, ...known.healingTypes]);
	if ('error' in rolls) return rolls;

	const args: DamageArguments = { rolls: rolls.args };
	if (label) args.label = label;

	return { args };
}

/**
 * Splits a formula into one roll per type, joining repeated types.
 */
function readRolls(text: string, types: string[]): ParseResult<DamageEnricherRoll[]> {
	// Alternates between formulas and the types that follow them
	const chunks = text.split(/\[([^[\]]*)\]/);
	const rest = chunks.pop()!.trim();

	if (!chunks.length) {
		if (!isFormula(rest)) return { error: `Invalid formula: ${rest}.` };
		return { args: [{ formula: rest }] };
	}
	if (rest) {
		if (!isFormula(rest)) return { error: `Invalid formula: ${text}.` };
		return { error: `Part of the formula has no type: ${rest}.` };
	}

	const rolls: DamageEnricherRoll[] = [];

	for (let index = 0; index < chunks.length; index += 2) {
		let formula = chunks[index].trim();

		if (index) {
			if (!formula.startsWith('+')) return { error: `Join typed parts with +: ${text}.` };
			formula = formula.slice(1).trim();
		}
		if (!isFormula(formula)) return { error: `Invalid formula: ${formula || text}.` };

		const written = normalize(chunks[index + 1]);
		const type = types.find((key) => normalize(key) === written);
		if (!type) return { error: `Unknown damage type: ${chunks[index + 1]}.` };

		const existing = rolls.find((roll) => roll.type === type);
		if (existing) existing.formula += ` + ${formula}`;
		else rolls.push({ formula, type });
	}

	return { args: rolls };
}

function normalize(value: string): string {
	return value.replace(/\s/g, '').toLowerCase();
}

function canRoll(actor: any) {
	return Boolean(actor.system.attributes?.hp);
}

/**
 * Names the rolls, filling in the owner's values when there is an owner.
 */
function getDefaultLabel(rolls: DamageEnricherRoll[], { actor, item }: Owner) {
	const rollData = actor?.getRollData(item as any);

	return rolls
		.map(({ formula, type }) => {
			const text = rollData ? Roll.replaceFormulaData(formula, rollData) : formula;
			return type ? `${text} ${getTypeName(type)}` : text;
		})
		.join(' + ');
}

function getTypeName(type: string) {
	const { damageTypes, healingTypes } = CONFIG.A5E;
	const names: Record<string, string> = { ...damageTypes, ...healingTypes };

	return _loc(names[type]);
}

/**
 * Posts the rolls as the chat card of an action, which holds the apply buttons.
 */
async function postDamageCard(
	rolls: DamageEnricherRoll[],
	actor: Creature | null,
	item: Item.OfType<'base'> | null,
	userLabel?: string,
) {
	const rollData = actor?.getRollData(item as any) ?? {};
	const evaluated: Roll[] = [];
	const cardData: Record<string, unknown>[] = [];

	try {
		for (const { formula, type } of rolls) {
			const isHealing = !!type && type in CONFIG.A5E.healingTypes;
			const RollClass = isHealing ? CONFIG.Dice.BaseRoll : CONFIG.Dice.DamageRoll;

			evaluated.push(
				await new RollClass(formula, rollData as any).evaluate({ allowInteractive: true }),
			);

			if (isHealing) {
				cardData.push({
					healingType: type,
					label: getTypeName(type),
					userLabel,
					type: 'healing',
				});
				continue;
			}

			cardData.push({
				canCrit: false,
				damageType: type,
				label: type
					? _loc('A5E.damage.labels.specific', { damageType: getTypeName(type) })
					: _loc('A5E.damage.title'),
				userLabel,
				type: 'damage',
			});
		}
	} catch (error) {
		console.error(error);
		ui.notifications?.error(_loc('A5E.enrichers.rollFailed'));
		return;
	}

	await postEnricherMessage(actor, {
		sound: CONFIG.sounds.dice,
		rolls: evaluated,
		system: {
			actorId: actor?.uuid ?? '',
			actorName: actor?.name ?? game.user?.name,
			img: (actor as any)?.token?.texture.src ?? actor?.img ?? game.user?.avatar,
			rollData: cardData,
			rollType: 'damage',
		},
		type: 'roll',
	});
}

// ----------------------------------------------
// Types
// ----------------------------------------------

interface DamageArguments {
	rolls: DamageEnricherRoll[];
	label?: string;
}

interface DamageEnricherRoll {
	formula: string;
	/** Holds a damage or healing type, and is missing for untyped damage. */
	type?: string;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------

export { damage };
