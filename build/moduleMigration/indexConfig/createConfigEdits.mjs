import { configObjectFiles } from '#moduleMigration/indexConfig/configObjectFiles.mjs';
import { formatLiteral } from '#moduleMigration/indexConfig/formatLiteral.mjs';
import { isPlainObject } from '#moduleMigration/shared/isPlainObject.mjs';
import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';

const TABLE_NAME_PATTERN = /^[A-Z][A-Z0-9_]+$/;

export function createConfigEdits(assignments) {
	const edits = [];
	const manualChanges = [];

	const addAssignment = (keyPath, value) => {
		const [constName, ...innerPath] = keyPath;
		const file = configObjectFiles[constName];
		const key = innerPath.at(-1);
		const objectPath = innerPath.slice(0, -1);

		if (keyPath.length === 1 && TABLE_NAME_PATTERN.test(constName) && isPlainObject(value)) {
			edits.push({
				kind: 'table',
				file: projectPaths.classesConfig,
				constName,
				valueText: formatLiteral(value),
			});
			return;
		}

		if (!file || innerPath.length === 0) {
			manualChanges.push({ path: keyPath.join('.'), value });
			return;
		}

		if (constName === 'casterProgression' && isPlainObject(value)) {
			edits.push({
				kind: 'entry',
				file,
				constName,
				objectPath,
				key,
				valueText: formatLiteral(value),
			});
			return;
		}

		if (typeof value === 'string') {
			const isTranslationKey = /^A5E\.[\w.]+$/.test(value);
			edits.push({
				kind: 'entry',
				file,
				constName,
				objectPath,
				key,
				valueText: isTranslationKey ? formatLiteral(value) : null,
				translationLabel: isTranslationKey ? null : value,
			});
			return;
		}

		if (isPlainObject(value)) {
			edits.push({ kind: 'entry', file, constName, objectPath, key, valueText: '{}' });
			for (const [childKey, childValue] of Object.entries(value)) {
				addAssignment([...keyPath, childKey], childValue);
			}
			return;
		}

		manualChanges.push({ path: keyPath.join('.'), value });
	};

	for (const { path: keyPath, value } of assignments) addAssignment(keyPath, value);
	return { edits, manualChanges };
}
