import { shouldSkipDnd5ePacks } from '#validation/shared/findSkipFlag.mjs';
import { isDnd5ePack } from '#validation/shared/isDnd5ePack.mjs';

export function checkIdRecorded(doc, context) {
	const { packFolder } = context;
	if (!doc?._id || context.recordedIdsByPack.get(packFolder)?.has(doc._id)) return [];

	const recordedUnder = context.packFoldersById.get(doc._id) ?? [];
	if (shouldSkipDnd5ePacks && recordedUnder.some(isDnd5ePack)) {
		context.suppressedCounts.SKIP_DND5E += 1;
		return [];
	}

	const recordedUnderText = recordedUnder.length
		? ` (it is filed under ${recordedUnder.map((folder) => `"${folder}"`).join(', ')})`
		: '';
	return [
		{
			severity: 'warn',
			rule: 'id-missing-from-ids-json',
			path: '_id',
			message: `Document _id "${doc._id}" is not recorded in ids.json for "${packFolder}"${recordedUnderText}.`,
		},
	];
}
