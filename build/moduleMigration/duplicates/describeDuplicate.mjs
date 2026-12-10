const toPlainText = (html) =>
	String(html ?? '')
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

export function describeDuplicate({ placement, matches }) {
	const moduleDocument = placement.moduleDocument.document;
	const moduleDescription = toPlainText(moduleDocument.system?.description);
	const lines = [
		`"${moduleDocument.name}" (${moduleDocument.type}) from the module matches ${matches.length} system document(s):`,
		`  module:  ${placement.moduleDocument.moduleUuid}`,
		`           source "${moduleDocument.system?.source ?? ''}", ${moduleDescription.slice(0, 100)}`,
	];

	matches.forEach((match, index) => {
		const systemDescription = toPlainText(match.document.system?.description);
		const sameDescription = systemDescription === moduleDescription;
		lines.push(`  [${index + 1}] packs/${match.relativePath}`);
		lines.push(
			`           source "${match.document.system?.source ?? ''}", ${sameDescription ? 'same description' : systemDescription.slice(0, 100)}`,
		);
	});

	return lines.join('\n');
}
