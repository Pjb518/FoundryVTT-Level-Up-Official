export default function registerActiveEffectConfig() {
	const ACTIVE_EFFECT_TYPES = {
		CUSTOM: 0,
		MULTIPLY: 1,
		ADD: 2,
		SUBTRACT: 3,
		DOWNGRADE: 4,
		UPGRADE: 5,
		OVERRIDE: 6,
		CONDITIONAL: 7,
	};

	const ACTIVE_EFFECT_CHANGE_TYPES = {
		custom: 'Custom',
		multiply: 'Multiply',
		add: 'Add',
		subtract: 'Subtract',
		downgrade: 'Downgrade',
		upgrade: 'Upgrade',
		override: 'Override',
		conditional: 'Conditional',
	};

	const ACTIVE_EFFECT_PHASES = {
		applyAEs: 'initial',
		afterDerived: 'final',
		initial: 0,
		final: 1,
	};

	const activeEffectTypes = {
		onUse: 'A5E.effects.types.plural.onUse',
		ongoing: 'A5E.effects.types.plural.ongoing',
		inactive: 'A5E.effects.types.plural.inactive',
		passive: 'A5E.effects.types.plural.passive',
		temporary: 'A5E.effects.types.plural.temporary',
	};

	const conditionIconsDefault = {
		blinded: 'icons/svg/blind.svg',
		bloodied: 'icons/svg/blood.svg',
		charmed: 'systems/a5e/assets/icons/charmed.svg',
		concentration: 'systems/a5e/assets/icons/concentration.svg',
		confused: 'systems/a5e/assets/icons/confused.svg',
		corruption: 'systems/a5e/assets/icons/corruption.svg',
		dazzled: 'systems/a5e/assets/icons/dazzled.svg',
		deafened: 'icons/svg/deaf.svg',
		dead: 'icons/svg/skull.svg',
		doomed: 'systems/a5e/assets/icons/doomed.svg',
		encumbered: 'systems/a5e/assets/icons/encumbered.svg',
		enervated: 'systems/a5e/assets/icons/enervated.svg',
		fatigue: 'systems/a5e/assets/icons/fatigue.svg',
		fixated: 'systems/a5e/assets/icons/fixated.svg',
		frightened: 'icons/svg/terror.svg',
		grappled: 'systems/a5e/assets/icons/grappled.svg',
		hungover: 'systems/a5e/assets/icons/hungover.svg',
		incapacitated: 'systems/a5e/assets/icons/incapacitated.svg',
		inebriated: 'systems/a5e/assets/icons/inebriated.svg',
		invisible: 'icons/svg/invisible.svg',
		paralyzed: 'icons/svg/paralysis.svg',
		petrified: 'systems/a5e/assets/icons/petrified.svg',
		poisoned: 'icons/svg/poison.svg',
		prone: 'icons/svg/falling.svg',
		rattled: 'systems/a5e/assets/icons/rattled.svg',
		restrained: 'icons/svg/net.svg',
		slowed: 'systems/a5e/assets/icons/slowed.svg',
		strife: 'systems/a5e/assets/icons/strife.svg',
		stunned: 'icons/svg/daze.svg',
		unconscious: 'icons/svg/unconscious.svg',
	};

	Array.from(
		{ length: 10 },
		(_, i) =>
			(conditionIconsDefault[`generic${i + 1}`] = `systems/a5e/assets/icons/circle${i + 1}.svg`),
	);

	const actionActiveEffectTypes = {
		onUse: 'A5E.effects.types.singular.onUse',
	};

	const actionActiveEffectTypesPlural = {
		onUse: 'A5E.effects.types.plural.onUse',
	};

	const itemActiveEffectTypes = {
		passive: 'A5E.effects.types.singular.passive',
	};

	const itemActiveEffectTypesPlural = {
		passive: 'A5E.effects.types.plural.passive',
	};

	const effectDurationTypes = {
		seconds: 'A5E.effects.durationTypes.plural.seconds',
		rounds: 'A5E.effects.durationTypes.plural.roundsAndTurns',
	};

	const effectDurationUnits = {
		seconds: 'A5E.effects.durationUnits.plural.seconds',
		minutes: 'A5E.effects.durationUnits.plural.minutes',
		hours: 'A5E.effects.durationUnits.plural.hours',
	};

	const effectApplyTo = {
		targets: 'A5E.effects.applyTo.targets',
		self: 'A5E.effects.applyTo.self',
		both: 'A5E.effects.applyTo.both',
	};

	const effectDurationSource = {
		effect: 'A5E.effects.durationSource.effect',
		action: 'A5E.effects.durationSource.action',
	};

	const effectActiveWhen = {
		always: 'A5E.effects.activeWhen.always',
		carried: 'A5E.effects.activeWhen.carried',
		equipped: 'A5E.effects.activeWhen.equipped',
		attuned: 'A5E.effects.activeWhen.attuned',
	};

	const effectMinLevelSource = {
		character: 'A5E.effects.minLevel.character',
		class: 'A5E.effects.minLevel.class',
	};

	const effectTriggerActions: Record<
		string,
		{
			label: string;
			/** Skips rolling action.formula when false, passing a total of 0. */
			rollsFormula?: boolean;
			/** Hides the action on events that fire after the effect is gone. */
			requiresEffect?: boolean;
			handler: (
				actor: any,
				total: number,
				context: { effect: any; trigger: any; extraData: Record<string, unknown> },
			) => Promise<unknown>;
		}
	> = {
		tempHp: {
			label: 'A5E.effects.triggers.actions.tempHp',
			handler: async (actor, total) => {
				// Skips rolls that don't beat current temp HP
				if (total <= (actor.system.attributes.hp.temp ?? 0)) return;
				return actor.applyHealing(total, 'temporaryHealing');
			},
		},
		healing: {
			label: 'A5E.effects.triggers.actions.healing',
			handler: async (actor, total) => actor.applyHealing(total),
		},
		damage: {
			label: 'A5E.effects.triggers.actions.damage',
			handler: async (actor, total, { trigger }) =>
				actor.applyDamage(total, trigger.action.damageType),
		},
		save: {
			label: 'A5E.effects.triggers.actions.save',
			rollsFormula: false,
			requiresEffect: true,
			handler: async (actor, _total, { effect, trigger }) => {
				const { ability, dc } = trigger.action;
				if (!ability) return;

				const card = await actor.rollSavingThrow(ability, { skipRollDialog: true });
				const result = card?.rolls?.[0]?.total;

				// Leaves the effect for manual handling when there's no DC to compare
				if (dc == null || result == null || result < dc) return;
				return effect.delete();
			},
		},
		removeEffect: {
			label: 'A5E.effects.triggers.actions.removeEffect',
			rollsFormula: false,
			requiresEffect: true,
			handler: async (_actor, _total, { effect }) => {
				if (!effect.parent?.effects?.has(effect.id)) return;
				return effect.delete();
			},
		},
		consumeUse: {
			label: 'A5E.effects.triggers.actions.consumeUse',
			rollsFormula: false,
			requiresEffect: true,
			handler: async (_actor, _total, { effect }) => {
				const { value, max } = effect.system.uses;
				if (max == null || !effect.parent?.effects?.has(effect.id)) return;
				if (value <= 1) return effect.delete();
				return effect.update({ 'system.uses.value': value - 1 });
			},
		},
		applyCondition: {
			label: 'A5E.effects.triggers.actions.applyCondition',
			rollsFormula: false,
			handler: async (actor, _total, { effect, trigger }) => {
				const { condition } = trigger.action;
				if (!condition) return;

				const updates = effect
					? { 'system.origin': { ...effect.system.origin, effect: effect.uuid } }
					: undefined;

				return actor.toggleStatusEffect(condition, { active: true, updates });
			},
		},
		macro: {
			label: 'A5E.effects.triggers.actions.macro',
			rollsFormula: false,
			handler: async (actor, _total, { effect, trigger, extraData }) => {
				const macro = trigger.action.macro ? await fromUuid(trigger.action.macro) : null;
				if (!(macro instanceof Macro)) return;
				return macro.execute({ actor, effect, trigger, ...extraData } as any);
			},
		},
	};

	const effectTriggerEvents = {
		turnStart: 'A5E.effects.triggers.events.turnStart',
		turnEnd: 'A5E.effects.triggers.events.turnEnd',
		apply: 'A5E.effects.triggers.events.apply',
		remove: 'A5E.effects.triggers.events.remove',
		damageTaken: 'A5E.effects.triggers.events.damageTaken',
		shortRest: 'A5E.effects.triggers.events.shortRest',
		longRest: 'A5E.effects.triggers.events.longRest',
		combatStart: 'A5E.effects.triggers.events.combatStart',
		combatEnd: 'A5E.effects.triggers.events.combatEnd',
	};

	const EXPANDED_EFFECTS = new Set([
		'system.attributes.spellDC',
		'flags.a5e.effects.movement.allDistances',
		'flags.a5e.effects.movement.allUnits',

		'flags.a5e.effects.expertiseDice.all',
		'flags.a5e.effects.expertiseDice.allChecks',
		'flags.a5e.effects.expertiseDice.allSaves',
		'flags.a5e.effects.expertiseDice.attack.all',
		'flags.a5e.effects.grants.rollMode.attack.all',
		'flags.a5e.effects.rollMode.attack.all',
		'flags.a5e.effects.rollMode.abilityCheck.all',
		'flags.a5e.effects.rollMode.abilitySave.all',
		'flags.a5e.effects.rollMode.skillCheck.all',

		'flags.a5e.effects.senses.allDistances',
		'flags.a5e.effects.senses.allUnits',
	]);

	return {
		ACTIVE_EFFECT_TYPES,
		ACTIVE_EFFECT_CHANGE_TYPES,
		ACTIVE_EFFECT_PHASES,
		activeEffectTypes,
		conditionIconsDefault,
		actionActiveEffectTypes,
		actionActiveEffectTypesPlural,
		itemActiveEffectTypes,
		itemActiveEffectTypesPlural,
		effectDurationTypes,
		effectApplyTo,
		effectDurationSource,
		effectActiveWhen,
		effectMinLevelSource,
		effectTriggerActions,
		effectTriggerEvents,
		effectDurationUnits,
		EXPANDED_EFFECTS,
	};
}
