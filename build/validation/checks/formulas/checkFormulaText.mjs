import { findReferenceProblem } from '#validation/checks/formulas/findReferenceProblem.mjs';
import { FormulaSyntaxError } from '#validation/checks/formulas/FormulaSyntaxError.mjs';
import { parseFormula } from '#validation/checks/formulas/parseFormula.mjs';
import { suggestReferenceFix } from '#validation/checks/formulas/suggestReferenceFix.mjs';

const referencePattern = /@\{([-.\w]+)\}|@([-.\w]+)/g;

export function checkFormulaText(formula, path, options, context) {
	const findings = [];
	const report = (rule, message) =>
		findings.push({ severity: 'error', rule, path, message, snippet: formula });

	const checkedReferences = new Set();
	for (const [, bracedReference, bareReference] of formula.matchAll(referencePattern)) {
		const reference = bracedReference ?? bareReference;
		if (checkedReferences.has(reference)) continue;
		checkedReferences.add(reference);

		const problem = findReferenceProblem(reference, context, options);
		if (problem === null) continue;
		const suggestion = suggestReferenceFix(reference, context, options);
		const suggestionText = suggestion ? ` ${suggestion}` : '';
		report(
			'formula-unknown-reference',
			`"@${reference}" doesn't exist: ${problem}.${suggestionText}`,
		);
	}

	try {
		parseFormula(formula.replace(referencePattern, '1'));
	} catch (error) {
		if (!(error instanceof FormulaSyntaxError)) throw error;
		report('formula-syntax', `Malformed formula: ${error.message}.`);
	}

	return findings;
}
