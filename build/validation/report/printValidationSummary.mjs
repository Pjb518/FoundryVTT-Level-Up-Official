function describeRuleCounts(counts) {
	return [
		counts.error && `${counts.error} error(s)`,
		counts.warn && `${counts.warn} warning(s)`,
		counts.fixed && `${counts.fixed} fixed`,
	]
		.filter(Boolean)
		.join(', ');
}

export function printValidationSummary(report, reportPath) {
	const { summary, skipFlags } = report;
	console.log('\n[INFO] - Validation summary');
	console.log(`[INFO] -   Files scanned:      ${summary.filesScanned}`);
	if (summary.skippedPacks.length) {
		const skippedText = summary.skippedPacks
			.map((pack) => `${pack} (${skipFlags[pack]})`)
			.join(', ');
		console.log(`[INFO] -   Skipped packs:      ${skippedText}`);
	}
	for (const [skipFlag, count] of Object.entries(summary.suppressed)) {
		if (count) console.log(`[INFO] -   Suppressed:         ${count} id finding(s) (${skipFlag})`);
	}
	console.log(`[INFO] -   Enrichers checked:  ${summary.enrichersChecked}`);
	console.log(`[INFO] -   Formulas checked:   ${summary.formulasChecked}`);
	console.log(`[INFO] -   Resource slugs:     ${summary.resourceSlugs} (listed in the report)`);
	console.log(`[INFO] -   Errors:             ${summary.errors}`);
	console.log(`[INFO] -   Warnings:           ${summary.warnings}`);
	const fixedVerb = report.isDryRun ? 'Fixable' : 'Fixed';
	console.log(
		`[INFO] -   ${`${fixedVerb}:`.padEnd(20)}${summary.fixed} in ${summary.fixedFiles} file(s)`,
	);
	for (const [rule, counts] of Object.entries(summary.byRule)) {
		console.log(`[INFO] -     ${rule.padEnd(30)} ${describeRuleCounts(counts)}`);
	}
	console.log(`[INFO] - Report written to ${reportPath}`);
}
