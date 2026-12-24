import type { EnricherDefinition } from '../A5eEnricherManager.ts';
import { getOwner } from './utils.ts';

const reference: EnricherDefinition<{ key: string }> = {
	name: 'ref',

	parse(argString) {
		const key = argString.trim();
		if (!key) return { error: 'No key provided.' };

		return { args: { key } };
	},

	async render({ key }, options) {
		const { item, actor } = getOwner(options);
		const propertyKey = key.slice(key.indexOf('.') + 1).trim();
		if (!propertyKey) return null;

		let source: object | null = null;
		if (key.startsWith('item')) source = item;
		else if (key.startsWith('actor')) source = actor;
		if (!source) return null;

		const value: unknown = foundry.utils.getProperty(source, propertyKey);
		if (typeof value !== 'number' && typeof value !== 'string') return null;

		return String(value);
	},
};

// ----------------------------------------------
// Exports
// ----------------------------------------------

export { reference };
