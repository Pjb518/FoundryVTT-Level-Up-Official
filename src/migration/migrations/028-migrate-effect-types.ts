import type { Condition, ConditionManager } from '#managers/ConditionManager.ts';
import { MigrationBase } from '#migration/MigrationBase.ts';
import parseStatusValue from '#utils/parseStatusValue.ts';

const EFFECT_TYPES = new Set(['condition', 'passive', 'onUse']);

/** Legacy effectType values and the subtype they map to. */
const LEGACY_EFFECT_TYPES: Record<string, string> = {
	permanent: 'passive',
};

const STATUS_CHANGE_KEY = 'flags.a5e.effects.statusConditions';

/** Passive effects that match the on-use rules but are always on */
const ALWAYS_PASSIVE_EFFECTS = new Set([
	// Blind culture feature
	'otza1OWaNq45VVTG',
]);

class Migration028MigrateEffectTypes extends MigrationBase {
	static override version = 0.028;

	/** Moves legacy condition state and status changes to condition effects. */
	override async updateActor(source: any): Promise<void> {
		const manager = 'game' in globalThis ? game.a5e?.ConditionManager : undefined;
		if (!manager) return;

		let converted = new Set<any>();

		// Stored attributes go stale once migrated, so never read them twice
		if (!(source.system?.migrationData?.version >= Migration028MigrateEffectTypes.version)) {
			converted = this.#convertConditions(source, manager);
			this.#syncLevels(source, manager, converted);
		}

		// Runs for migrated actors too, since unlinked tokens share their version
		this.#linkRiders(source, manager, converted);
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
	#linkRiders(source: any, manager: ConditionManager, converted: Set<any>): void {
		const hosts: { host: any; statusIds: string[] }[] = [];

		for (const effect of source.effects ?? []) {
			if (effect.disabled || effect.type === 'passive') continue;

			const statusIds = converted.has(effect)
				? [...(effect.system.riders?.conditions ?? [])]
				: riderStatusIds(effect, new Set(manager.conditions.keys()));

			if (statusIds.length) hosts.push({ host: effect, statusIds });
		}

		// Grows while looping, since added conditions bring their own riders
		for (const { host, statusIds } of hosts) {
			for (const statusId of statusIds) {
				const condition = manager.get(statusId);
				if (!condition) continue;

				let rider = source.effects.find((e: any) => e._id === condition._id);

				if (!rider) {
					if (manager.isImmune(source, statusId)) continue;

					rider = createEffect(condition);
					source.effects.push(rider);
					hosts.push({ host: rider, statusIds: [...(rider.system.riders?.conditions ?? [])] });
				} else if (rider === host || !isLinked(rider)) {
					// Applied directly, so it stays when the host effect is removed
					continue;
				}

				rider.flags ??= {};
				rider.flags.a5e ??= {};
				rider.flags.a5e.riderOf = [...new Set([...(rider.flags.a5e.riderOf ?? []), host._id])];
			}
		}
	}

