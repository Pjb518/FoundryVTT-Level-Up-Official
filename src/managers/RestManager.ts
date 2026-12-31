import { getDeterministicBonus } from '#dice/getDeterministicBonus.ts';
import { diesAtZero } from '#utils/diesAtZero.ts';

import { EffectTriggerManager } from './EffectTriggerManager.ts';

const SHORT_REST_TRIGGERS = ['shortRest', 'recharge', 'round', 'turn', 'minute', 'hour'];

const LONG_REST_TRIGGERS = [...SHORT_REST_TRIGGERS, 'longRest', 'day'];

class RestManager {
	#actor: Creature;

	#data: RestManager.Data;

	#restType: 'short' | 'long';

	#summary: string[];

	#updates: {
		actor: Record<string, unknown>;
		items: Record<string, unknown>[];
	};

	constructor(actor: Creature, data: RestManager.Data) {
		this.#actor = actor;
		this.#summary = [];
		this.#restType = data.restType || 'short';

		this.#updates = { actor: {}, items: [] };

		const defaultData: RestManager.Data = {
			consumeSupply: false,
			haven: true,
			ignoreObjectRecharge: false,
			ignoreSupply: false,
			restoreAll: false,
			supplyAmount: 0,
			restType: 'short',
		};

		this.#data = foundry.utils.mergeObject(defaultData, data);
	}

	get restTypes() {
		if (this.#restType === 'long') return LONG_REST_TRIGGERS;
		return SHORT_REST_TRIGGERS;
	}

	async rest() {
		const { consumeSupply } = this.#data;

		// Start with restoration of long rest resources.
		if (this.#restType === 'long') {
			this.#adjustFatigueAndStrife();
			this.#adjustInebriated();
			this.#restoreHitDice();
			this.#restoreHitPoints();
		}

		// Consume supply
		if (consumeSupply) this.#consumeSupply();

		// Restore based on rest type
		this.#restoreGenericResources();

		this.#restoreExertion();

		this.#restoreSpellResources();

		await this.#restoreUses();

		// Call pre-rest hook
		Hooks.callAll('a5e.preRest', this, {
			data: this.#data,
			updates: this.#updates,
			summary: this.#summary,
		});

		// Update documents
		await this.#actor.update(this.#updates.actor);
		await this.#actor.updateEmbeddedDocuments('Item', this.#updates.items);

		await EffectTriggerManager.dispatchActorEvent('shortRest', this.#actor);

		if (this.#restType === 'long') {
			await EffectTriggerManager.dispatchActorEvent('longRest', this.#actor);
		}

		// Generate Summary
		let content = `${this.#actor.name} completed a ${this.#restType.capitalize()} rest!<br /> <br />`;

		this.#summary.forEach((m) => {
			content += `- ${m} <br />`;
		});

		const message = await ChatMessage.create({
			author: game.user?.id,
			speaker: {
				...ChatMessage.getSpeaker({ actor: this.#actor }),
				alias: this.#actor.name,
			},
			content,
		});

		// Call post-rest Hook
		Hooks.callAll('a5e.restCompleted', this, {
			data: this.#data,
			updates: this.#updates,
			summary: this.#summary,
			message: message,
		});
	}

	#adjustFatigueAndStrife() {
		const { consumeSupply, haven, ignoreSupply } = this.#data;
		const fatigue = this.#actor.getConditionLevel('fatigue');
		const strife = this.#actor.getConditionLevel('strife');

		// If supply is not consumed add one level of fatigue.
		if ((!consumeSupply || !this.#actor.totalSupply) && !ignoreSupply) {
			this.#updates.actor['system.attributes.fatigue'] = Math.min(fatigue + 1, 7);

			if (!game.a5e.ConditionManager.isImmune(this.#actor, 'fatigue')) {
				this.#summary.push('Gained 1 level of fatigue.');
			}

			return;
		}

		// If not in haven only remove fatigue and strife if value is 1.
		if (!haven) {
			this.#updates.actor['system.attributes.fatigue'] = fatigue === 1 ? 0 : fatigue;
			this.#updates.actor['system.attributes.strife'] = strife === 1 ? 0 : strife;

			if (fatigue === 1) this.#summary.push('Removed 1 level of fatigue.');
			if (strife === 1) this.#summary.push('Removed 1 level of strife.');

			return;
		}

		// Remove 1 level of fatigue and strife
		this.#updates.actor['system.attributes.fatigue'] = Math.max(fatigue - 1, 0);
		this.#updates.actor['system.attributes.strife'] = Math.max(strife - 1, 0);

		if (fatigue) this.#summary.push('Removed 1 level of fatigue.');
		if (strife) this.#summary.push('Removed 1 level of strife.');
	}

	#adjustInebriated() {
		const inebriated = this.#actor.getConditionLevel('inebriated');

		if (inebriated) {
			this.#updates.actor['system.attributes.inebriated'] = 0;
			this.#summary.push('Removed all levels of inebriated.');
		}
	}

	#consumeSupply() {
		if (this.#data.ignoreSupply) return;

		const availableSupply = this.#actor.totalSupply;
		if (!availableSupply) return;

		let toConsume = 0;

		const size = this.#actor.system.traits.size;

		if (this.#data.consumeSupply) {
			// Adjust if large
			if (size === 'lg') toConsume = 2;
			else toConsume = 1;

			// Get custom consumption amount
			if (this.#data.supplyAmount) toConsume = this.#data.supplyAmount;
		}

		if (this.#actor.system.supply) {
			this.#updates.actor['system.supply'] = Math.max(this.#actor.system.supply - toConsume, 0);
		} else {
			// Find the first item that is a supply and subtract quantity
			const supplyItem = this.#actor.items.find(
				(i) =>
					i.type === 'object' && i.system.supply && i.system.equippedState && i.system.quantity > 0,
			);

			// If not found throw an error
			if (!supplyItem) {
				ui.notifications.warn('Unable to find item to consume supply');
				return;
			}

			this.#updates.items.push({
				_id: supplyItem.id,
				'system.quantity': Math.max((supplyItem.system.quantity || 0) - toConsume, 0),
			});
		}

		if (toConsume > 0) this.#summary.push(`Consumed ${toConsume} supply.`);
	}

	#restoreExertion() {
		const { exertion } = this.#actor.system.attributes;
		if (!exertion?.recoverOnRest) return;

		this.#updates.actor['system.attributes.exertion.current'] = exertion.max;

		const restored = exertion.max - exertion.current;
		if (restored) this.#summary.push(`Recovered ${restored} exertion points.`);
	}

	#restoreGenericResources() {
		Object.entries(this.#actor.system.resources ?? {}).forEach(([slug, r]) => {
			const isRestored = this.#data.restoreAll && hasUses(r);
			if (!isRestored && !this.restTypes.includes(r.per)) return;

			// Don't reset item types
			if (r.type === 'item') return;
			if (!r.type) return;

			let { data, restored } = r.resetResource(false);

			// Update resource with value if it doesn't exist
			if (!this.#actor._source.system?.resources?.[slug]?.type) {
				const updates = { [`system.resources.${slug}`]: foundry.utils.deepClone(r) };
				data = foundry.utils.mergeObject(updates, data);
			}

			if (restored) {
				if (r.type === 'counter') this.#summary.push(`Reset ${r.name} counter to 0.`);
				if (r.type === 'dice') this.#summary.push(`Recovered ${restored} uses of ${r.name}.`);
				if (r.type === 'uses') this.#summary.push(`Recovered ${restored} uses of ${r.name}.`);
			}

			Object.assign(this.#updates.actor, data);
		});
	}

	#restoreHitDice() {
		const { HitDiceManager } = this.#actor;
		const { updates, recovered, type } = HitDiceManager.getUpdateData({
			upperLimit: this.#data.restoreAll ? HitDiceManager.max : 0,
			restoreLargest: true,
		});

		if (type === 'actor') {
			this.#updates.actor = foundry.utils.mergeObject(this.#updates.actor, updates);
		} else {
			this.#updates.items = this.#updates.items.concat(updates);
		}

		// Update Summary
		if (recovered) this.#summary.push(`Recovered ${recovered} hit dice.`);
	}

	#restoreHitPoints() {
		const { value, temp, max, bonus } = this.#actor.system.attributes.hp;
		const fullHp = max - bonus;

		this.#updates.actor['system.attributes.hp'] = {
			bonus: 0,
			value: fullHp,
			temp: 0,
		};

		// Update Summary
		if (fullHp > value) this.#summary.push(`Recovered ${fullHp - value} hit points.`);
		if (temp > 0) this.#summary.push(`Removed ${temp} temporary hit points.`);
		if (bonus > 0) this.#summary.push(`Removed ${bonus} bonus hit points.`);
	}

	#restoreSpellResources() {
		const { spellResources } = this.#actor.system;
		const flags = this.#actor?.flags?.a5e ?? {};
		const restoreSpellPointsOnShortRest = flags?.restoreSpellPointsOnShortRest ?? true;
		const restoreSpellSlotsOnShortRest = flags?.restoreSpellSlotsOnShortRest ?? false;

		if (this.#restType === 'long' || restoreSpellPointsOnShortRest) {
			this.#updates.actor['system.spellResources.points.current'] = Math.max(
				spellResources.points.max,
				0,
			);

			const recovered = spellResources.points.max - spellResources.points.current;
			if (recovered) this.#summary.push(`Recovered ${recovered} spell points.`);
		}

		if (this.#restType === 'long' || restoreSpellSlotsOnShortRest) {
			Object.entries(spellResources.slots ?? {}).forEach(([level, { current, max }]) => {
				this.#updates.actor[`system.spellResources.slots.${level}.current`] = Math.max(max, 0);

				const recovered = (max ?? 0) - (current ?? 0);

				if (recovered) this.#summary.push(`Recovered ${recovered} level ${level} spell slots.`);
			});
		}

		if (this.#data.restoreAll) {
			const { current, max } = spellResources.artifactCharges as { current: number; max: number };
			this.#updates.actor['system.spellResources.artifactCharges.current'] = max;

			const recovered = (max ?? 0) - (current ?? 0);
			if (recovered) this.#summary.push(`Recovered ${recovered} artifact charges.`);
		}
	}

	async #restoreUses() {
		const { ignoreObjectRecharge, restoreAll } = this.#data;

		if (restoreAll) {
			this.#updates.items.push(...RestManager.getUsesUpdates(this.#actor));
			return;
		}

		const items = Array.from(this.#actor.items);

		items.forEach(async (item) => {
			const rollData = this.#actor.getRollData(item);
			const { uses } = item.system;
			const updates = { _id: item.id };

			// Restore Action Uses
			if (item.actions) {
				item.actions.entries().forEach(async ([id, action]) => {
					const actionUses = action.uses ?? {};

					const maxUses = getDeterministicBonus(actionUses.max, rollData);

					// Restore action charges based on recharge type
					if (actionUses?.per === 'recharge' && this.#restType === 'long') {
						if (actionUses?.recharge?.type === 'formula') {
							if (!actionUses?.recharge?.formula || ignoreObjectRecharge) return;
							const roll = new Roll(actionUses?.recharge?.formula, rollData);
							const total = (await roll.roll()).total;
							const recovered = Math.min(maxUses, (actionUses.value ?? 0) + total);

							updates[`system.actions.${id}.uses.value`] = Math.min(maxUses, recovered);

							if (actionUses.value !== maxUses) {
								this.#summary.push(`Recharged ${total} uses on ${item.name} (${action.name}).`);
							}
							return;
						} else if (actionUses?.recharge?.type === 'recoverAll') {
							updates[`system.actions.${id}.uses.value`] = maxUses;
							return;
						}

						updates[`system.actions.${id}.uses.value`] = 0;
						return;
					}

					if (!this.restTypes.includes(actionUses?.per) || !actionUses?.max) return;

					updates[`system.actions.${id}.uses.value`] = getDeterministicBonus(
						actionUses.max,
						rollData,
					);
				});
			}

			// Restore Item uses
			if (!this.restTypes.includes(uses?.per) || !uses?.max) {
				if (Object.keys(updates).length < 2) return;

				this.#updates.items.push(updates);
				return;
			}

			// Restore item charges based on recharge type

			const maxUses = getDeterministicBonus(uses.max, rollData);

			if (uses?.per === 'recharge' && this.#restType === 'long') {
				if (uses?.recharge?.type === 'formula') {
					if (!uses?.recharge?.formula || ignoreObjectRecharge) return;
					const roll = new Roll(uses?.recharge?.formula, rollData);
					const total = (await roll.roll()).total;
					const recovered = Math.min(maxUses, (uses.value ?? 0) + total);

					updates[`system.uses.value`] = Math.min(maxUses, recovered);
					this.#updates.items.push(updates);

					if (maxUses !== uses.value)
						this.#summary.push(`Recharged ${total} uses on ${item.name}.`);
					return;
				} else if (uses?.recharge?.type === 'recoverAll') {
					updates[`system.uses.value`] = maxUses;
					this.#updates.items.push(updates);
					return;
				}

				updates[`system.uses.value`] = 0;
				this.#updates.items.push(updates);
				return;
			}

			updates['system.uses.value'] = maxUses;
			this.#updates.items.push(updates);
		});
	}

	/** Takes a long rest without asking, which leaves nothing used. */
	static async restFully(actor: Creature) {
		if (isDead(actor)) {
			ui.notifications.warn(_loc('A5E.sidebar.deadCannotRest', { name: actor.name }));
			return;
		}

		const manager = new RestManager(actor, {
			consumeSupply: false,
			haven: true,
			ignoreObjectRecharge: false,
			// Avoids the Fatigue that a rest without Supply adds.
			ignoreSupply: true,
			restoreAll: true,
			supplyAmount: 0,
			restType: 'long',
		});
		await manager.rest();
	}

	/**
	 * Fills every item and Action use that has a maximum.
	 *
	 * Takes uses of every period, unless periods are given.
	 */
	static getUsesUpdates(actor: any, periods?: string[]): Record<string, unknown>[] {
		return [...actor.items].flatMap((item: any) => {
			const rollData = actor.getRollData(item);
			const updates: Record<string, unknown> = {};

			const fill = (path: string, uses: any) => {
				if (!uses?.max || (periods && !periods.includes(uses.per))) return;

				const value = getDeterministicBonus(uses.max, rollData);
				if (value && value !== uses.value) updates[path] = value;
			};

			fill('system.uses.value', item.system.uses);

			for (const [id, action] of item.actions?.entries() ?? []) {
				fill(`system.actions.${id}.uses.value`, action.uses);
			}

			return foundry.utils.isEmpty(updates) ? [] : [{ _id: item.id, ...updates }];
		});
	}

	// -----------------------------------------------------------
	// Recovery Methods for smaller increments
	// -----------------------------------------------------------
	// TODO: Optimize to not recharge if already full
	static async recharge(actor: Creature, options = {} as RestManager.RechargeData) {
		if (!actor) return;
		const { duration } = options;

		const actorUpdates = {} as Record<string, any>;
		const itemUpdates = [] as any[];

		const items = Array.from(actor.items);
		items.forEach((item) => {
			const rollData = actor.getRollData(item);
			const { uses } = item.system;
			if (!uses) return;

			const updates = { _id: item.id };

			// Recharge actions
			if (item.actions) {
				item.actions.entries().forEach(([id, action]) => {
					const actionUses = action.uses ?? {};
					const maxUses = getDeterministicBonus(actionUses.max, rollData);

					if (!maxUses) return;
					if (actionUses?.per !== duration) return;

					updates[`system.actions.${id}.uses.value`] = maxUses;
				});
			}

			// Recharge items
			const maxUses = getDeterministicBonus(uses.max, rollData);

			if (uses.per !== duration || !maxUses) {
				if (Object.keys(updates).length < 2) return;

				itemUpdates.push(updates);
			}

			updates['system.uses.value'] = maxUses;
			itemUpdates.push(updates);
		});

		// Recharge resources
		Object.entries(actor.system.resources ?? {}).forEach(([, r]) => {
			if (r.per !== duration) return;

			// Don't reset item types
			if (r.type === 'item') return;
			if (!r.type) return;

			// @ts-expect-error
			const { data } = r.resetResource(false);

			Object.assign(actorUpdates, data);
		});

		await actor.update(actorUpdates);
		await actor.updateEmbeddedDocuments('Item', itemUpdates);
	}
}

function isDead(actor: any): boolean {
	if (actor.statuses.has('dead')) return true;

	const { hp, death } = actor.system.attributes;
	return diesAtZero(actor) ? hp.value <= 0 : death.failure >= 3;
}

/** Says whether a resource is spent and refilled, unlike a counter or an item's uses. */
function hasUses({ type, max, consumeType }: any): boolean {
	if (type === 'uses') return !!max;
	return type === 'dice' && (!!max || consumeType !== 'none');
}

declare namespace RestManager {
	interface Data {
		consumeSupply: boolean;
		haven: boolean;
		ignoreSupply: boolean;
		supplyAmount: number;
		restType: 'short' | 'long';
		ignoreObjectRecharge: boolean;
		restoreAll?: boolean;
	}

	interface RechargeData {
		duration: 'turn' | 'round';
	}
}

export { RestManager };
