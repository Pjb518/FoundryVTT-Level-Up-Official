import type { EnricherDefinition, EnricherText, ParseResult } from '../A5eEnricherManager.ts';
import { unescapeValue } from './syntax.ts';
import { getOwner } from './utils.ts';

const reference: EnricherDefinition<{ key: string }> = {
	name: 'ref',

	parse: parseReference,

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
// Helpers
// ----------------------------------------------

function parseReference({ parts }: EnricherText): ParseResult<{ key: string }> {
	const key = unescapeValue(parts.join('|').trim());
	if (!key) return { error: 'No key provided.' };

	return { args: { key } };
}

// ----------------------------------------------
// Exports
// ----------------------------------------------

export { reference };
