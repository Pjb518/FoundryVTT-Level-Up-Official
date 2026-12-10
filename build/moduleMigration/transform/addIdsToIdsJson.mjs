import { insertJsonValue } from '#moduleMigration/objectLiteral/insertJsonValue.mjs';
import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';

export function addIdsToIdsJson(editedFiles, placements) {
	let idsText = editedFiles.read(projectPaths.idsJson);

	for (const placement of placements) {
		if (placement.isSkipped) continue;
		const keyPath = placement.targetRelativePath.replace(/\.json$/, '').split('/');
		idsText = insertJsonValue(idsText, keyPath, placement.documentId);
	}

	editedFiles.write(projectPaths.idsJson, idsText);
}
