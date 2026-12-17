// biome-ignore lint/complexity/noStaticOnlyClass: <Groups trigger dispatch like other managers>
class EffectTriggerManager {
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
		const seen = new Set<Actor.Implementation>();

		for (const other of combat.combatants) {
			const actor = other.actor;
			if (!actor || seen.has(actor)) continue;
			seen.add(actor);

			for (const effect of actor.allApplicableEffects() as Iterable<any>) {
				if (!effect.active) continue;

				for (const trigger of effect.system.allTriggers ?? []) {
					if (trigger.event !== event) continue;
					// Stops once an earlier trigger removed the effect
					if (!effect.parent?.effects?.has(effect.id)) break;

					const isTheirTurn =
						trigger.whose === 'source'
							? effect.system.origin?.actor === turnActor.uuid
							: actor === turnActor;

					if (!isTheirTurn) continue;

					try {
						await EffectTriggerManager.#fire(actor, effect, trigger, fireKey);
					} catch (err) {
						console.error(`A5E | Effect trigger failed on ${effect.name}`, err);
					}
				}
			}
		}
	}

	static async #fire(actor: any, effect: any, trigger: any, fireKey: string): Promise<void> {
		// Prevents refiring the same turn after a tracker rewind
		const flagKey = `triggers.${trigger._id}`;
		if (effect.getFlag('a5e', flagKey) === fireKey) return;

		const config = CONFIG.A5E.effectTriggerActions?.[trigger.action.type];
		if (!config) return;

		if (config.rollsFormula === false) {
			await effect.setFlag('a5e', flagKey, fireKey);
			await config.handler(actor, 0, { effect, trigger });

			return;
		}

		const { formula, dataTarget } = trigger.action;
		if (!formula) return;

		const originActor =
			dataTarget === 'source' && effect.system.origin?.actor
				? (fromUuidSync(effect.system.origin.actor) as any)
				: null;

		const rollData = effect.system.getReplacementData((originActor ?? actor).getRollData());

		const roll = await new Roll(formula, rollData).evaluate();
		const total = Math.max(0, Math.floor(roll.total ?? 0));

		await effect.setFlag('a5e', flagKey, fireKey);

		await roll.toMessage({
			speaker: ChatMessage.getSpeaker({ actor }),
			flavor: `${effect.name}: ${game.i18n.localize(config.label)}`,
		});

		if (total > 0) await config.handler(actor, total, { effect, trigger });
	}
}

// ----------------------------------------------
// Types
// ----------------------------------------------

type TurnEvent = 'turnStart' | 'turnEnd';

type TurnContext = { round: number; turn: number; skipped?: boolean };

// ----------------------------------------------
// Exports
// ----------------------------------------------

export { EffectTriggerManager };
