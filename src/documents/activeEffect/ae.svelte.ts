import { getDeterministicBonus } from '#dice/getDeterministicBonus.ts';
import { EffectTriggerManager } from '#managers/EffectTriggerManager.ts';
import { endStanceOnUnconscious } from '#utils/activeStance.ts';
import getActionDuration from '#utils/getActionDuration.ts';
import { isBoundToConcentration } from '#utils/isBoundToConcentration.ts';
import { isSameOrBaseActor } from '#utils/isSameOrBaseActor.ts';
import { subscribeToHooks } from '#utils/subscribeToHooks.ts';

import evaluateConditional from './utils/evaluateConditional.ts';

import fields = foundry.data.fields;

declare module 'fvtt-types/configuration' {
	interface DocumentClassConfig {
		ActiveEffect: typeof ActiveEffectA5E<ActiveEffect.SubType>;
	}

	interface ConfiguredActiveEffect<SubType extends ActiveEffect.SubType> {
		document: ActiveEffectA5E<SubType>;
	}
}

class ActiveEffectA5E<SubType extends ActiveEffect.SubType> extends ActiveEffect<SubType> {
	#subscribe: () => void;

	constructor(data: any, context = {}) {
		super(data, context);

		this.#subscribe = subscribeToHooks(['updateActiveEffect'], (document, updateOptions) => {
			if (updateOptions?.diff === false || document.id !== this.id) return false;
			if (document.uuid === this.uuid) return true;

			// Follows the base effect for one on a token actor or its items.
			const parent: any = this.parent;
			const actor = parent?.documentName === 'Item' ? parent.actor : parent;
			const changedParent = document.parent;
			const changedActor =
				changedParent?.documentName === 'Item' ? changedParent.parent : changedParent;

			return isSameOrBaseActor(changedActor, actor);
		});
	}

	get reactive() {
		this.#subscribe();

		return this;
	}
	// -------------------------------------------------------
	//  Static Properties
	// -------------------------------------------------------
	static FALLBACK_IMG = 'icons/svg/hazard.svg';

	static override CHANGE_TYPES = {
		add: {
			label: 'EFFECT.CHANGES.TYPES.add',
			defaultPriority: 20,
			handler: null,
			render: null,
		},
		conditional: {
			label: 'EFFECT.CHANGES.TYPES.conditional',
			defaultPriority: 50,
			handler: (
				targetDoc: ActiveEffect.ChangeTarget,
				change: ActiveEffect.ChangeData,
				changes: ActiveEffect.ChangeData[],
				{ field, replacementData, modifyTarget } = {} as ActiveEffect.ApplyChangeFieldOptions,
			) => {
				if (!change.key) return;
				const operationData = change.value;
				if (!foundry.utils.isPlainObject(operationData)) return null;

				const current = field.value ?? foundry.utils.getProperty(targetDoc, change.key) ?? 0;

				let trueValue = getDeterministicBonus(operationData.positiveValue, replacementData);
				let falseValue = getDeterministicBonus(operationData.negativeValue, replacementData);

				const compareValue = getDeterministicBonus(
					operationData.comparisonValue ?? '0',
					replacementData,
				);

				const operator = operationData.comparisonOperator ?? '==';

				const result = evaluateConditional(current, operator, compareValue, trueValue, falseValue);

				if (modifyTarget && result !== undefined) {
					foundry.utils.setProperty(targetDoc, change.key, result);
				}

				changes[change.key] = result;
			},
			render: null,
		},
		custom: {
			label: 'EFFECT.CHANGES.TYPES.add',
			defaultPriority: 0,
			handler: (
				targetDoc: ActiveEffect.ChangeTarget,
				change: ActiveEffect.ChangeData,
				changes: ActiveEffect.ChangeData[],
				{ modifyTarget } = {} as ActiveEffect.ApplyChangeFieldOptions,
			) => {
				if (!change.key) return;
				if (!change.key!.startsWith('flags.a5e.effects')) return;

				let newKey = '';
				let result: any;

				switch (change.key) {
					case 'flags.a5e.effects.conditionResistances': {
						const value = change.value as any;
						if (!value || typeof value !== 'object') return;

						const entries: Record<string, any> = 'condition' in value ? { _: value } : value;

						Object.values(entries).forEach((entry) => {
							if (!entry?.condition) return;

							const key = `system.traits.conditionResistances.${foundry.utils.randomID()}`;
							if (modifyTarget) foundry.utils.setProperty(targetDoc, key, entry);
							changes[key] = entry;
						});

						return;
					}
					case 'flags.a5e.effects.damageResistances.all':
					case 'flags.a5e.effects.damageVulnerabilities.all':
					case 'flags.a5e.effects.damageImmunities.all':
						newKey = `system.traits.${change.key.split('.').at(-2)}`;
						result = Object.keys(CONFIG.A5E.damageTypes);
						break;
					case 'flags.a5e.effects.conditionImmunities.all':
						newKey = `system.traits.${change.key.split('.').at(-2)}`;
						result = Object.keys(CONFIG.A5E.conditions);
						break;
					default:
						// Case for adding custom bonuses
						if (change.key.startsWith('flags.a5e.effects.bonuses')) {
							const parts = change.key.split('.');
							const type = parts.at(-1);
							newKey = `system.bonuses.${type}.${foundry.utils.randomID()}`;
							result = foundry.utils.isPlainObject(change.value)
								? { ...(change.value as object), sourceEffect: (change as any).effect?.uuid }
								: change.value;
							break;
						}
						break;
				}

				if (modifyTarget && result !== undefined) {
					foundry.utils.setProperty(targetDoc, newKey, result);
				}

				changes[newKey] = result;
			},
			render: null,
		},
		downgrade: {
			label: 'EFFECT.CHANGES.TYPES.downgrade',
			defaultPriority: 30,
			handler: null,
			render: null,
		},
		multiply: {
			label: 'EFFECT.CHANGES.TYPES.multiply',
			defaultPriority: 10,
			handler: null,
			render: null,
		},
		override: {
			label: 'EFFECT.CHANGES.TYPES.override',
			defaultPriority: 60,
			handler: null,
			render: null,
		},
		subtract: {
			label: 'EFFECT.CHANGES.TYPES.subtract',
			defaultPriority: 20,
			handler: null,
			render: null,
		},
		upgrade: {
			label: 'EFFECT.CHANGES.TYPES.upgrade',
			defaultPriority: 40,
			handler: null,
			render: null,
		},
	};

	// -------------------------------------------------------
	//  Getters
	// -------------------------------------------------------
	/** Returns the ids of the effects this one rides on. */
	get riderOf(): string[] {
		return (foundry.utils.getProperty(this, 'flags.a5e.riderOf') as string[] | undefined) ?? [];
	}

	get parentItem() {
		if (!(this.parent instanceof Actor)) return null;

		const idRegex = /Item\.([a-zA-Z0-9]+)/;
		const itemId = this.origin?.match(idRegex)?.[1];

		if (!itemId) return null;
		return this.parent.items.get(itemId);
	}

	get isLocked() {
		// Passive effects can always be disabled by hand; item state suppresses them separately
		if (this.type === 'passive') return false;

		if (!['Actor', 'ActorDelta', 'Token'].includes(this.parent.documentName)) return true;

		if (this.type === 'onUse') return false;

		const { parentItem } = this;
		if (parentItem?.type !== 'object') return false;

		return parentItem?.system?.equippedState !== CONFIG.A5E.EQUIPPED_STATES.EQUIPPED;
	}

	// -------------------------------------------------------
	//  Apply Methods
	// -------------------------------------------------------
	static override applyChange(targetDoc, change, { replacementData = {}, modifyTarget = true }) {
		let field: any;
		const changes = {};

		// Sub @original for current value
		delete replacementData.original;
		if (change.mode !== 'custom') {
			const current = foundry.utils.getProperty(targetDoc, change.key);
			replacementData.original = current;
		}

		if (typeof change.key === 'string' && change.key.startsWith('system.')) {
			if (targetDoc.system instanceof foundry.abstract.DataModel) {
				field = targetDoc.system.getFieldForProperty(change.key.slice(7));
			}
		} else {
			field = targetDoc.getFieldForProperty(String(change.key ?? ''));
		}

		const configuredHandler = ActiveEffectA5E.CHANGE_TYPES[change.type]?.handler;

		if (typeof configuredHandler === 'function') {
			configuredHandler(targetDoc, change, changes, {
				field,
				replacementData,
				modifyTarget,
			});
		} else if (field) {
			changes[change.key] = this.applyChangeField(targetDoc, change, {
				field,
				replacementData,
				modifyTarget,
			});
		} else {
			this._applyChangeUnguided(targetDoc, change, changes, {
				replacementData,
				modifyTarget,
			});
		}

		return changes;
	}

	static override applyChangeField<Field extends fields.DataField.Any | undefined = undefined>(
		targetDoc: ActiveEffect.ChangeTarget,
		change: ActiveEffect.ChangeData,
		{
			field,
			replacementData = {},
			modifyTarget = true,
		} = {} as ActiveEffect.ApplyChangeFieldOptionsFor<Field>,
	) {
		field ??= targetDoc.getFieldForProperty(change.key);
		const current = foundry.utils.getProperty(targetDoc, change.key!) as any;
		const currentType = foundry.utils.getType(current);
		const changeType = foundry.utils.getType(change.value);

		if (!change.key) return current;
		if (!field) return current;

		// Custom Handling for arrays
		if (field instanceof fields.ArrayField && currentType === 'Array' && changeType === 'Array') {
			const newValues = change.value as any[];
			if (change.type === 'override') {
				if (modifyTarget) foundry.utils.setProperty(targetDoc, change.key, newValues);
				return newValues;
			}
			newValues.forEach((value) => {
				if (change.type === 'add') current.push(value);
				if (change.type === 'subtract') current.findSplice((v) => v === value);
			});
			return current;
		}

		// Custom Handling for sets
		if (
			field instanceof fields.SetField &&
			currentType === 'Set' &&
			['Array', 'Set'].includes(changeType)
		) {
			const newValues = [...change.value] as any[];
			if (change.type === 'override') {
				const override = new Set(newValues);
				if (modifyTarget) foundry.utils.setProperty(targetDoc, change.key, override);
				return override;
			}
			newValues.forEach((value) => {
				if (change.type === 'add') current.add(value);
				if (change.type === 'subtract') current.delete(value);
			});

			return current;
		}

		const update = field.applyChange(current, targetDoc, change, {
			replacementData,
		});

		if (modifyTarget && update !== undefined) {
			foundry.utils.setProperty(targetDoc, change.key, update);
		}

		return update;
	}

	static override _applyChangeUnguided(
		targetDoc,
		change,
		changes,
		{ replacementData = {}, modifyTarget = true },
	) {
		const { getProperty, getType } = foundry.utils;

		const current = getProperty(targetDoc, change.key) ?? null;
		let targetData = current;

		if (current === null && targetDoc.documentName) {
			const model = game.model[targetDoc.documentName]?.[targetDoc.type] ?? {};
			targetData = getProperty(model, change.key) ?? null;
		}

		const targetType = getType(targetData);

		// Cast the effect change value to the correct type
		let delta: any;

		try {
			if (['Array', 'Set'].includes(targetType)) {
				const innerType = targetData.length
					? getType(targetData[0])
					: targetData.size
						? getType(targetData.first())
						: 'string';

				delta = this.#castArray(change.value, innerType, replacementData);

				if (targetType === 'Set') delta = new Set(delta);
			} else {
				delta = this.#castDelta(change.value, targetType, replacementData);
			}
		} catch (error) {
			const header = change.effect ? `Active Effect (${change.effect.uuid}) |` : '';
			console.warn(
				`${header} "${change.type}" change to "${change.key}" failed to resolve: ${(error as Error).message}`,
			);
			return;
		}

		// Apply the change depending on the application mode
		switch (change.type) {
			case 'add':
				super._applyChangeAdd(targetDoc, change, current, delta, changes);
				break;
			case 'subtract':
				super._applyChangeSubtract(targetDoc, change, current, delta, changes);
				break;
			case 'multiply':
				super._applyChangeMultiply(targetDoc, change, current, delta, changes);
				break;
			case 'override':
				super._applyChangeOverride(targetDoc, change, current, delta, changes);
				break;
			case 'upgrade':
			case 'downgrade':
				super._applyChangeUpgrade(targetDoc, change, current, delta, changes);
				break;
			case 'conditional':
				this._applyConditional(targetDoc, change, current, delta, changes);
				break;
			default:
				this._applyChangeCustom(targetDoc, change, current, delta, changes);
				break;
		}

		// Apply all changes to the actor delta
		if (modifyTarget) foundry.utils.mergeObject(targetDoc, changes);
	}

	static #castDelta(raw: any, type: string, replacementData = {}) {
		let delta: any;
		if (typeof raw === 'string') raw = super._replaceDataRefs(raw, replacementData);

		if (type === 'boolean') delta = !!raw;
		else if (type === 'number') delta = Number(raw) || 0;
		else if (type === 'string') delta = String(raw);
		else delta = raw;

		return delta;
	}

	static #castArray(data: unknown, type: string, replacementData = {}) {
		const delta = Array.isArray(data) ? data : [data];
		return delta.map((d) => this.#castDelta(d, type, replacementData));
	}

	static override _applyChangeCustom(_targetDoc, _change, _current, _delta, _changes) {}

	// -------------------------------------------------------
	//  Static Methods
	// -------------------------------------------------------
	/** Builds status effects from the condition definition as condition effects. */
	protected static override async _fromStatusEffect(
		statusId: string,
		effectData: ActiveEffect.CreateData,
		options?: ActiveEffect.ConstructionContext,
	) {
		const condition = game.a5e.ConditionManager?.get(statusId);

		if (condition) {
			const { id, ...source } = condition;
			effectData = foundry.utils.mergeObject(source, effectData, { inplace: false });
		}

		effectData.type ??= 'condition';
		return super._fromStatusEffect(statusId, effectData, options);
	}

	// -------------------------------------------------------
	//  CRUD Methods
	// -------------------------------------------------------
	override async _preCreate(data, options, user) {
		if (this.parent?.documentName === 'Actor' && this.parent?.isParty()) {
			const conditionId = this.statuses.first()!;
			const origin = this.system.origin?.effect ?? null;

			// Compares name and origin, since a pending effect has no uuid
			const isHeld = (effect: any) => {
				if (effect.type !== this.type) return false;
				if (this.type === 'condition') return effect.statuses.has(conditionId);

				return effect.name === this.name && (effect.system.origin?.effect ?? null) === origin;
			};

			this.parent.members.forEach((m) => {
				if (m.effects.contents.some(isHeld)) return;
				m.createEmbeddedDocuments('ActiveEffect', [this.toObject()]);
			});
			return false;
		}

		if (this.type === 'condition' && this.parent?.documentName === 'Actor') {
			const conditionId = this.statuses.first();

			const manager = game.a5e.ConditionManager;
			if (conditionId && manager.blockIfImmune(this.parent, conditionId)) return false;
		}

		return super._preCreate(data, options, user);
	}

	override _onCreate(data, options, userId) {
		super._onCreate(data, options, userId);

		if (game.user.id === userId) EffectTriggerManager.dispatchEffectEvent('apply', this);

		void endStanceOnUnconscious(this, userId);
	}

	override _onDelete(options, userId) {
		super._onDelete(options, userId);

		if (game.user.id === userId) EffectTriggerManager.dispatchEffectEvent('remove', this);

		if (this.statuses.has('concentration') && game.users.activeGM?.isSelf) {
			this.#endConcentrationEffects();
		}
	}

	/** Deletes effects bound to this concentration effect's cast */
	#endConcentrationEffects() {
		const concentration = this.system.origin;
		if (!concentration?.actor) return;

		const deleteBound = (target: any, effects: any[]) => {
			const ids = effects
				.filter((effect) => isBoundToConcentration(effect, concentration))
				.map((effect) => effect.id);

			if (ids.length) target.deleteEmbeddedDocuments('ActiveEffect', ids);
		};

		for (const worldActor of game.actors) deleteBound(worldActor, worldActor.effects.contents);

		for (const scene of game.scenes) {
			for (const token of scene.tokens as any) {
				if (token.actorLink) continue;

				// Read source data to avoid building needless synthetic actors
				const ownIds: string[] = (token._source.delta?.effects ?? [])
					.filter((effect) => !effect._tombstone)
					.map((effect) => effect._id);

				const tokenActor = ownIds.length ? token.actor : null;
				if (!tokenActor) continue;

				// Skip inherited effects, which the world actor pass removes
				const ownEffects = ownIds.map((id) => tokenActor.effects.get(id)).filter(Boolean);
				deleteBound(tokenActor, ownEffects);
			}
		}
	}

	// -------------------------------------------------------
	//  External Helpers
	// -------------------------------------------------------
	async duplicateEffect(actionId = null) {
		const owningDocument = this.parent;
		const newEffect: any = foundry.utils.duplicate(this);
		newEffect.name = `${this.name} (Copy)`;

		if (!owningDocument) return;

		const effects = await owningDocument.createEmbeddedDocuments('ActiveEffect', [newEffect]);

		// Handle action update
		if (owningDocument?.documentName === 'Item' && actionId) {
			const action = owningDocument.actions.get(actionId);
			await owningDocument.update({
				[`system.actions.${actionId}.effects`]: [...action.effects, ...effects.map((e) => e.id)],
			});
		}
	}

	/** Builds `system.origin` for copies of this effect from its parent document */
	getOriginData(): ActiveEffectA5E.OriginData {
		const parent = this.parent;
		const item = parent?.documentName === 'Item' ? parent : null;
		const actor = item ? item.actor : parent?.documentName === 'Actor' ? parent : null;

		return {
			actor: actor?.uuid ?? null,
			item: item?.uuid ?? null,
			action: null,
			effect: this.uuid,
			message: null,
			behavior: null,
		};
	}

	async toggleActiveState() {
		await this.update({ disabled: !this.disabled });
	}

	/** Builds the data of a copy of this effect to be applied to an actor */
	getAppliedData(origin: Partial<ActiveEffectA5E.OriginData> = {}) {
		const effectData = foundry.utils.deepClone(this.toObject()) as any;
		delete effectData._id;
		effectData.origin = this.parent.uuid;
		const overrides = Object.entries(origin).filter(([, value]) => value);
		effectData.system.origin = { ...this.getOriginData(), ...Object.fromEntries(overrides) };

		if (this.type === 'onUse') {
			const own = effectData.duration as any;

			// Effects without their own duration borrow the action's
			// @ts-expect-error Will fix when effects are typed
			if (this.system.durationSource === 'action' || !(own?.value > 0)) {
				const { item, action } = effectData.system.origin;
				const duration = getActionDuration((fromUuidSync(item) as any)?.actions?.get(action));
				if (duration) {
					const expiry = own?.expiry ?? 'turnStart';
					effectData.duration = { ...own, ...duration, expiry };
				}
			}

			// @ts-expect-error Will fix when effects are typed
			if (this.system.uses.max != null) effectData.system.uses.value = this.system.uses.max;
		}

		return effectData;
	}

	/** Returns whether the given effect is an applied copy of this one */
	isCopy(effect: any): boolean {
		if (effect.type !== this.type) return false;

		// Match on template too, since source data may have been resolved into the copy
		return effect.system.origin?.effect === this.uuid || this.equals(effect);
	}

	/** Finds the copy of this effect that an actor already holds */
	findCopy(actor: any): any {
		return actor.effects.contents.find((effect) => this.isCopy(effect));
	}

	/**
	 *  Transfer effect to another document
	 */
	async transferEffect(document, origin: Partial<ActiveEffectA5E.OriginData> = {}) {
		if (!['Actor', 'ActorDelta', 'Token'].includes(document.documentName)) {
			ui.notifications.error(
				`Document of type ${document.documentName} is not supported by this operation.`,
			);
		}

		const effectData = this.getAppliedData(origin);
		const actor =
			document.documentName === 'Token'
				? document.actor
				: document.documentName === 'ActorDelta'
					? document.syntheticActor
					: document;

		const targets = actor.isParty() ? actor.members : [actor];

		await Promise.all(
			targets.map((target) => {
				const copy = this.findCopy(target);
				if (copy) return this.#overwriteCopy(copy, effectData);

				return target.createEmbeddedDocuments('ActiveEffect', [effectData]);
			}),
		);
	}

	/** Restarts an applied copy with new data, without creating or removing it */
	async #overwriteCopy(copy, effectData) {
		const Effect = foundry.documents.ActiveEffect.implementation as any;
		const fresh = new Effect(effectData, { parent: copy.parent });
		fresh.system.resolveSourceChanges();

		const { _id, _stats, sort, folder, ...data } = fresh.toObject();

		return copy.update({
			...data,
			disabled: false,
			duration: { ...data.duration, expired: false },
			start: Effect.getEffectStart(),
			system: _replace(data.system),
		});
	}

	equals(other) {
		const e1 = foundry.utils.deepClone(this.toObject());
		const e2 = foundry.utils.deepClone(other.toObject());

		delete e1._id;
		delete e2._id;

		delete e1.disabled;
		delete e2.disabled;

		delete e1.duration;
		delete e2.duration;

		delete e1.flags?.a5e?.sort;
		delete e2.flags?.a5e?.sort;

		delete e1.flags?.a5e?.actionId;
		delete e2.flags?.a5e?.actionId;

		delete e1.system.origin;
		delete e2.system.origin;

		e1.system.changes.forEach((c) => delete c.priority);
		e2.system.changes.forEach((c) => delete c.priority);

		return foundry.utils.equals(e1, e2);
	}
}

// ----------------------------------------------
// Types
// ----------------------------------------------

declare namespace ActiveEffectA5E {
	type OriginData = {
		actor: string | null;
		item: string | null;
		action: string | null;
		effect: string | null;
		message: string | null;
		behavior: string | null;
	};
}

// ----------------------------------------------
// Exports
// ----------------------------------------------

export { ActiveEffectA5E };
