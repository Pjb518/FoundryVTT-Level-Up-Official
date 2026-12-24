const printSection = (title, lines) => {
	if (!lines.length) return;
	console.log(`\n${title} (${lines.length})`);
	for (const line of lines) console.log(`  ${line}`);
};

export function printMigrationReport(report, reportPath) {
	console.log(
		`\n=== Module migration: ${report.module.title} → products.${report.productKey}${report.isDryRun ? ' (dry run, nothing written)' : ''} ===`,
	);

	printSection(
		'Created',
		report.createdFiles.map(({ file }) => file),
	);
	printSection(
		'Overwritten',
		report.overwrittenFiles.map(({ file }) => file),
	);
	printSection(
		'Duplicates',
		report.duplicateDecisions.map(
			({ name, decision, systemFile }) => `${decision.padEnd(9)} ${name} ↔ ${systemFile}`,
		),
	);
	printSection(
		'Ids changed to avoid a collision',
		report.reassignedIds.map(({ name, from, to }) => `${name}: ${from} → ${to}`),
	);
	console.log(
		`\nModule links and grants pointed at system compendiums: ${report.rewrittenUuidCount}`,
	);

	printSection(
		'Config edits',
		report.configEdits.map(
			(edit) =>
				`${edit.status.padEnd(14)} ${edit.target}${edit.translationKey ? ` (${edit.translationKey}: ${edit.translationStatus})` : ''}${edit.reason ? ` — ${edit.reason}` : ''}`,
		),
	);
	printSection('Config changes skipped by configPathOverrides', report.configSkippedByOverride);
	printSection(
		'MANUAL: index.js changes to port by hand',
		report.manualConfigChanges.map(
			({ path, value }) => `${path} = ${JSON.stringify(value).slice(0, 120)}`,
		),
	);
	printSection('MANUAL: index.js could not run', report.indexScriptFailures);
	printSection('MANUAL: packs of a type the tool does not migrate', report.skippedPacks);
	printSection(
		'WARNING: saved before system 1.0, so system migrations may have missed older changes',
		report.preVersionOneDocuments,
	);
	printSection(
		'WARNING: links to other modules (left unchanged)',
		report.otherModuleUuids.map(({ file, uuid }) => `${file}: ${uuid}`),
	);
	printSection(
		'Images copied',
		report.assetCopies.map(({ from, to }) => `${from} → ${to}`),
	);
	printSection(
		'WARNING: module image paths left unchanged (shouldIncludeAssets is false)',
		report.moduleAssetPathsLeftUnchanged,
	);
	printSection('Project files changed', report.changedProjectFiles);

	if (report.build) {
		const describe = (isSuccessful) => (isSuccessful ? 'ok' : 'FAILED');
		console.log(
			`\nBuild: compendia ${describe(report.build.isBuildSuccessful)}, validation ${describe(report.build.isValidationClean)}, wiki ${describe(report.build.isWikiRegenerated)}`,
		);
	}
	if (report.validation) {
		printSection(
			'Validator findings in migrated files',
			report.validation.findings.map(
				(finding) => `${finding.severity} ${finding.rule} ${finding.file}: ${finding.message}`,
			),
		);
	}

	console.log(`\nFull report: ${reportPath}`);
}
