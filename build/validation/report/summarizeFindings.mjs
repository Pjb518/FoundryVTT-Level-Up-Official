function countSeverity(findings, severity) {
	return findings.filter((finding) => finding.severity === severity).length;
}

function countByRule(findings) {
	const countsByRule = {};
	for (const finding of findings) {
		countsByRule[finding.rule] ??= { error: 0, warn: 0, fixed: 0 };
		countsByRule[finding.rule][finding.severity] += 1;
	}
	const totalOf = (counts) => counts.error + counts.warn + counts.fixed;
	return Object.fromEntries(
		Object.entries(countsByRule).sort(([, first], [, second]) => totalOf(second) - totalOf(first)),
	);
}

export function summarizeFindings(findings, { context, skippedPacks, fixedFiles }) {
	return {
		filesScanned: context.stats.filesScanned,
		skippedPacks: skippedPacks.map(({ packFolder }) => packFolder),
		suppressed: context.suppressedCounts,
		enrichersChecked: context.stats.enrichersChecked,
		formulasChecked: context.stats.formulasChecked,
		resourceSlugs: context.resourceSlugs.size,
		errors: countSeverity(findings, 'error'),
		warnings: countSeverity(findings, 'warn'),
		fixed: countSeverity(findings, 'fixed'),
		fixedFiles: fixedFiles.length,
		byRule: countByRule(findings),
	};
}
