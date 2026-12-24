// oxlint-disable-next-line typescript/no-extraneous-class -- Groups trigger dispatch like other managers
class EffectTriggerManager {
	static #running = new Set<string>();

	/** Runs on the active GM only, via the Encounter turn hooks. */
	static async dispatchTurnEvent(
		event: TurnEvent,
		combat: Combat.Implementation,
		combatant: Combatant.Implementation,
		context: TurnContext,
	): Promise<void> {
		// Skips turns jumped over in the tracker
		if (context.skipped) return;

		const turnActor = combatant.actor;
		if (!turnActor) return;

		const fireKey = `${combat.id}.${context.round}.${context.turn}`;

		for (const actor of EffectTriggerManager.#combatActors(combat)) {
			await EffectTriggerManager.#fireAll(actor, event, {
				fireKey,
				filter: (effect, trigger) =>
					trigger.whose === 'source'
						? effect.system.origin?.actor === turnActor.uuid
						: actor === turnActor,
			});
		}
	}

	/** Runs on the active GM only, via the Encounter hooks. */
	static async dispatchCombatEvent(
		event: CombatEvent,
		combat: Combat.Implementation,
	): Promise<void> {
		for (const actor of EffectTriggerManager.#combatActors(combat)) {
			await EffectTriggerManager.#fireAll(actor, event);
		}
	}

	/** Runs on the client that changed the actor. */
	static async dispatchActorEvent(
		event: ActorEvent,
		actor: Actor.Implementation,
		extraData: Record<string, unknown> = {},
	): Promise<void> {
		// Stops loops like a damage trigger firing on damageTaken
		const key = `${actor.uuid}.${event}`;
		if (EffectTriggerManager.#running.has(key)) return;

		EffectTriggerManager.#running.add(key);
		try {
			await EffectTriggerManager.#fireAll(actor, event, { extraData });
		} finally {
			EffectTriggerManager.#running.delete(key);
		}
	}

	/** Runs on the client that created or deleted the effect. */
	static async dispatchEffectEvent(event: EffectEvent, effect: any): Promise<void> {
		// Skips templates on items and passive effects
		const actor = effect.parent;
		if (!(actor instanceof Actor) || effect.type === 'passive') return;

		// Skips effects created disabled or suppressed
		if (event === 'apply' && !effect.active) return;

		for (const trigger of effect.system.triggers ?? []) {
			if (trigger.event !== event) continue;
			await EffectTriggerManager.#tryFire(actor, effect, trigger, {});
		}
	}

	static #combatActors(combat: Combat.Implementation): Set<Actor.Implementation> {
		const actors = new Set<Actor.Implementation>();
		for (const combatant of combat.combatants) {
			if (combatant.actor) actors.add(combatant.actor);
		}
		return actors;
	}

	static async #fireAll(actor: any, event: TriggerEvent, options: FireOptions = {}): Promise<void> {
		for (const effect of actor.allApplicableEffects() as Iterable<any>) {
			if (!effect.active) continue;

			for (const trigger of effect.system.triggers ?? []) {
				if (trigger.event !== event) continue;
				// Stops once an earlier trigger removed the effect
				if (!EffectTriggerManager.#exists(effect)) break;
				if (options.filter && !options.filter(effect, trigger)) continue;

				await EffectTriggerManager.#tryFire(actor, effect, trigger, options);
			}
		}
	}

	static async #tryFire(
		actor: any,
		effect: any,
		trigger: any,
		options: FireOptions,
	): Promise<void> {
		try {
			await EffectTriggerManager.#fire(actor, effect, trigger, options);
		} catch (err) {
			console.error(`A5E | Effect trigger failed on ${effect.name}`, err);
		}
	}

	static async #fire(actor: any, effect: any, trigger: any, options: FireOptions): Promise<void> {
		const { fireKey, extraData = {} } = options;

		// Prevents refiring the same turn after a tracker rewind
		const flagKey = `triggers.${trigger._id}`;
		if (fireKey && effect.getFlag('a5e', flagKey) === fireKey) return;

		const config = CONFIG.A5E.effectTriggerActions?.[trigger.action.type];
		if (!config) return;
		if (config.requiresEffect && !EffectTriggerManager.#exists(effect)) return;

		const markFired = async () => {
			if (fireKey && EffectTriggerManager.#exists(effect)) {
				await effect.setFlag('a5e', flagKey, fireKey);
			}
		};

		if (config.rollsFormula === false) {
			await markFired();
			await config.handler(actor, 0, { effect, trigger, extraData });
			return;
		}

		const { formula, dataTarget } = trigger.action;
		if (!formula) return;

		const originActor =
			dataTarget === 'source' && effect.system.origin?.actor
				? (fromUuidSync(effect.system.origin.actor) as any)
				: null;

		const rollData = effect.system.getReplacementData({
			...(originActor ?? actor).getRollData(),
			...extraData,
		});

		const roll = await new Roll(formula, rollData).evaluate();
		const total = Math.max(0, Math.floor(roll.total ?? 0));

		await markFired();

		await roll.toMessage({
			speaker: ChatMessage.getSpeaker({ actor }),
			flavor: `${effect.name}: ${game.i18n.localize(config.label)}`,
		});

		if (total > 0) await config.handler(actor, total, { effect, trigger, extraData });
	}

	static #exists(effect: any): boolean {
		return !!effect.parent?.effects?.has(effect.id);
	}
}

// ----------------------------------------------
// Types
// ----------------------------------------------

type TurnEvent = 'turnStart' | 'turnEnd';

type CombatEvent = 'combatStart' | 'combatEnd';

type ActorEvent = 'damageTaken' | 'shortRest' | 'longRest';

type EffectEvent = 'apply' | 'remove';

type TriggerEvent = TurnEvent | CombatEvent | ActorEvent | EffectEvent;

type TurnContext = { round: number; turn: number; skipped?: boolean };

type FireOptions = {
	fireKey?: string;
	extraData?: Record<string, unknown>;
	filter?: (effect: any, trigger: any) => boolean;
};

// ----------------------------------------------
// Exports
// ----------------------------------------------

export type { ActorEvent, CombatEvent, EffectEvent, TriggerEvent };
export { EffectTriggerManager };
