import { enrichers } from './enrichers/index.ts';
import {
	getEnricherPattern,
	getOldEnricherPattern,
	splitParts,
	translateOldEnricher,
} from './enrichers/syntax.ts';
import {
	activateEnricher,
	createInvalidEnricher,
	getKnownValues,
	setEnricherOwner,
} from './enrichers/utils.ts';

class A5eEnricherManager {
	/**
	 * Pushes every enricher definition to config.
	 */
	registerCustomEnrichers() {
		for (const definition of enrichers) {
			const { name } = definition;

			registerEnricher(definition, `a5e.${name}`, getEnricherPattern(name), (match, options) => {
				const { argString = '', label } = match.groups ?? {};
				return enrichMatch(definition, argString, label, options);
			});

			const oldPattern = getOldEnricherPattern(name);
			if (!oldPattern) continue;

			registerEnricher(definition, `a5e.${name}.old`, oldPattern, (match, options) => {
				const { argString, label } = translateOldEnricher(name, match.groups?.argString ?? '');
				return enrichMatch(definition, argString, label, options);
			});
		}
	}
}

/** Replaces each link with what it would read, for text that is not enriched. */
function getEnricherText(text: string, options?: TextEditor.EnrichmentOptions): string {
	let result = text;

	for (const definition of enrichers) {
		const { name } = definition;

		result = result.replace(getEnricherPattern(name), (...match) => {
			const { argString = '', label } = match.at(-1);
			return getLinkText(definition, argString, label, options);
		});

		const oldPattern = getOldEnricherPattern(name);
		if (!oldPattern) continue;

		result = result.replace(oldPattern, (...match) => {
			const { argString, label } = translateOldEnricher(name, match.at(-1).argString ?? '');
			return getLinkText(definition, argString, label, options);
		});
	}

	return result;
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------

function getLinkText(
	definition: EnricherDefinition,
	argString: string,
	label: string | undefined,
	options?: TextEditor.EnrichmentOptions,
): string {
	const result = parseLink(definition, argString, label);
	if ('error' in result) return label ?? '';

	return definition.getText(result.args, options) ?? '';
}

function parseLink(definition: EnricherDefinition, argString: string, label: string | undefined) {
	return definition.parse(
		{ parts: splitParts(argString), label: label || undefined },
		getKnownValues(),
	);
}

function registerEnricher(
	definition: EnricherDefinition,
	id: string,
	pattern: RegExp,
	enricher: (match: RegExpMatchArray, options?: TextEditor.EnrichmentOptions) => unknown,
) {
	CONFIG.TextEditor.enrichers.push({
		// Lets core wrap the link and call onRender when it is shown
		id,
		pattern,
		enricher,
		onRender: definition.click
			? (element: HTMLElement, { signal }: { signal: AbortSignal }) =>
					activateEnricher(definition, element, signal)
			: undefined,
	} as any);
}

async function enrichMatch(
	definition: EnricherDefinition,
	argString: string,
	label: string | undefined,
	options?: TextEditor.EnrichmentOptions,
) {
	const result = parseLink(definition, argString, label);
	if ('error' in result) return createInvalidEnricher(result.error);

	const link = await definition.render(result.args, options);
	if (link instanceof HTMLElement) setEnricherOwner(link, options);

	return link;
}

// ----------------------------------------------
// Types
// ----------------------------------------------

interface EnricherDefinition<Args = any> {
	/** Names the enricher as written in text, in lowercase. */
	name: string;
	parse(link: EnricherText, known: KnownValues): ParseResult<Args>;
	/** Reads what the link would show, as plain text. */
	getText(args: Args, options?: TextEditor.EnrichmentOptions): string | null;
	/** Returns null to leave the written text in place. */
	render(args: Args, options?: TextEditor.EnrichmentOptions): Promise<HTMLElement | string | null>;
	/** Runs for each viewer when the link is shown, and only for enrichers that click. */
	onShow?(link: HTMLElement): void;
	click?(link: HTMLElement, event: MouseEvent): void;
}

type ParseResult<Args> = { args: Args } | { error: string };

/** Holds a link as written, before its enricher has read it. */
interface EnricherText {
	parts: string[];
	label?: string;
}

/** Holds the codes an enricher may name, which differ between the game and validation. */
interface KnownValues {
	abilities: string[];
	skills: string[];
	conditions: string[];
	damageTypes: string[];
	healingTypes: string[];
}

interface Owner {
	item: Item.OfType<'base'> | null;
	actor: Creature | null;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------

export type { EnricherDefinition, EnricherText, KnownValues, Owner, ParseResult };
export { A5eEnricherManager, getEnricherText };
