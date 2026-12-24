import { formatObjectKey } from '#moduleMigration/objectLiteral/formatObjectKey.mjs';
import { isPlainObject } from '#moduleMigration/shared/isPlainObject.mjs';

export function formatLiteral(value) {
	if (isPlainObject(value) && Array.isArray(value.configReference)) {
		return value.configReference.at(-1);
	}

	if (typeof value === 'string')
		return `'${value.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
	if (Array.isArray(value)) return `[${value.map(formatLiteral).join(', ')}]`;
	if (!isPlainObject(value)) return String(value);

	const entries = Object.entries(value);
	if (entries.length === 0) return '{}';

	const lines = entries.map(([key, child]) => {
		const childText = formatLiteral(child).replaceAll('\n', '\n\t');
		return `\t${formatObjectKey(key, false)}: ${childText},`;
	});
	return `{\n${lines.join('\n')}\n}`;
}
