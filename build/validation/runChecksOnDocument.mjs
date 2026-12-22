import { allChecks } from '#validation/checks/allChecks.mjs';
import { createFinding } from '#validation/createFinding.mjs';

export function runChecksOnDocument({ file, doc }, fileContext, { isSystemPack }) {
	fileContext.stats.filesScanned += 1;
	return allChecks
		.filter((check) => isSystemPack || !check.needsSystemPack)
		.flatMap((check) =>
			check
				.run(doc, fileContext)
				.map((finding) => createFinding(finding, check.name, fileContext.packFolder, file)),
		);
}
