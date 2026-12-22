import { checkFormulaText } from '#validation/checks/formulas/checkFormulaText.mjs';
import { listFormulaFields } from '#validation/checks/formulas/listFormulaFields.mjs';
import { listDocumentItems } from '#validation/shared/listDocumentItems.mjs';

const formulaExceptions = new Map([['5yjrhej5x8vjrfdu', 'Burning Hatred (True Revenant)']]);

function isBlank(value) {
	return value === undefined || value === null || (typeof value === 'string' && !value.trim());
}

export function checkFormulas(doc, context) {
	const findings = [];
	if (context.packType !== 'Item' && context.packType !== 'Actor') return findings;
	if (formulaExceptions.has(doc?._id)) return findings;

	for (const { item, pathPrefix } of listDocumentItems(doc)) {
		const formulaFields = listFormulaFields(item?.system, `${pathPrefix}system`);
		for (const { path, value, options = {}, isRequired, label } of formulaFields) {
			if (isBlank(value)) {
				if (isRequired) {
					findings.push({
						severity: 'error',
						rule: 'formula-empty',
						path,
						message: `The ${label} roll has no formula and no die.`,
					});
				}
				continue;
			}
			if (typeof value !== 'string') continue;

			context.stats.formulasChecked += 1;
			findings.push(...checkFormulaText(value, path, options, context));
		}
	}

	return findings;
}
