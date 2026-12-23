import { describeGrant } from '#validation/checks/grants/describeGrant.mjs';
import { listGrantOptionCounts } from '#validation/checks/grants/listGrantOptionCounts.mjs';

const highestOptionCount = 9;

export function checkGrantOptionCounts(grant, grantId, grantPath) {
	const findings = [];
	for (const { count, path } of listGrantOptionCounts(grant, grantPath)) {
		if (count > 0 && count <= highestOptionCount) continue;
		const problem = count > highestOptionCount ? `over ${highestOptionCount}` : 'zero';
		findings.push({
			severity: 'error',
			rule: 'grant-option-count',
			path,
			message: `Grant "${describeGrant(grant, grantId)}" has options but lets the player choose ${count} (${problem}).`,
		});
	}
	return findings;
}
