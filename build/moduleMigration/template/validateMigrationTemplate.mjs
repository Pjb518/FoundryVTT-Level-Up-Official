import { isDeepStrictEqual } from 'node:util';

import { MigrationError } from '#moduleMigration/shared/MigrationError.mjs';
import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';
import { readJsonFile } from '#moduleMigration/shared/readJsonFile.mjs';
import { isBlankValue } from '#moduleMigration/template/isBlankValue.mjs';
import { validateNewRegistryEntry } from '#moduleMigration/template/validateNewRegistryEntry.mjs';

const PRODUCT_CATEGORIES = ['premium', 'content', 'utility'];
const DUPLICATE_DECISIONS = ['existing', 'new', 'overwrite'];

export function validateMigrationTemplate(template, manifest, premiumContent) {
	const { products, publishers, productLines } = premiumContent;

	if (isDeepStrictEqual(template, readJsonFile(projectPaths.migrationTemplate))) {
		throw new MigrationError('migration.json is still the unchanged template. Fill it in first.');
	}

	const problems = [];
	const requireValue = (fieldName) => {
		if (isBlankValue(template[fieldName])) problems.push(`${fieldName} is required.`);
	};

	requireValue('productKey');
	requireValue('abbreviation');
	requireValue('category');

	if (!isBlankValue(template.productKey)) {
		if (!/^[a-z][A-Za-z0-9]*$/.test(template.productKey))
			problems.push('productKey must be camelCase.');
		if (template.productKey in products) {
			problems.push(`productKey "${template.productKey}" already exists in data.ts.`);
		}
	}

	if (!isBlankValue(template.category) && !PRODUCT_CATEGORIES.includes(template.category)) {
		problems.push(`category must be one of ${PRODUCT_CATEGORIES.join(', ')}.`);
	}

	problems.push(...validateNewRegistryEntry('newPublisher', template.newPublisher, publishers));
	problems.push(
		...validateNewRegistryEntry('newProductLine', template.newProductLine, productLines),
	);

	const publisher = template.newPublisher?.key ?? template.publisher;
	if (isBlankValue(publisher)) problems.push('publisher (or newPublisher) is required.');
	else if (!template.newPublisher && !(publisher in publishers)) {
		problems.push(`publisher "${publisher}" is not a key of publishers in data.ts.`);
	}

	const productLine = template.newProductLine?.key ?? template.productLine;
	if (isBlankValue(productLine)) problems.push('productLine (or newProductLine) is required.');
	else if (!template.newProductLine && !(productLine in productLines)) {
		problems.push(`productLine "${productLine}" is not a key of productLines in data.ts.`);
	}

	for (const [moduleUuid, decision] of Object.entries(template.duplicateDecisions ?? {})) {
		if (!DUPLICATE_DECISIONS.includes(decision)) {
			problems.push(
				`duplicateDecisions["${moduleUuid}"] must be one of ${DUPLICATE_DECISIONS.join(', ')}.`,
			);
		}
	}

	const title = isBlankValue(template.title) ? manifest.title : template.title;
	const url = isBlankValue(template.url) ? manifest.url : template.url;
	const moduleName = isBlankValue(template.moduleName) ? manifest.id : template.moduleName;
	if (isBlankValue(title)) problems.push('title is empty here and in module.json.');
	if (isBlankValue(url)) problems.push('url is empty here and in module.json.');

	if (problems.length) throw new MigrationError('migration.json is not ready.', problems);

	return {
		productKey: template.productKey,
		product: {
			abbreviation: template.abbreviation,
			affiliate: Boolean(template.isAffiliate),
			category: template.category,
			publisher,
			productLine,
			systems: ['a5e'],
			title,
			url,
			moduleName,
			moduleDeprecated: template.isModuleDeprecated !== false,
		},
		newPublisher: template.newPublisher ?? null,
		newProductLine: template.newProductLine ?? null,
		shouldIncludeAssets: template.shouldIncludeAssets === true,
		configPathOverrides: template.configPathOverrides ?? {},
		classFolderOverrides: template.classFolderOverrides ?? {},
		placementOverrides: template.placementOverrides ?? {},
		duplicateDecisions: template.duplicateDecisions ?? {},
	};
}
