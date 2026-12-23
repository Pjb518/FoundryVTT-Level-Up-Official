export function describeGrant(grant, grantId) {
	return grant?.label || grant?.name || grantId;
}
