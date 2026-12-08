import { checkUuid } from './descriptionEnrichers.mjs';

/**
 * Checks that grants pointing at other documents (feature, item, maneuver and spell grants) point
 * at documents that exist, and that feature/maneuver/spell grants point at the right item type.
 * Grants on items embedded in actors are checked too.
 *
 * Exported check signature: (doc, ctx) => Finding[]
 */

// Grant collections that hold document references, and the item type each must point at
// (null = any item).
const COLLECTIONS = {
	features: 'feature',
	items: null,
	maneuvers: 'maneuver',
	spells: 'spell',
};

const entriesOf = (collection) =>
	['base', 'options'].flatMap((list) =>
		Array.isArray(collection?.[list]) ? collection[list].map((entry, i) => ({ list, i, entry })) : [],
	);

// Only `config.<collection>` is used by the system; the top-level `<collection>` copy is deprecated
// (see src/dataModels/item/Grants/FeatureGrant.ts) and only read by old migrations.
function* grantTargets(grant, grantPath) {
	for (const [key, expectedType] of Object.entries(COLLECTIONS)) {
		for (const { list, i, entry } of entriesOf(grant?.config?.[key])) {
			const isObject = entry && typeof entry === 'object';
			yield {
				value: isObject ? entry.uuid : entry,
				path: `${grantPath}.config.${key}.${list}[${i}]${isObject ? '.uuid' : ''}`,
				expectedType,
			};
		}
	}
}

// Grant type -> the config collection holding its targets.
const COLLECTION_FOR_GRANT_TYPE = {
	feature: 'features',
	item: 'items',
	maneuver: 'maneuvers',
	spell: 'spells',
};

// A limited (non-pool) document grant with no entries in its config list grants nothing. Pool
// grants pick from config.pool.filters and ignore the lists, so they are checked separately.
function emptyGrant(grant) {
	const key = COLLECTION_FOR_GRANT_TYPE[grant?.grantType];
	if (!key || grant?.config?.selectionType === 'pool') return null;
	if (entriesOf(grant?.config?.[key]).length) return null;
	return { key, deprecatedCount: entriesOf(grant?.[key]).length };
}

// A pool filter narrows the pool only if it has at least one inclusive or exclusive value.
const hasActiveFilter = (filters) =>
	Object.values(filters ?? {}).some(
		(f) => (f?.inclusive?.length ?? 0) > 0 || (f?.exclusive?.length ?? 0) > 0,
	);

function checkGrants(grants, basePath, ctx, findings) {
	if (!grants || typeof grants !== 'object') return;

	for (const [grantId, grant] of Object.entries(grants)) {
		const grantPath = `${basePath}.${grantId}`;
		const label = grant?.label || grant?.name || grantId;

		if (grant?.config?.selectionType === 'pool' && !hasActiveFilter(grant.config.pool?.filters)) {
			findings.push({
				severity: 'error',
				rule: 'grant-pool-no-filters',
				path: `${grantPath}.config.pool.filters`,
				message: `Grant "${label}" uses pool selection with no filters, so it offers every ${grant.grantType ?? 'document'} in the system.`,
				snippet: '',
			});
		}

		const empty = emptyGrant(grant);
		if (empty) {
			const hint = empty.deprecatedCount
				? ` (the deprecated top-level "${empty.key}" list has ${empty.deprecatedCount} ${empty.deprecatedCount === 1 ? 'entry' : 'entries'} not moved into config)`
				: '';
			findings.push({
				severity: 'error',
				rule: 'grant-empty',
				path: `${grantPath}.config.${empty.key}`,
				message: `Grant "${label}" has no ${empty.key} to grant${hint}.`,
				snippet: '',
			});
		}

		for (const { value, path, expectedType } of grantTargets(grant, grantPath)) {
			const add = (severity, rule, message) =>
				findings.push({ severity, rule, path, message, snippet: `${label}: ${String(value)}` });

			if (typeof value !== 'string' || value === '') {
				add('error', 'grant-uuid-empty', `Grant "${label}" has an entry with no uuid.`);
				continue;
			}

			if (value === '[object Object]') {
				add('error', 'grant-uuid-malformed', `Grant "${label}" has the text "[object Object]" instead of a uuid.`);
				continue;
			}

			const results = checkUuid(value, ctx);
			for (const f of results) add(f.severity, `grant-${f.rule}`, `Grant "${label}": ${f.message}`);

			const target = results.target?.doc;
			if (target && expectedType && target.type !== expectedType) {
				add(
					'error',
					'grant-target-type',
					`Grant "${label}" expects a ${expectedType} but points at ${target.type} "${target.name}".`,
				);
			}
		}
	}
}

export default function grants(doc, ctx) {
	const findings = [];

	checkGrants(doc?.system?.grants, 'system.grants', ctx, findings);

	if (Array.isArray(doc?.items)) {
		doc.items.forEach((item, i) => {
			checkGrants(item?.system?.grants, `items[${i}].system.grants`, ctx, findings);
		});
	}

	return findings;
}
