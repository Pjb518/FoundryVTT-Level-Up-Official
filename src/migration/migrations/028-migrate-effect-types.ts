import { MigrationBase } from '../MigrationBase.ts';

const EFFECT_TYPES = new Set(['condition', 'passive', 'onUse', 'augmentation']);

/** Legacy effectType values and the subtype they map to. */
const LEGACY_EFFECT_TYPES: Record<string, string> = {
	permanent: 'passive',
};

export class Migration028MigrateEffectTypes extends MigrationBase {
	static override version = 0.028;

	override async updateEffect(source: any): Promise<void> {
		// A missing type is Foundry's default, 'base'
		const isBase = (source.type ?? 'base') === 'base';
		const hasEffectType = !!source.system && 'effectType' in source.system;
		if (!isBase && !hasEffectType) return;

		const { effectType: rawType, ...system } = source.system ?? {};

		if (isBase) {
			// effectType was 'passive' by default when not set explicitly
			const effectType = LEGACY_EFFECT_TYPES[rawType] ?? rawType ?? 'passive';
			source.type = EFFECT_TYPES.has(effectType) ? effectType : 'passive';
		}

		// Foundry only allows a type change when system is fully replaced
		if ('game' in globalThis) source.system = _replace(system);
		else source.system = system;
	}
}
