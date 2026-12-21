import { createSubscriber } from 'svelte/reactivity';
import { EffectTriggerManager } from '#managers/EffectTriggerManager.ts';
import { getDeterministicBonus } from '../../dice/getDeterministicBonus.ts';
import getActionDuration from '#utils/getActionDuration.ts';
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

		this.#subscribe = createSubscriber((update) => {
			const updateEffectHook = Hooks.on('updateActiveEffect', (triggeringDocument, _, { diff }) => {
				if (diff === false) return;

				if (triggeringDocument._id === this.id) update();
			});

			return () => {
				Hooks.off('updateActiveEffect', updateEffectHook);
			};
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
				{ field, replacementData, modifyTarget } = {} as ActiveEffect.ApplyChangeFieldOptions,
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
							result = change.value;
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
		if (!parentItem || parentItem?.type !== 'object') return false;

		return parentItem?.system?.equippedState !== CONFIG.A5E.EQUIPPED_STATES.EQUIPPED;
	}

	getStatuses(): Set<string> {
		const statuses = new Set<string>();
		const direct = this.statuses;

		this.system.changes.forEach((change) => {
			if (change.key !== 'flags.a5e.effects.statusConditions') return;
			if (foundry.utils.getType(change.value) !== 'Array') return;
			const values = (change.value as string[]) ?? [];
			values.forEach((val) => {
				const statusEffect = game.a5e.ConditionManager?.get(val);
				if (!statusEffect) return;
				statuses.add(statusEffect.id);
			});
		});

		return statuses.union(direct);
	}

	// -------------------------------------------------------
	//  Apply Methods
	// -------------------------------------------------------
	static override applyChange(targetDoc, change, { replacementData = {}, modifyTarget = true }) {
		let field;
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
			if (change.type === 'override') return newValues;
			newValues.forEach((value) => {
				if (change.type === 'add') current.push(value);
				if (change.type === 'subtract') current.findSplice((v) => v === 'value');
			});
			return current;
		}

		// Custom Handling for sets
		if (
			field instanceof fields.SetField &&
			currentType === 'Set' && ['Array, Set'.includes(changeType)]
		) {
			const newValues = [...change.value] as any[];
			if (change.type === 'override' && changeType === 'Array') return new Set(newValues);
			if (change.type === 'override' && changeType === 'Set') return newValues;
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
		let delta;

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
		} catch (err) {
			const header = change.effect ? `Active Effect (${change.effect.uuid}) |` : '';
			console.warn(
				`${header} "${change.type}" change to "${change.key}" failed to resolve: ${error.message}`,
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
		let delta;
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

	static override _applyChangeCustom(targetDoc, change, current, delta, changes) {}

	// -------------------------------------------------------
	//  Static Methods
	// -------------------------------------------------------
	/** Status effects are always created as `condition` effects. */
	protected static override async _fromStatusEffect(
		statusId: string,
		effectData: ActiveEffect.CreateData,
		options?: ActiveEffect.ConstructionContext,
	) {
		effectData.type ??= 'condition';
		return super._fromStatusEffect(statusId, effectData, options);
	}

	// -------------------------------------------------------
	//  CRUD Methods
	// -------------------------------------------------------
	override async _preCreate(data, options, user) {
		if (this.parent?.documentName === 'Actor' && this.parent?.isParty()) {
			const members = this.parent.members;
			members.forEach((m) => {
				m.createEmbeddedDocuments('ActiveEffect', [this.toObject()]);
			});
			return false;
		}

		return super._preCreate(data, options, user);
	}

	override _onCreate(data, options, userId) {
		super._onCreate(data, options, userId);
		this.#handleSubConditions(data, userId, true);
		if (game.user.id === userId) EffectTriggerManager.dispatchEffectEvent('apply', this);
	}

	override _onDelete(options, userId) {
		super._onDelete(options, userId);

		this, this.#handleSubConditions({}, userId, false);
		if (game.user.id === userId) EffectTriggerManager.dispatchEffectEvent('remove', this);
		if (this.statuses.has('concentration') && game.users.activeGM?.isSelf) {
			this.#endConcentrationEffects();
		}
	}

	/** Deletes effects bound to this concentration effect's cast */
	#endConcentrationEffects() {
		const { actor, item, action, message } = this.system.origin ?? {};
		if (!actor) return;

		const actors = new Set<any>(game.actors.contents);
		for (const token of canvas.scene?.tokens ?? []) {
			if (token.actor) actors.add(token.actor);
		}

		for (const candidate of actors) {
			const ids = candidate.effects
				.filter((effect) => {
					if (effect.type !== 'onUse' || !effect.system.endsWithConcentration) return false;
					const origin = effect.system.origin;
					if (message) return origin.message === message;
					return origin.actor === actor && origin.item === item && origin.action === action;
				})
				.map((effect) => effect.id);

			if (ids.length) candidate.deleteEmbeddedDocuments('ActiveEffect', ids);
		}
	}

	#handleSubConditions(data, userId, active) {
		if (game.user.id !== userId) return;

		const statuses = data.statuses ?? [...(this?.statuses ?? [])];
		const subConditions = new Set();

		statuses.forEach((statusId) => {
			const statusEffect = CONFIG.statusEffects.find((e) => e.id === statusId);
			if (!statusEffect) return;

			subConditions.add(...(statusEffect?.statuses ?? []));
		});

		if (!subConditions.size) return;
		const actor = this.parent;
		if (!actor) return;

		subConditions.forEach(async (c) => {
			const effect = CONFIG.statusEffects.find((e) => e.id === c);
			if (!effect) return;

			const updates = active
				? {
						'flags.a5e.source': statuses[0],
						'system.origin': { ...this.system.origin, effect: this.uuid },
					}
				: undefined;

			await actor.toggleStatusEffect(effect.id, { active, updates });
		});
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

	/**
	 *  Transfer effect to another document
	 */
	async transferEffect(document, origin: Partial<ActiveEffectA5E.OriginData> = {}) {
		if (!['Actor', 'ActorDelta', 'Token'].includes(document.documentName)) {
			ui.notifications.error(
				`Document of type ${document.documentName} is not supported by this operation.`,
			);
		}

		const effectData = foundry.utils.deepClone(this.toObject());
		effectData.origin = this.parent.uuid;
		const overrides = Object.entries(origin).filter(([, value]) => value);
		effectData.system.origin = { ...this.getOriginData(), ...Object.fromEntries(overrides) };

		if (this.type === 'onUse') {
			// @ts-expect-error Will fix when effects are typed
			if (this.system.durationSource === 'action') {
				const { item, action } = effectData.system.origin;
				const duration = getActionDuration((fromUuidSync(item) as any)?.actions?.get(action));
				// @ts-expect-error Will fix when effects are typed
				if (duration) effectData.duration = { ...effectData.duration, ...duration };
			}

			// @ts-expect-error Will fix when effects are typed
			if (this.system.uses.max != null) effectData.system.uses.value = this.system.uses.max;
		}

		// Check if effect already exists
		const effects =
			document.documentName === 'Token'
				? document.actor.effects.contents
				: document.effects.contents;

		for (const effect of effects) {
			// Match on template too, since source data may have been resolved into the copy
			if (effect.system.origin?.effect === this.uuid || this.equals(effect)) {
				const refreshed: Record<string, unknown> = {
					disabled: false,
					'system.origin': effectData.system.origin,
				};
				if (effectData.duration) refreshed.duration = effectData.duration;
				if (effectData.system.uses) refreshed['system.uses'] = effectData.system.uses;
				return effect.update(refreshed);
			}
		}

		if (document.isParty() || document.actor?.isParty()) {
			const members = document.members ?? document.actor.members ?? [];
			await Promise.all(
				members.map((a) => a.createEmbeddedDocuments('ActiveEffect', [effectData])),
			);
		} else {
			await document.createEmbeddedDocuments('ActiveEffect', [effectData]);
		}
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
