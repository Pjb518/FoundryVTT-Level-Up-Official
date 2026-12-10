import { formatLiteral } from '#moduleMigration/indexConfig/formatLiteral.mjs';
import { findConstObjectOpenIndex } from '#moduleMigration/objectLiteral/findConstObjectOpenIndex.mjs';
import { findObjectLiteral } from '#moduleMigration/objectLiteral/findObjectLiteral.mjs';
import { insertObjectEntry } from '#moduleMigration/objectLiteral/insertObjectEntry.mjs';
import { MigrationError } from '#moduleMigration/shared/MigrationError.mjs';
import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';

export function addProductEntry(editedFiles, migrationSettings) {
	const insertIntoRegistry = (constName, key, value) => {
		const text = editedFiles.read(projectPaths.premiumContentData);
		const openIndex = findConstObjectOpenIndex(text, constName);
		if (openIndex === -1) throw new MigrationError(`const ${constName} not found in data.ts.`);
		const registry = findObjectLiteral(text, openIndex, []);
		editedFiles.write(
			projectPaths.premiumContentData,
			insertObjectEntry(text, registry, key, formatLiteral(value)),
		);
	};

	const { newPublisher, newProductLine, productKey, product } = migrationSettings;
	if (newPublisher) insertIntoRegistry('publishers', newPublisher.key, newPublisher.label);
	if (newProductLine) insertIntoRegistry('productLines', newProductLine.key, newProductLine.label);
	insertIntoRegistry('products', productKey, product);
}
