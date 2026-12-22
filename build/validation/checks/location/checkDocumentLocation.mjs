import { describeDocumentKind } from '#validation/checks/location/describeDocumentKind.mjs';
import { describeSameNamedFile } from '#validation/checks/location/describeSameNamedFile.mjs';
import { findHomeFolder } from '#validation/checks/location/findHomeFolder.mjs';
import { findSameNamedFiles } from '#validation/checks/location/findSameNamedFiles.mjs';
import { locationRules } from '#validation/checks/location/locationRules.mjs';

const locationExceptions = new Map([
	['04d6ewvbu98ylsxs', "Lancer's Leap Action (Lancer): a maneuver unique to the lancer class"],
]);

function describeHomeFolder(doc, context, homeFolder) {
	if (!homeFolder) return '';
	const fix = doc.type === 'feature' ? ', or its featureType is wrong.' : '.';
	const sameNamedFiles = findSameNamedFiles(doc, context, homeFolder);
	if (!sameNamedFiles.length) {
		return ` It belongs in "${homeFolder}"${fix} No file with the same name is in "${homeFolder}".`;
	}
	const fileCount = sameNamedFiles.length;
	const filesText = fileCount === 1 ? 'A file' : `${fileCount} files`;
	const verb = fileCount === 1 ? 'is' : 'are';
	const descriptions = sameNamedFiles.map((entry) => describeSameNamedFile(doc, entry)).join('; ');
	return ` It belongs in "${homeFolder}"${fix} ${filesText} with the same name ${verb} in "${homeFolder}": ${descriptions}.`;
}

export function checkDocumentLocation(doc, context) {
	const rule = locationRules[context.packFolder];
	if (!rule || !doc || locationExceptions.has(doc._id)) return [];

	const featureType = doc.system?.featureType;
	const isTypeAllowed = doc.type === rule.type;
	const isFeatureTypeAllowed =
		!rule.featureTypes || !featureType || rule.featureTypes.includes(featureType);
	if (isTypeAllowed && isFeatureTypeAllowed) return [];

	const expectedKind = rule.featureTypes
		? `${rule.featureTypes.join('/')} features`
		: `${rule.type} documents`;
	const homeFolder = findHomeFolder(doc.type, featureType);
	const kind = describeDocumentKind(doc.type, featureType);

	return [
		{
			severity: 'error',
			rule: 'location-mismatch',
			path: isTypeAllowed ? 'system.featureType' : 'type',
			message: `"${doc.name}" is ${kind}, but "${context.packFolder}" holds ${expectedKind}.${describeHomeFolder(doc, context, homeFolder)}`,
		},
	];
}
