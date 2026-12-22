import { checkGrantOptionCounts } from '#validation/checks/grants/checkGrantOptionCounts.mjs';
import { checkGrantSelection } from '#validation/checks/grants/checkGrantSelection.mjs';
import { checkGrantTargets } from '#validation/checks/grants/checkGrantTargets.mjs';
import { listDocumentItems } from '#validation/shared/listDocumentItems.mjs';

export function checkGrants(doc, context) {
	const findings = [];

	for (const { item, pathPrefix } of listDocumentItems(doc)) {
		const grants = item?.system?.grants;
		if (!grants || typeof grants !== 'object') continue;

		for (const [grantId, grant] of Object.entries(grants)) {
			const grantPath = `${pathPrefix}system.grants.${grantId}`;
			findings.push(
				...checkGrantSelection(grant, grantId, grantPath),
				...checkGrantOptionCounts(grant, grantId, grantPath),
				...checkGrantTargets(grant, grantId, grantPath, context),
			);
		}
	}

	return findings;
}
