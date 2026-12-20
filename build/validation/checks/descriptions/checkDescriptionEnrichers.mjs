import { createSnippet } from '#validation/checks/descriptions/createSnippet.mjs';
import { listDescriptionStrings } from '#validation/checks/descriptions/listDescriptionStrings.mjs';
import { scanAtEnrichers } from '#validation/checks/descriptions/scanAtEnrichers.mjs';
import { scanInlineCommands } from '#validation/checks/descriptions/scanInlineCommands.mjs';

export function checkDescriptionEnrichers(doc, context) {
	const findings = [];

	for (const [path, text] of listDescriptionStrings(doc)) {
		if (!text.includes('@') && !text.includes('[[')) continue;

		const report = (severity, rule, message, start, end) => {
			findings.push({ severity, rule, path, message, snippet: createSnippet(text, start, end) });
		};

		scanAtEnrichers(text, context, report);
		scanInlineCommands(text, context, report);
	}

	return findings;
}
