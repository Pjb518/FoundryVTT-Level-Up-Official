import url from 'node:url';

import { MigrationError } from '#moduleMigration/shared/MigrationError.mjs';
import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';

export async function loadPremiumContentData() {
	try {
		const fileUrl = `${url.pathToFileURL(projectPaths.premiumContentData).href}?time=${Date.now()}`;
		const { products, publishers, productLines } = await import(fileUrl);
		return { products, publishers, productLines };
	} catch (error) {
		throw new MigrationError(
			`Could not load src/config/premiumContent/data.ts (Node 24+ is required): ${error.message}`,
		);
	}
}
