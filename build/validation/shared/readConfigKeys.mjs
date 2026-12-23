import fs from 'node:fs';
import path from 'node:path';

import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';
import { toPosixPath } from '#moduleMigration/shared/toPosixPath.mjs';

export function readConfigKeys(objectName, configPath = projectPaths.mainConfig) {
	const configText = fs.readFileSync(configPath, { encoding: 'utf-8' });
	const objectPattern = new RegExp(`const ${objectName} = \\{([\\s\\S]*?)\\r?\\n\\t?\\};`);
	const objectMatch = configText.match(objectPattern);
	if (!objectMatch) {
		const relativePath = toPosixPath(path.relative(projectPaths.root, configPath));
		throw new Error(`[ERROR] - Could not find \`const ${objectName} = {...}\` in ${relativePath}.`);
	}
	return new Set([...objectMatch[1].matchAll(/^\s*(\w+):/gm)].map((keyMatch) => keyMatch[1]));
}
