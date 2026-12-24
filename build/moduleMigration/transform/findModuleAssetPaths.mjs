import { forEachString } from '#moduleMigration/shared/forEachString.mjs';

export function findModuleAssetPaths(documents, moduleId) {
	const escapedModuleId = moduleId.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&');
	const assetPattern = new RegExp(
		`modules/${escapedModuleId}/[^"'\\s)<>]+\\.(?:webp|png|jpe?g|gif|svg|avif)`,
		'gi',
	);
	const assetPaths = new Set();

	for (const document of documents) {
		forEachString(structuredClone(document), (text) => {
			for (const [assetPath] of text.matchAll(assetPattern)) assetPaths.add(assetPath);
			return text;
		});
	}

	return [...assetPaths];
}
