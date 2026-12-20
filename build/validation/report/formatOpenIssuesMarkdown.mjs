import { groupByKey } from '#validation/report/groupByKey.mjs';

function describeCount(count, noun) {
	return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

function shortenFile(file, pack) {
	return file.replace(`packs/${pack}/`, '').replace(/\.json$/, '');
}

function formatFindingLine(finding) {
	const location = finding.path ? `\`${finding.path}\`: ` : '';
	return `\t\t- ${location}${finding.message}`;
}

function formatRule(rule, ruleFindings, pack) {
	const severity = ruleFindings[0].severity === 'error' ? 'error' : 'warning';
	const fileGroups = groupByKey(ruleFindings, (finding) => finding.file);
	const lines = [
		`- **${rule}**: ${describeCount(ruleFindings.length, severity)} in ${describeCount(fileGroups.length, 'file')}`,
	];
	for (const [file, fileFindings] of fileGroups) {
		lines.push(`\t- ${shortenFile(file, pack)}`);
		lines.push(...fileFindings.map(formatFindingLine));
	}
	return lines;
}

export function formatOpenIssuesMarkdown(findings) {
	const openFindings = findings.filter((finding) => finding.severity !== 'fixed');
	const lines = [
		'# Open validation issues',
		'',
		`${describeCount(openFindings.length, 'issue')}, by pack then type, smallest to largest.`,
	];

	for (const [pack, packFindings] of groupByKey(openFindings, (finding) => finding.pack)) {
		lines.push('', `## ${pack} (${packFindings.length})`, '');
		for (const [rule, ruleFindings] of groupByKey(packFindings, (finding) => finding.rule)) {
			lines.push(...formatRule(rule, ruleFindings, pack));
		}
	}

	return `${lines.join('\n')}\n`;
}
