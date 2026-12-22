import { listDescriptionFields } from '#validation/checks/descriptions/listDescriptionFields.mjs';
import { fixSpellLinkLabels } from '#validation/checks/spells/fixSpellLinkLabels.mjs';
import { removeSpellLinkItalics } from '#validation/checks/spells/removeSpellLinkItalics.mjs';

export function checkSpellLinks(doc, context) {
	const findings = [];

	for (const { owner, key, path, text } of [...listDescriptionFields(doc)]) {
		if (!text.includes('a5e-spells')) continue;
		const report = (severity, rule, message, snippet) => {
			findings.push({ severity, rule, path, message, snippet });
		};
		const fixedText = removeSpellLinkItalics(fixSpellLinkLabels(text, context, report), report);
		if (fixedText !== text) owner[key] = fixedText;
	}

	return findings;
}
