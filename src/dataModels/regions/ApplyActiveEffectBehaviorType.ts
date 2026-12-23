import type { RegionEvent } from './data.ts';

import fields = foundry.data.fields;
import RegionBehaviorType = foundry.data.regionBehaviors.RegionBehaviorType;
import RDoc = foundry.documents.RegionDocument;

// ======================================================
//                      Schema
// ======================================================
const schema = () => ({
	creatureSizes: new fields.SetField(
		new fields.StringField({ choices: () => CONFIG.A5E.actorSizes }),
	),
	creatureTypes: new fields.SetField(
		new fields.StringField({ choices: () => CONFIG.A5E.creatureTypes }),
	),
	dispositions: new fields.SetField(
		new fields.NumberField({
			required: true,
			nullable: false,
			initial: 0,
			choices: () => {
				const choices = { ...foundry.applications.sheets.TokenConfig.TOKEN_DISPOSITIONS };
				delete choices[-2];
				return choices;
			},
		}),
	),
	effects: new fields.SetField(
		new fields.DocumentUUIDField({ type: 'ActiveEffect', nullable: false }),
	),
	isAura: new fields.BooleanField({ required: true, nullable: false, initial: false }),
});

// ======================================================
//                      Helpers
// ======================================================
const actorQueues = new Map<string, Promise<unknown>>();

/** Runs region changes to one actor in order, so overlapping events see each other */
function queueForActor(actor: any, task: () => Promise<void>): Promise<void> {
	const result = (actorQueues.get(actor.uuid) ?? Promise.resolve()).then(task);
	actorQueues.set(
		actor.uuid,
		result.catch(() => {}),
	);
	return result;
}

/** Returns the actor's tokens that still exist on a scene */
function getActorTokens(actor: any): any[] {
	const tokens = actor.isToken
		? [actor.token]
		: actor.getDependentTokens({ linked: true, concreteOnly: true });

	return tokens.filter((token) => token.parent?.tokens.has(token.id));
}

/** Picks the one client that acts, preferring the GM since players can't edit every actor */
function isResponsibleClient(userId: string): boolean {
	return (game.users.activeGM?.id ?? userId) === game.user.id;
}

/** Picks the client that handles a token entering or leaving */
function isEventClient(event: RegionEvent<RDoc.TokenEnterExitEventData>): boolean {
	// Handle movement on the mover's client, the only one able to pause it
	if (event.data.movement) return event.user.isSelf;

	return isResponsibleClient(event.user.id!);
}

/** Queues a change to the token's actor, pausing any movement until it finishes */
async function queueWhilePaused(
	event: RegionEvent<RDoc.TokenEnterExitEventData>,
	task: (actor: any) => Promise<void>,
): Promise<void> {
	const { token, movement } = event.data;
	const actor = token.actor;

	const resumeMovement = movement ? token.pauseMovement() : undefined;
	await queueForActor(actor, () => task(actor));
	await resumeMovement?.();
}

// ======================================================
//                      Class
// ======================================================
// @ts-expect-error
class ApplyActiveEffectBehaviorType extends RegionBehaviorType<ApplyActiveEffectBehaviorType.Schema> {
	static override defineSchema(): ApplyActiveEffectBehaviorType.Schema {
		return {
			...schema(),
		};
	}

	/** @inheritdoc */
	static override LOCALIZATION_PREFIXES = ['A5E.regionBehaviors'];

	#evaluateApplication(token: TokenDocument) {
		if (token.disposition === CONST.TOKEN_DISPOSITIONS.SECRET) return false;

		const actor = token.actor as Creature;
		if (actor.isParty()) return false;

		if (this.dispositions.size && !this.dispositions.has(token.disposition)) return false;
		// @ts-expect-error
		if (this.creatureSizes.size && !this.creatureSizes.has(actor.system.traits.size)) return false;

		if (this.creatureTypes.size) {
			const types = new Set(actor.system.details.creatureTypes ?? []);
			if (!this.creatureTypes.intersects(types)) return false;
		}

