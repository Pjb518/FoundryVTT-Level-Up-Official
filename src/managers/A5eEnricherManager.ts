import { enrichers } from './enrichers/index.ts';
import { getEnricherPattern } from './enrichers/syntax.ts';
import { activateEnricher, createInvalidEnricher } from './enrichers/utils.ts';

class A5eEnricherManager {
	/**
	 * Pushes every enricher definition to config.
	 */
	registerCustomEnrichers() {
		for (const definition of enrichers) {
			CONFIG.TextEditor.enrichers.push({
				// Lets core wrap the link and call onRender when it is shown
				id: `a5e.${definition.name}`,
				pattern: getEnricherPattern(definition),
				enricher: (match: RegExpMatchArray, options?: TextEditor.EnrichmentOptions) =>
					enrichMatch(definition, match, options),
				onRender: definition.click
					? (element: HTMLElement, { signal }: { signal: AbortSignal }) =>
							activateEnricher(definition, element, signal)
					: undefined,
			} as any);
		}
	}
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------

async function enrichMatch(
	definition: EnricherDefinition,
	match: RegExpMatchArray,
	options?: TextEditor.EnrichmentOptions,
) {
	const result = definition.parse(match.groups?.argString ?? '');
	if ('error' in result) return createInvalidEnricher(result.error);

	return definition.render(result.args, options);
}

// ----------------------------------------------
// Types
// ----------------------------------------------

interface EnricherDefinition<Args = any> {
	/** Names the enricher as written in text, in lowercase. */
	name: string;
	/** Overrides how the text after the name is matched. */
	argsPattern?: string;
	parse(argString: string): ParseResult<Args>;
	/** Returns null to leave the written text in place. */
	render(args: Args, options?: TextEditor.EnrichmentOptions): Promise<HTMLElement | string | null>;
	click?(link: HTMLElement, event: MouseEvent): void;
}

type ParseResult<Args> = { args: Args } | { error: string };

interface Owner {
	item: Item.OfType<'base'> | null;
	actor: Creature | null;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------

export type { EnricherDefinition, Owner };
export { A5eEnricherManager };