	/** Returns the item actions that apply this effect, directly or through a region */
	#getReferencingActions(effect: any, item: any): any[] {
		return Object.values<any>(item?.system?.actions ?? {}).filter(
			(action) =>
				action.effects?.includes(effect._id) ||
				Object.values<any>(action.area?.behaviors ?? {}).some((behavior) =>
					[...(behavior.effects ?? [])].some((uuid) =>
						uuid.endsWith(`.ActiveEffect.${effect._id}`),
					),
				),
		);
	}

	/** Checks the item actions that apply this effect for concentration */
	#requiresConcentration(effect: any, item: any): boolean {
		return this.#getReferencingActions(effect, item).some(
			(action) => action.duration?.concentration,
		);
	}

	/** Checks whether a passive item effect is really applied by using the item */
	#isOnUse(effect: any, item: any): boolean {
		if (effect.transfer !== false || ALWAYS_PASSIVE_EFFECTS.has(effect._id)) return false;

		return (
			effect.flags?.a5e?.transferType === 'onUse' ||
			getStatusChanges(effect).length > 0 ||
			this.#getReferencingActions(effect, item).length > 0
		);
	}

	/** Moves status changes into riders, or into statuses for passive effects */
	#convertStatusChanges(source: any, system: any): void {
		if (!getStatusChanges(source).length) return;

		const statuses: string[] = [...(source.statuses ?? [])];
		const known = getKnownStatusIds();

		if (source.type === 'passive') {
			source.statuses = [...new Set([...statuses, ...parseStatusIds(source, known)])];
		} else {
			const statusIds = riderStatusIds(source, known);
			const conditions = [...new Set([...(system.riders?.conditions ?? []), ...statusIds])];

			system.riders = { ...system.riders, conditions };
			source.statuses = statuses.filter((id) => !statusIds.includes(id));
		}

		const isOtherChange = (change: any) => change.key !== STATUS_CHANGE_KEY;

		if (system.changes) system.changes = system.changes.filter(isOtherChange);
		if (source.changes) source.changes = source.changes.filter(isOtherChange);
	}

	override async updateEffect(source: any, parent?: any): Promise<void> {
		// A missing type is Foundry's default, 'base'
		const isBase = (source.type ?? 'base') === 'base';
		const hasEffectType = !!source.system && 'effectType' in source.system;
		if (!isBase && !hasEffectType && !getStatusChanges(source).length) return;

		const { effectType: rawType, ...system } = source.system ?? {};

		if (isBase) {
			// effectType was 'passive' by default when not set explicitly
			const effectType = LEGACY_EFFECT_TYPES[rawType] ?? rawType ?? 'passive';
			source.type = EFFECT_TYPES.has(effectType) ? effectType : 'passive';

			// Passive effects can only live on items; always-on effects on actors stay 'base'
			const onActor = Array.isArray(parent?.items);
			if (onActor && source.type === 'passive') source.type = 'base';
			else if (parent && source.type === 'passive' && this.#isOnUse(source, parent)) {
				source.type = 'onUse';
			}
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

		this.#convertStatusChanges(source, system);

		// Foundry only allows a type change when system is fully replaced
		if ('game' in globalThis) source.system = _replace(system);
		else source.system = system;
	}
}

/** Returns the static id a condition effect had before digit-ending ids were padded apart. */
function legacyId(statusId: string): string {
	return statusId.padEnd(16, '0').slice(0, 16);
}

/** Returns the status changes, including the root copy old pack data keeps */
function getStatusChanges(effect: any): any[] {
	return [...(effect.system?.changes ?? []), ...(effect.changes ?? [])].filter(
		(change) => change.key === STATUS_CHANGE_KEY,
	);
}

/** Returns the condition ids available to the world or the pack migration */
function getKnownStatusIds(): Set<string> {
	const manager = 'game' in globalThis ? game.a5e?.ConditionManager : undefined;
	if (manager) return new Set(manager.conditions.keys());

	return new Set(CONDITION_SOURCES.map((condition: any) => condition.statuses[0]));
}

/** Returns the known condition ids listed by an effect's status changes */
function parseStatusIds(effect: any, known: Set<string>): string[] {
	const ids = getStatusChanges(effect).flatMap((change) => parseStatusValue(change.value));

	return [...new Set(ids)].filter((id) => known.has(id));
}

/** Returns the status ids that become riders, leaving out a condition's own status */
function riderStatusIds(effect: any, known: Set<string>): string[] {
	const ids = parseStatusIds(effect, known);
	if (effect.type !== 'condition') return ids;

	return ids.filter((id) => id !== [...(effect.statuses ?? [])][0]);
}

/** Checks whether an actor condition is already linked to a source */
function isLinked(rider: any): boolean {
	const { source, hostUuid, riderOf } = rider.flags?.a5e ?? {};
	return !!(source || hostUuid || riderOf?.length);
}

/** Returns new effect data for a condition definition. */
function createEffect(condition: Condition): any {
	const { id, ...data } = condition;
	return data;
}

// Exports

export { Migration028MigrateEffectTypes };
