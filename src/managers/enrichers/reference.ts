import type {
	EnricherDefinition,
	EnricherText,
	ParseResult,
} from '#managers/A5eEnricherManager.ts';

import { unescapeValue } from './syntax.ts';
import { getOwner } from './utils.ts';

const reference: EnricherDefinition<{ key: string }> = {
	name: 'ref',

	parse: parseReference,

	getText: getValue,

	async render(args, options) {
		return getValue(args, options);
	},
};

// ----------------------------------------------
// Helpers
// ----------------------------------------------

/** Reads the number or text a link points to, or null when there is none. */
function getValue({ key }: { key: string }, options?: TextEditor.EnrichmentOptions) {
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
}

function parseReference({ parts }: EnricherText): ParseResult<{ key: string }> {
	const key = unescapeValue(parts.join('|').trim());
	if (!key) return { error: 'No key provided.' };

	return { args: { key } };
}

// ----------------------------------------------
// Exports
// ----------------------------------------------

export { reference };
