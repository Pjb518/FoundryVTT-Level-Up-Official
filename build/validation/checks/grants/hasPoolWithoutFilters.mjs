import { hasActivePoolFilter } from '#validation/checks/grants/hasActivePoolFilter.mjs';

const grantTypesWithoutPoolFilters = new Set(['skillSpecialty']);

export function hasPoolWithoutFilters(grant) {
	if (grant?.config?.selectionType !== 'pool') return false;
	if (grantTypesWithoutPoolFilters.has(grant.grantType)) return false;
	return !hasActivePoolFilter(grant.config.pool?.filters);
}
