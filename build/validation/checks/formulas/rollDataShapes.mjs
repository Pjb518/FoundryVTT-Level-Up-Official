import { rollDataValue as value } from '#validation/checks/formulas/rollDataValue.mjs';

const distance = { distance: value };
const currentAndMax = { current: value, max: value };

export const rollDataShapes = {
	ability: {
		value,
		mod: value,
		check: { mod: value },
		save: { mod: value, proficient: value },
	},
	skill: {
		mod: value,
		passive: value,
		proficient: value,
		deterministicBonus: value,
		bonuses: { passive: value },
	},
	attributes: {
		ac: { value },
		attunement: currentAndMax,
		concentration: { limit: value },
		corruption: value,
		death: { success: value, failure: value },
		exertion: currentAndMax,
		fatigue: value,
		favorPoints: currentAndMax,
		hp: { value, baseMax: value, temp: value, bonus: value, max: value },
		inebriated: value,
		keyKnowledge: value,
		maneuverDC: value,
		movement: { burrow: distance, climb: distance, fly: distance, swim: distance, walk: distance },
		prof: value,
		projectTime: value,
		religiousFavors: value,
		senses: {
			blindsight: distance,
			darkvision: distance,
			tremorsense: distance,
			truesight: distance,
		},
		spellDC: value,
		strife: value,
	},
	details: { level: value, prestige: value, xp: value },
	item: { uses: { value, max: value }, level: value, quantity: value },
	class: { level: value, hitDiceSize: value, hitDiceUsed: value },
	resource: { value, max: value },
};
