import fs from 'node:fs';

export function writeFixedDocuments(findings, documentsByPack, { isDryRun }) {
	const fixedFiles = new Set(
		findings.filter((finding) => finding.severity === 'fixed').map((finding) => finding.file),
	);
	if (isDryRun) return [...fixedFiles].sort();

	for (const documents of documentsByPack.values()) {
		for (const { file, filePath, doc } of documents) {
			if (!fixedFiles.has(file)) continue;
			fs.writeFileSync(filePath, `${JSON.stringify(doc, null, '\t')}\n`, { encoding: 'utf-8' });
		}
	}

	return [...fixedFiles].sort();
}
