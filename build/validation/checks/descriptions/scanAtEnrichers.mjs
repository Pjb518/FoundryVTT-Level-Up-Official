import { checkEnricherTarget } from '#validation/checks/descriptions/checkEnricherTarget.mjs';
import {
	checkSystemEnricher,
	isSystemEnricher,
} from '#validation/checks/descriptions/checkSystemEnricher.mjs';
import { findClosingBracket } from '#validation/checks/descriptions/findClosingBracket.mjs';

const knownEnrichers = new Set(['UUID', 'Compendium', 'Embed', 'prof']);

export function scanAtEnrichers(text, context, report) {
	const enricherPattern = /@([A-Za-z][A-Za-z0-9]*)\[/g;
	let match = enricherPattern.exec(text);

	for (; match !== null; match = enricherPattern.exec(text)) {
		const enricherName = match[1];
		const start = match.index;
		const openIndex = start + match[0].length - 1;
		context.stats.enrichersChecked += 1;

		if (isSystemEnricher(enricherName)) {
			enricherPattern.lastIndex = checkSystemEnricher(enricherName, text, start, context, report);
			continue;
		}

		if (!knownEnrichers.has(enricherName)) {
			const closeIndex = text.indexOf(']', openIndex);
			const end = closeIndex === -1 ? openIndex : closeIndex + 1;
			report('error', 'enricher-unknown', `Unknown enricher "@${enricherName}".`, start, end);
			continue;
		}

		const closeIndex = findClosingBracket(text, openIndex, '[', ']');
		if (closeIndex === -1) {
			const message = `Unbalanced [] in @${enricherName}.`;
			report('error', 'enricher-unbalanced', message, start, openIndex + 1);
			continue;
		}

		let end = closeIndex + 1;
		if (text[end] === '{') {
			const labelCloseIndex = findClosingBracket(text, end, '{', '}');
			if (labelCloseIndex === -1) {
				const message = `Unbalanced {} in @${enricherName} label.`;
				report('error', 'enricher-unbalanced', message, start, end + 1);
				enricherPattern.lastIndex = end + 1;
				continue;
			}
			end = labelCloseIndex + 1;
		}
		enricherPattern.lastIndex = closeIndex + 1;

		const reportEnricher = (severity, rule, message) => report(severity, rule, message, start, end);
		const enricherContent = text.slice(openIndex + 1, closeIndex);
		checkEnricherTarget(enricherName, enricherContent, context, reportEnricher);
	}
}
