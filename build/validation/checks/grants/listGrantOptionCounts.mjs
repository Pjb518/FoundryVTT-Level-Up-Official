import { isPlainObject } from '#moduleMigration/shared/isPlainObject.mjs';

export function* listGrantOptionCounts(grant, grantPath) {
	if (grant?.config?.selectionType === 'pool') return;

	for (const [listKey, list] of Object.entries(grant?.config ?? {})) {
		const options = isPlainObject(list) ? list.options : null;
		if (!Array.isArray(options) || options.length === 0) continue;
		const listPath = `${grantPath}.config.${listKey}`;

		if (options.every(isPlainObject)) {
			for (const [index, option] of options.entries()) {
				if (!option.candidates?.length || typeof option.count !== 'number') continue;
				yield { count: option.count, path: `${listPath}.options[${index}].count` };
			}
		} else if (typeof list.total === 'number') {
			yield { count: list.total, path: `${listPath}.total` };
		}
	}
}
