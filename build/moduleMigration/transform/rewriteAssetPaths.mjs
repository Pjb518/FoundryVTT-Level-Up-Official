import { forEachString } from '#moduleMigration/shared/forEachString.mjs';

export function rewriteAssetPaths(document, assetCopies) {
	forEachString(document, (text) =>
		assetCopies.reduce(
			(updatedText, { assetPath, systemPath }) => updatedText.replaceAll(assetPath, systemPath),
			text,
		),
	);
}
