import type { EnricherDefinition } from '../A5eEnricherManager.ts';

function getEnricherPattern({ name, argsPattern = '[^\\]]+' }: EnricherDefinition): RegExp {
	return new RegExp(`\\[\\[\\/${name}(?<argString> ${argsPattern})?]]`, 'gi');
}

/**
 * Splits `key=value` arguments into a record with lowercase keys.
 */
function parseArguments(argString: string): Record<string, string> {
	const expr = /(\w+)=(["']?)([^"'\s]+(?:\s[^"'\s]+)*?)\2/gi;
	const args: Record<string, string> = {};

	for (const [, key, , value] of argString.matchAll(expr)) args[key.toLowerCase()] = value;

	return args;
}

/**
 * Splits `key=value` arguments whose quoted values may hold quotes, such as JSON.
 */
function parseQuotedArguments(argString: string): Record<string, string> {
	const expr = /(\w+)=(?:"([^"]*)"|'([^']*)'|(\S+))/g;
	const args: Record<string, string> = {};

	for (const match of argString.matchAll(expr)) {
		args[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4];
	}

	return args;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------

export { getEnricherPattern, parseArguments, parseQuotedArguments };
