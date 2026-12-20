const tagBySeverity = { error: '[ERROR]', warn: '[WARN]', fixed: '[FIXED]' };
const dryRunTagBySeverity = { ...tagBySeverity, fixed: '[FIXABLE]' };
const logBySeverity = { error: console.error, warn: console.warn, fixed: console.log };

function groupFindingsByPackAndFile(findings) {
	const findingsByPack = new Map();
	for (const finding of findings) {
		if (!findingsByPack.has(finding.pack)) findingsByPack.set(finding.pack, new Map());
		const findingsByFile = findingsByPack.get(finding.pack);
		if (!findingsByFile.has(finding.file)) findingsByFile.set(finding.file, []);
		findingsByFile.get(finding.file).push(finding);
	}
	return findingsByPack;
}

function describeCounts(findings) {
	const countOf = (severity) => findings.filter((finding) => finding.severity === severity).length;
	return `${countOf('error')} error(s), ${countOf('warn')} warning(s), ${countOf('fixed')} fixed`;
}

export function printFindingsByPack(findings, { isDryRun }) {
	const tags = isDryRun ? dryRunTagBySeverity : tagBySeverity;
	const findingsByPack = groupFindingsByPackAndFile(findings);

	for (const pack of [...findingsByPack.keys()].sort()) {
		const findingsByFile = findingsByPack.get(pack);
		console.log(`\n[INFO] - ${pack}: ${describeCounts([...findingsByFile.values()].flat())}`);

		for (const file of [...findingsByFile.keys()].sort()) {
			console.log(`  ${file}`);
			for (const finding of findingsByFile.get(file)) {
				const log = logBySeverity[finding.severity];
				const location = finding.path ? ` (${finding.path})` : '';
				log(`    ${tags[finding.severity]} - ${finding.rule}${location}: ${finding.message}`);
				if (finding.snippet) log(`        ${finding.snippet}`);
			}
		}
	}
}
