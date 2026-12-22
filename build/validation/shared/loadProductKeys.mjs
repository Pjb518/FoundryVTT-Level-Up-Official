import url from 'node:url';

import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';

export async function loadProductKeys() {
	try {
		const { products } = await import(url.pathToFileURL(projectPaths.premiumContentData).href);
		return new Set(Object.keys(products));
	} catch (error) {
		throw new Error(
			`[ERROR] - Could not load src/config/premiumContent/data.ts (Node 24+ is required): ${error.message}`,
		);
	}
}
