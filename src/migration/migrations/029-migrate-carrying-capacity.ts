import { MigrationBase } from '#migration/MigrationBase.ts';

const DOUBLE_KEY = 'doubleCarryCapacity';
const ABILITY_KEY = 'carryCapacityAbility';

/** Lists item types whose grants apply to Characters */
const GRANT_ITEM_TYPES = new Set([
	'archetype',
	'background',
	'class',
	'culture',
	'feature',
	'heritage',
]);

class Migration029MigrateCarryingCapacity extends MigrationBase {
	static override version = 0.029;

	/** Moves the actor flags to the new fields, unless an applied grant supplies them */
	override async updateActor(source: any): Promise<void> {
		const flags = source.flags?.a5e;
		if (!flags || !(DOUBLE_KEY in flags || ABILITY_KEY in flags)) return;

		if (source.type === 'character' || source.type === 'npc') {
			// Skips NPC grants, which are never prepared
			const granted = source.type === 'character' ? getAppliedSettings(source) : [];
			const stored = source.system?.attributes?.carryingCapacity ?? {};
			const ability = flags[ABILITY_KEY];

			const isDoubleGranted = granted.some(
				(s) => isEnabled(s[DOUBLE_KEY]) || s.carryingCapacityMultiplier === 2,
			);

			const isAbilityGranted = granted.some(
				(s) => (s[ABILITY_KEY] ?? s.carryingCapacityAbility) === ability,
			);

			// Detects unlinked tokens, which inherit the fields of their migrated base actor
			const isInherited =
				source.system?.migrationData?.version >= Migration029MigrateCarryingCapacity.version;

			if (DOUBLE_KEY in flags) {
				const isManual = isEnabled(flags[DOUBLE_KEY]) && !isDoubleGranted;
				const current = stored.multiplier ?? 1;
				let multiplier = current;

				// Toggles only the inherited doubling, so hand-set values survive
				if (!isInherited) multiplier = isManual ? current * 2 : current;
				else if (isManual && current === 1) multiplier = 2;
				else if (!isManual && current === 2) multiplier = 1;

				if (multiplier !== current) {
					foundry.utils.setProperty(
						source,
						'system.attributes.carryingCapacity.multiplier',
						multiplier,
					);
				}
			}

			if (ABILITY_KEY in flags) {
				const manual = (!isAbilityGranted && ability) || 'str';

				// Overrides inherited abilities, but keeps those chosen by hand
				if (isInherited || (manual !== 'str' && (stored.ability ?? 'str') === 'str')) {
					foundry.utils.setProperty(source, 'system.attributes.carryingCapacity.ability', manual);
				}
			}
		}

		removeKey(flags, DOUBLE_KEY);
		removeKey(flags, ABILITY_KEY);
	}

	/** Renames the old carry settings held by settings grants */
	override async updateItem(source: any): Promise<void> {
		for (const grant of Object.values<any>(source.system?.grants ?? {})) {
			const settings = grant.config?.settings;

			if (settings && (DOUBLE_KEY in settings || ABILITY_KEY in settings)) {
				const updated = { ...settings };
				delete updated[DOUBLE_KEY];
				delete updated[ABILITY_KEY];

				// Replaces the multiplier, since the old setting took precedence
				if (isEnabled(settings[DOUBLE_KEY])) updated.carryingCapacityMultiplier = 2;
				if (settings[ABILITY_KEY]) updated.carryingCapacityAbility ??= settings[ABILITY_KEY];

				replaceObject(grant.config, 'settings', updated);
			}

			const previous = grant.applied?.previous;

			if (previous && (DOUBLE_KEY in previous || ABILITY_KEY in previous)) {
				const updated = { ...previous };
				delete updated[DOUBLE_KEY];
				delete updated[ABILITY_KEY];

				replaceObject(grant.applied, 'previous', updated);
			}
		}
	}

	/** Points changes on the old flags at the new fields */
	override async updateEffect(source: any): Promise<void> {
		// Checks the root too, where old pack data keeps changes
		for (const holder of [source.system, source]) {
			if (!holder?.changes?.some((change: any) => isOldChange(change))) continue;

			holder.changes = holder.changes.flatMap((change: any) => {
				if (change.key === `flags.a5e.${ABILITY_KEY}`) {
					if (!change.value) return [];

					const key = 'system.attributes.carryingCapacity.ability';
					return [{ ...change, key, type: 'override' }];
				}

				if (change.key === `flags.a5e.${DOUBLE_KEY}`) {
					if (!isEnabled(change.value)) return [];

					const key = 'system.attributes.carryingCapacity.multiplier';
					return [{ ...change, key, type: 'multiply', value: '2' }];
				}

				return [change];
			});
		}
	}
}

/** Returns the settings of every settings grant applied to the actor */
function getAppliedSettings(actor: any): Record<string, any>[] {
	return (actor.items ?? [])
		.filter((item: any) => GRANT_ITEM_TYPES.has(item.type))
		.flatMap((item: any) => Object.values<any>(item.system?.grants ?? {}))
		.filter((grant: any) => grant.applied?.isApplied)
		.filter((grant: any) => (grant.type ?? grant.grantType) === 'settings')
		.map((grant: any) => grant.config?.settings ?? {});
}

/** Reads a flag or setting that may be saved as a string */
function isEnabled(value: unknown): boolean {
	return !!value && value !== 'false' && value !== '0';
}

function isOldChange(change: any): boolean {
	return [`flags.a5e.${ABILITY_KEY}`, `flags.a5e.${DOUBLE_KEY}`].includes(change.key);
}

/** Deletes a saved key, in the world or in pack files */
function removeKey(data: Record<string, any>, key: string): void {
	if (!(key in data)) return;

	if ('game' in globalThis) data[key] = _del;
	else {
		delete data[key];
		data[`-=${key}`] = null;
	}
}

/** Saves an object without merging it into the old one */
function replaceObject(parent: Record<string, any>, key: string, value: Record<string, any>): void {
	if ('game' in globalThis) {
		parent[key] = _replace(value);
		return;
	}

	for (const oldKey of [DOUBLE_KEY, ABILITY_KEY]) removeKey(parent[key], oldKey);
	Object.assign(parent[key], value);
}

// ----------------------------------------------
// Exports
// ----------------------------------------------

export { Migration029MigrateCarryingCapacity };
