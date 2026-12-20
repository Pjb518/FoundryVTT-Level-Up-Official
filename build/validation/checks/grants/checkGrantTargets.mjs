import { describeGrant } from '#validation/checks/grants/describeGrant.mjs';
import { listGrantTargets } from '#validation/checks/grants/listGrantTargets.mjs';
import { checkUuid } from '#validation/checks/uuids/checkUuid.mjs';

export function checkGrantTargets(grant, grantId, grantPath, context) {
	const findings = [];
	const grantLabel = describeGrant(grant, grantId);

	for (const { uuid, path, expectedType } of listGrantTargets(grant, grantPath)) {
		const report = (severity, rule, message) =>
			findings.push({ severity, rule, path, message, snippet: `${grantLabel}: ${String(uuid)}` });

		if (typeof uuid !== 'string' || uuid === '') {
			report('error', 'grant-uuid-empty', `Grant "${grantLabel}" has an entry with no uuid.`);
			continue;
		}
		if (uuid === '[object Object]') {
			const message = `Grant "${grantLabel}" has the text "[object Object]" instead of a uuid.`;
			report('error', 'grant-uuid-malformed', message);
			continue;
		}

		const uuidFindings = checkUuid(uuid, context);
		for (const finding of uuidFindings) {
			report(
				finding.severity,
				`grant-${finding.rule}`,
				`Grant "${grantLabel}": ${finding.message}`,
			);
		}

		const target = uuidFindings.target?.doc;
		if (target && expectedType && target.type !== expectedType) {
			const message = `Grant "${grantLabel}" expects a ${expectedType} but points at ${target.type} "${target.name}".`;
			report('error', 'grant-target-type', message);
		}
	}

	return findings;
}
