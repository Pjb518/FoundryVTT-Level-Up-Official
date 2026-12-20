import { describeGrant } from '#validation/checks/grants/describeGrant.mjs';
import { findEmptyGrant } from '#validation/checks/grants/findEmptyGrant.mjs';
import { hasPoolWithoutFilters } from '#validation/checks/grants/hasPoolWithoutFilters.mjs';

export function checkGrantSelection(grant, grantId, grantPath) {
	const findings = [];
	const grantLabel = describeGrant(grant, grantId);

	if (hasPoolWithoutFilters(grant)) {
		findings.push({
			severity: 'error',
			rule: 'grant-pool-no-filters',
			path: `${grantPath}.config.pool.filters`,
			message: `Grant "${grantLabel}" uses pool selection with no filters, so it offers every ${grant.grantType ?? 'document'} in the system.`,
		});
	}

	const emptyGrant = findEmptyGrant(grant);
	if (emptyGrant) {
		const { collectionKey, deprecatedEntryCount } = emptyGrant;
		const entriesText = deprecatedEntryCount === 1 ? 'entry' : 'entries';
		const deprecatedHint = deprecatedEntryCount
			? ` (the deprecated top-level "${collectionKey}" list has ${deprecatedEntryCount} ${entriesText} not moved into config)`
			: '';
		findings.push({
			severity: 'error',
			rule: 'grant-empty',
			path: `${grantPath}.config.${collectionKey}`,
			message: `Grant "${grantLabel}" has no ${collectionKey} to grant${deprecatedHint}.`,
		});
	}

	return findings;
}
