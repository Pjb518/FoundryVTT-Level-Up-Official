import { getDeterministicBonus } from '../dice/getDeterministicBonus.ts';

export function calculateCarryCapacity(actor: Creature) {
	const data = actor.system.attributes.carryingCapacity;
	const granted = getGrantedCarryingCapacity(actor);

	const ability = getHighestAbility(actor, [data.ability || 'str', ...granted.abilities]);
	const multiplier = data.multiplier * granted.multiplier;

	const score = getScore(actor, ability);
	const size = getCarrySize(actor.system.traits.size, data.sizeSteps + granted.sizeSteps);
	const calculated =
		(score + data.scoreBonus + granted.scoreBonus) *
			15 *
			CONFIG.A5E.carryCapacityMultiplier[size] *
			multiplier +
		data.bonus +
		granted.bonus;

	return {
		value: Math.max(data.override ?? calculated, 0),
		ability,
		bulkyBonus: data.bulkyBonus + granted.bulkyBonus,
	};
}

/** Sums what applied settings grants add, which is never stored on the actor */
function getGrantedCarryingCapacity(actor: Creature) {
	const granted = {
		abilities: [] as string[],
		scoreBonus: 0,
		sizeSteps: 0,
		multiplier: 1,
		bonus: 0,
		bulkyBonus: 0,
	};

	const grants = actor.type === 'character' ? (actor.grants?.byType('settings') ?? []) : [];
	if (!grants.length) return granted;

	const rollData = actor.getRollData();
	const resolve = (formula?: string | number) => getDeterministicBonus(formula ?? 0, rollData) ?? 0;

	grants.forEach((grant) => {
		const settings: Record<string, any> = grant.config.settings ?? {};

		if (settings.carryingCapacityAbility) {
			granted.abilities.push(settings.carryingCapacityAbility);
		}

		granted.scoreBonus += resolve(settings.carryingCapacityScoreBonus);
		granted.sizeSteps += settings.carryingCapacitySizeSteps ?? 0;
		granted.bonus += resolve(settings.carryingCapacityBonus);
		granted.bulkyBonus += resolve(settings.carryingCapacityBulkyBonus);
		granted.multiplier *= settings.carryingCapacityMultiplier ?? 1;
	});

	return granted;
}

function getScore(actor: Creature, ability: string) {
	return actor.system.abilities[ability]?.value ?? 0;
}

function getHighestAbility(actor: Creature, abilities: string[]) {
	return abilities.reduce((best, ability) =>
		getScore(actor, ability) > getScore(actor, best) ? ability : best,
	);
}

function getCarrySize(actorSize: string, steps: number) {
	const sizes = Object.keys(CONFIG.A5E.actorSizes);
	const index = sizes.indexOf(actorSize || 'med');
	const moved = Math.min(Math.max(index + steps, 0), sizes.length - 1);

	return sizes[moved] as keyof typeof CONFIG.A5E.carryCapacityMultiplier;
}
