export function createFinding(finding, check, packFolder, file) {
	return {
		severity: finding.severity,
		check,
		rule: finding.rule,
		pack: packFolder,
		file,
		path: finding.path ?? '',
		message: finding.message,
		snippet: finding.snippet ?? '',
	};
}
