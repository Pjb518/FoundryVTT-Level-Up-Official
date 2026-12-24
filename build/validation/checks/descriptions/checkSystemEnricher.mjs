import { enrichers } from '#managers/enrichers/index.ts';
import { getEnricherPattern, splitParts } from '#managers/enrichers/syntax.ts';
import { checkEnricherTarget } from '#validation/checks/descriptions/checkEnricherTarget.mjs';

const parsers = Object.fromEntries(enrichers.map(({ name, parse }) => [name, parse]));

export function isSystemEnricher(name) {
	return Object.hasOwn(parsers, name.toLowerCase());
}

// Returns where the link ends, so that the scan can continue from there
export function checkSystemEnricher(name, text, start, context, report) {
	const pattern = getEnricherPattern(name);
	pattern.lastIndex = start;
	const match = pattern.exec(text);
	const nameEnd = start + name.length + 2;

	if (match?.index !== start) {
		const message = `Unbalanced or too deeply nested [] in @${name}.`;
		report('error', 'enricher-unbalanced', message, start, nameEnd);
		return nameEnd;
	}

	const end = start + match[0].length;
	const { argString, label } = match.groups;

	if (label === undefined && text[end] === '{') {
		report('error', 'enricher-unbalanced', `Unbalanced {} in @${name} label.`, start, end + 1);
		return end;
	}

	const known = {
		abilities: [...context.abilityKeys],
		skills: [...context.skillKeys],
		conditions: context.conditionIds,
		damageTypes: [...context.damageTypeKeys],
		healingTypes: [...context.healingTypeKeys],
	};
	const result = parsers[name.toLowerCase()]({ parts: splitParts(argString), label }, known);
	if (result.error) report('error', 'enricher-invalid', `@${name}: ${result.error}`, start, end);

	if (name.toLowerCase() === 'choose' && result.args) {
		const reportTarget = (severity, rule, message) => report(severity, rule, message, start, end);
		for (const { uuid } of result.args.options) {
			if (uuid) checkEnricherTarget('UUID', uuid, context, reportTarget);
		}
	}

	return end;
}
