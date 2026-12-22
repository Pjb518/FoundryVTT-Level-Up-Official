import { rollDataShapes } from '#validation/checks/formulas/rollDataShapes.mjs';
import { rollDataValue as value } from '#validation/checks/formulas/rollDataValue.mjs';

let actorRollDataShape;

function mapKeysTo(keys, shape) {
	return Object.fromEntries([...keys].map((key) => [key, shape]));
}

export function createActorRollDataShape(context) {
	actorRollDataShape ??= {
		prof: value,
		level: value,
		maneuverDC: value,
		spellDC: value,
		finesse: { mod: value },
		spell: { mod: value },
		spellcasting: { mod: value },
		abilities: mapKeysTo(context.abilityKeys, rollDataShapes.ability),
		...mapKeysTo(context.abilityKeys, rollDataShapes.ability),
		skills: mapKeysTo(context.skillKeys, rollDataShapes.skill),
		...mapKeysTo(context.skillKeys, rollDataShapes.skill),
		attributes: rollDataShapes.attributes,
		details: rollDataShapes.details,
	};
	return actorRollDataShape;
}
