import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';
import { readJsonFile } from '#moduleMigration/shared/readJsonFile.mjs';
import { collectConditionIds } from '#validation/shared/collectConditionIds.mjs';
import { collectRollDataKeys } from '#validation/shared/collectRollDataKeys.mjs';
import { findPackVersion } from '#validation/shared/findPackVersion.mjs';
import { indexIdsJson } from '#validation/shared/indexIdsJson.mjs';
import { indexPackDocuments } from '#validation/shared/indexPackDocuments.mjs';
import { loadProductKeys } from '#validation/shared/loadProductKeys.mjs';
import { readConfigKeys } from '#validation/shared/readConfigKeys.mjs';
import { readPackInfoByFolder } from '#validation/shared/readPackInfoByFolder.mjs';

export async function createValidationContext({
	packFolders,
	documentsByPack,
	externalPackageIds,
}) {
	const idsJson = readJsonFile(projectPaths.idsJson);
	const packInfoByFolder = readPackInfoByFolder(readJsonFile(projectPaths.systemJson));
	const configClassKeys = readConfigKeys('classes', projectPaths.classesConfig);

	return {
		...collectRollDataKeys(documentsByPack, configClassKeys),
		...indexIdsJson(idsJson, packFolders),
		...indexPackDocuments(documentsByPack, idsJson),
		idsJson,
		documentsByPack,
		externalPackageIds: externalPackageIds ?? new Set(),
		packInfoByFolder,
		packInfoByName: new Map([...packInfoByFolder.values()].map((pack) => [pack.name, pack])),
		productKeys: await loadProductKeys(),
		featureTypeKeys: readConfigKeys('featureTypes'),
		abilityKeys: readConfigKeys('abilities'),
		skillKeys: readConfigKeys('skills'),
		damageTypeKeys: readConfigKeys('damageTypes'),
		healingTypeKeys: readConfigKeys('healingTypes'),
		conditionIds: collectConditionIds(documentsByPack),
		packVersion: findPackVersion(documentsByPack),
		stats: { filesScanned: 0, enrichersChecked: 0, formulasChecked: 0 },
		suppressedCounts: { SKIP_DND5E: 0 },
	};
}