		return true;
	}

	static override events = {
		[CONST.REGION_EVENTS.TOKEN_ENTER]: this.#onTokenEnter,
		[CONST.REGION_EVENTS.TOKEN_EXIT]: this.#onTokenExit,
	};

	static async #onTokenEnter(
		this: ApplyActiveEffectBehaviorType,
		event: RegionEvent<RDoc.TokenEnterExitEventData>,
	): Promise<void> {
		const { token } = event.data;
		if (!isEventClient(event) || !token.actor) return;
		if (!this.#evaluateApplication(token)) return;

		await queueWhilePaused(event, async (actor) => {
			const toCreate = (await this.#getTemplates())
				.filter((template) => !template.findCopy(actor))
				.map((template) => this.#getEffectData(template));

			if (toCreate.length) await actor.createEmbeddedDocuments('ActiveEffect', toCreate);
		});
	}

	static async #onTokenExit(
		this: ApplyActiveEffectBehaviorType,
		event: RegionEvent<RDoc.TokenEnterExitEventData>,
	): Promise<void> {
		const { token } = event.data;
		const actor = token.actor;
		if (!isEventClient(event) || !actor) return;

		// A deleted unlinked token takes its actor with it
		if (actor.isToken && !token.parent?.tokens.has(token.id!)) return;

		await queueWhilePaused(event, (actor) => this.#releaseCopies(actor, this.#getOwnCopies(actor)));
	}

	/** @inheritdoc */
	override _onUpdate(changed, options, userId) {
		super._onUpdate(changed, options, userId);
		if (!isResponsibleClient(userId)) return;
		if (!this.behavior?.active || !('system' in changed)) return;
		this.#recreateEffectsForAllTokens();
	}

	/**
	 * Recreate the effects of tokens within the region.
	 */
	async #recreateEffectsForAllTokens(): Promise<void> {
		const templates = await this.#getTemplates();

		// Group by actor, since linked tokens share one
		const actors = new Map<string, { actor: any; applies: boolean }>();
		for (const token of this.region?.tokens ?? []) {
			const actor = token.actor;
			if (!actor) continue;

			const applies = actors.get(actor.uuid!)?.applies || this.#evaluateApplication(token);
			actors.set(actor.uuid!, { actor, applies });
		}

		for (const { actor, applies } of actors.values()) {
			await queueForActor(actor, async () => {
				const own = this.#getOwnCopies(actor);
				const replaced = own.filter(
					(copy) => applies && templates.some((template) => template.isCopy(copy)),
				);

				// Ignore copies about to be replaced
				const kept = actor.effects.contents.filter((effect) => !replaced.includes(effect));
				const toCreate = applies
					? templates
							.filter((template) => !kept.some((effect) => template.isCopy(effect)))
							.map((template) => this.#getEffectData(template))
					: [];

				const released = own.filter((copy) => !replaced.includes(copy));
				await this.#releaseCopies(actor, released);

				const ids = replaced.map((copy) => copy.id);
				if (ids.length) await actor.deleteEmbeddedDocuments('ActiveEffect', ids);
				if (toCreate.length) await actor.createEmbeddedDocuments('ActiveEffect', toCreate);
			});
		}
	}

	/** Get the effects this behavior applies. */
	async #getTemplates(): Promise<any[]> {
		const templates = await Promise.all([...(this.effects ?? [])].map((uuid) => fromUuid(uuid)));

		return templates.filter(Boolean);
	}

	/** Get the data of a copy of an effect owned by this region. */
	#getEffectData(template: any) {
		const regionOrigin = foundry.utils.getProperty(this.region ?? {}, 'flags.a5e.origin') ?? {};
		const data = template.getAppliedData({ ...regionOrigin, behavior: this.behavior!.uuid });

		if (template.compendium) {
			data._stats.duplicateSource = null;
			data._stats.compendiumSource = template.uuid;
		} else {
			data._stats.duplicateSource = template.uuid;
			data._stats.compendiumSource = null;
		}
		data._stats.exportSource = null;
		data.origin = this.behavior!.uuid;

		return data;
	}

	/** Get the Active Effects on the Actor that this region owns. */
	#getOwnCopies(actor: any): any[] {
		return actor.effects.contents.filter((effect) => effect.origin === this.behavior?.uuid);
	}

	/** Hands copies to a region the actor is still inside, deleting the rest */
	async #releaseCopies(actor: any, copies: any[]): Promise<void> {
		const toDelete: string[] = [];

		for (const copy of copies) {
			const holder = await this.#findHolder(actor, copy);

			if (!holder) toDelete.push(copy.id);
			else if (holder.behavior !== this) {
				const { origin, system } = holder.behavior.#getEffectData(holder.template);
				await copy.update({ origin, 'system.origin': system.origin });
			}
		}

		if (toDelete.length) await actor.deleteEmbeddedDocuments('ActiveEffect', toDelete);
	}

	/** Finds a region around the actor that applies the same effect as the copy */
	async #findHolder(actor: any, copy: any) {
		for (const token of getActorTokens(actor)) {
			for (const region of token.regions ?? []) {
				// Skips hidden and deleted regions
				if (!region.active) continue;

				for (const behavior of region.behaviors) {
					const { system } = behavior;
					if (behavior.disabled || !(system instanceof ApplyActiveEffectBehaviorType)) continue;
					if (!system.#evaluateApplication(token)) continue;

					const templates = await system.#getTemplates();
					const template = templates.find((t) => t.isCopy(copy));
					if (template) return { behavior: system, template };
				}
			}
		}

		return null;
	}
}

// ======================================================
//                      Types
// ======================================================
declare namespace ApplyActiveEffectBehaviorType {
	type Schema = DataSchema & ReturnType<typeof schema>;
}

// ======================================================
//                      Exports
// ======================================================
export { ApplyActiveEffectBehaviorType };
