import path from 'node:path';
import url from 'node:url';

const rootPath = path.resolve(url.fileURLToPath(new URL('.', import.meta.url)), '../../..');

export const projectPaths = {
	root: rootPath,
	packs: path.join(rootPath, 'packs'),
	idsJson: path.join(rootPath, 'packs/ids.json'),
	systemJson: path.join(rootPath, 'public/system.json'),
	englishTranslations: path.join(rootPath, 'public/lang/en.json'),
	publicAssets: path.join(rootPath, 'public/assets'),
	moduleImports: path.join(rootPath, 'build/module-imports'),
	extractedModules: path.join(rootPath, 'build/module-imports/.extracted'),
	reports: path.join(rootPath, 'build/reports'),
	validationReport: path.join(rootPath, 'build/reports/validation-report.json'),
	validationTargets: path.join(rootPath, 'build/reports/validation-targets.json'),
	validationOpenIssues: path.join(rootPath, 'build/reports/validation-open-issues.md'),
	migrationTemplate: path.join(rootPath, 'build/moduleMigration/template/migration.template.json'),
	premiumContentData: path.join(rootPath, 'src/config/premiumContent/data.ts'),
	mainConfig: path.join(rootPath, 'src/config.ts'),
	classesConfig: path.join(rootPath, 'src/config/registerClassesConfig.ts'),
	characterClassesConfig: path.join(rootPath, 'src/config/registerCharacterClassesConfig.ts'),
};
