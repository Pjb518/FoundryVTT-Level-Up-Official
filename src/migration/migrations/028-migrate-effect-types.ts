import type { Condition, ConditionManager } from '#managers/ConditionManager.ts';
import { MigrationBase } from '../MigrationBase.ts';

const EFFECT_TYPES = new Set(['condition', 'passive', 'onUse', 'augmentation']);

/** Legacy effectType values and the subtype they map to. */
const LEGACY_EFFECT_TYPES: Record<string, string> = {
	permanent: 'passive',
};

class Migration028MigrateEffectTypes extends MigrationBase {
	static override version = 0.028;

	/** Moves condition state from the legacy attributes and effects to condition effects. */
	override async updateActor(source: any, uuid?: string): Promise<void> {
		const manager = 'game' in globalThis ? game.a5e?.ConditionManager : undefined;
		if (!manager) return;

		// Stored attributes go stale once migrated, so never read them twice
		if (source.system?.migrationData?.version >= Migration028MigrateEffectTypes.version) return;

		const converted = this.#convertConditions(source, manager);

		this.#syncLevels(source, manager, converted);
		this.#linkRiders(source, manager, converted, uuid ?? `Actor.${source._id}`);
	}

	/** Rebuilds legacy condition effects from their definitions. */
	#convertConditions(source: any, manager: ConditionManager): Set<any> {
		const converted = new Set<any>();

		for (const effect of source.effects ?? []) {
			if (effect.system?.effectType === undefined) continue;

			const status = [...(effect.statuses ?? [])].find((s) => legacyId(s) === effect._id);
			const condition = status ? manager.get(status) : undefined;
			if (!condition) continue;

			const { changes, riders, level } = condition.system;

			effect._id = condition._id;
			effect.statuses = [status];
			effect.system = { ...effect.system, effectType: 'condition', changes, riders, level };

			converted.add(effect);
		}

		return converted;
	}

	/** Makes the leveled effects match the legacy attributes, which were always up to date. */
	#syncLevels(source: any, manager: ConditionManager, converted: Set<any>): void {
		for (const id of CONFIG.A5E.conditionLevelAttributes) {
			const value = source.system?.attributes?.[id];
			const condition = manager.get(id);
			if (value === undefined || !condition) continue;

			const effect = source.effects.find((e: any) => e._id === condition._id);
			if (effect && !converted.has(effect)) continue;

			const level = Math.min(Math.floor(value ?? 0), manager.getMaxLevel(id) ?? Infinity);

			if (level <= 0) {
				if (effect) source.effects = source.effects.filter((e: any) => e !== effect);
			} else if (effect) {
				effect.system.level.value = level;
			} else {
				const created = createEffect(condition);
				created.system.level.value = level;
				source.effects.push(created);
				converted.add(created);
			}
		}
	}

	/** Records which effects each rider condition belongs to, adding any that are missing. */
	#linkRiders(source: any, manager: ConditionManager, converted: Set<any>, uuid: string): void {
		const hosts = source.effects.filter((e: any) => converted.has(e));

		for (const host of hosts) {
			const hostUuid = `${uuid}.ActiveEffect.${host._id}`;

			for (const statusId of host.system.riders?.conditions ?? []) {
				const condition = manager.get(statusId);
				if (!condition) continue;

				let rider = source.effects.find((e: any) => e._id === condition._id);

				if (!rider) {
					rider = createEffect(condition);
					source.effects.push(rider);
				} else if (!rider.flags?.a5e?.source && !rider.flags?.a5e?.hostUuid) {
					// Applied directly, so it stays when the host effect is removed
					continue;
				}

				rider.flags ??= {};
				rider.flags.a5e ??= {};
				rider.flags.a5e.riderOf = [...(rider.flags.a5e.riderOf ?? []), hostUuid];
			}
		}
	}

	/** Checks the item actions that apply this effect for concentration */
	#requiresConcentration(effect: any, item: any): boolean {
		return Object.values<any>(item?.system?.actions ?? {}).some(
			(action) => action.duration?.concentration && action.effects?.includes(effect._id),
		);
	}

	override async updateEffect(source: any, parent?: any): Promise<void> {
		// A missing type is Foundry's default, 'base'
		const isBase = (source.type ?? 'base') === 'base';
		const hasEffectType = !!source.system && 'effectType' in source.system;
		if (!isBase && !hasEffectType) return;

		const { effectType: rawType, ...system } = source.system ?? {};

		if (isBase) {
			// effectType was 'passive' by default when not set explicitly
			const effectType = LEGACY_EFFECT_TYPES[rawType] ?? rawType ?? 'passive';
			source.type = EFFECT_TYPES.has(effectType) ? effectType : 'passive';

			// Passive effects can only live on items; always-on effects on actors stay 'base'
			const onActor = Array.isArray(parent?.items);
			if (onActor && source.type === 'passive') source.type = 'base';
		}

		// ApplyToSelf was replaced by applyTo
		if (source.type === 'onUse' && 'applyToSelf' in system) {
			system.applyTo ??= system.applyToSelf ? 'self' : 'targets';
		}

		delete system.applyToSelf;

		// Effects from concentration actions end with concentration
		if (source.type === 'onUse' && this.#requiresConcentration(source, parent)) {
			system.endsWithConcentration = true;
		}

		// Default only exists on onUse effects
		if (source.type !== 'onUse') delete system.default;

		// Foundry only allows a type change when system is fully replaced
		if ('game' in globalThis) source.system = _replace(system);
		else source.system = system;
	}
}

/** Returns the static id a condition effect had before digit-ending ids were padded apart. */
function legacyId(statusId: string): string {
	return statusId.padEnd(16, '0').slice(0, 16);
}

/** Returns new effect data for a condition definition. */
function createEffect(condition: Condition): any {
	const { id, ...data } = condition;
	return data;
}

// Exports

export { Migration028MigrateEffectTypes };
