import { createFinding } from '#validation/createFinding.mjs';
import { runChecksOnDocument } from '#validation/runChecksOnDocument.mjs';
import { findSkipFlag } from '#validation/shared/findSkipFlag.mjs';

function checkSystemPack(packFolder, context, selectedPackFiles) {
	const findings = [];
	const packInfo = context.packInfoByFolder.get(packFolder);
	const documents = context.documentsByPack
		.get(packFolder)
		.filter(({ file }) => !selectedPackFiles || selectedPackFiles.has(file));

	if (!packInfo && !selectedPackFiles) {
		const message = `Pack directory "${packFolder}" isn't set up in system.json.`;
		const finding = { severity: 'error', rule: 'pack-not-registered', message };
		findings.push(createFinding(finding, 'packs', packFolder, `packs/${packFolder}`));
	}

	const fileContext = { ...context, packFolder, packType: packInfo?.type };
	for (const document of documents) {
		findings.push(
			...runChecksOnDocument(
				document,
				{ ...fileContext, file: document.file },
				{ isSystemPack: true },
			),
		);
	}
	return findings;
}

function checkExternalPack({ packName, packType, documents }, context) {
	const fileContext = { ...context, packFolder: packName, packType };
	return documents.flatMap((document) =>
		runChecksOnDocument(document, { ...fileContext, file: document.file }, { isSystemPack: false }),
	);
}

export function runChecks(packFolders, context, { selectedPackFiles, externalPacks }) {
	const findings = [];
	const skippedPacks = [];

	for (const packFolder of packFolders) {
		const skipFlag = findSkipFlag(packFolder, context.packInfoByFolder);
		if (skipFlag) {
			if (!selectedPackFiles) skippedPacks.push({ packFolder, skipFlag });
			continue;
		}
		findings.push(...checkSystemPack(packFolder, context, selectedPackFiles));
	}

	for (const externalPack of externalPacks)
		findings.push(...checkExternalPack(externalPack, context));

	return { findings, skippedPacks };
}
