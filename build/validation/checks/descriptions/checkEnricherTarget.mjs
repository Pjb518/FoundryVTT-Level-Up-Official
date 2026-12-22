import { checkUuid } from '#validation/checks/uuids/checkUuid.mjs';
import { systemId } from '#validation/checks/uuids/systemId.mjs';

function checkCompendiumTarget(target, context, report) {
	report('warn', 'compendium-deprecated', '@Compendium is deprecated, use @UUID.');
	if (!target) {
		report('error', 'uuid-empty', 'Empty @Compendium target.');
		return;
	}
	const [scope] = target.split('.');
	if (context.externalPackageIds.has(scope)) return;
	if (scope !== systemId) {
		report('warn', 'uuid-external', `Link to external package "${scope}" cannot be verified.`);
		return;
	}
	for (const finding of checkUuid(`Compendium.${target}`, context)) {
		if (finding.rule !== 'uuid-legacy-short-form') {
			report(finding.severity, finding.rule, finding.message);
		}
	}
}

function checkEmbedTarget(enricherContent, context, report) {
	const [target, ...options] = enricherContent.trim().split(/\s+/);
	for (const finding of checkUuid(target ?? '', context)) {
		report(finding.severity, finding.rule, finding.message);
	}
	const invalidOptions = options.filter((option) => !/^[A-Za-z][\w-]*=\S+$/.test(option));
	if (invalidOptions.length) {
		report(
			'error',
			'embed-options',
			`@Embed options must be key=value pairs: ${invalidOptions.join(', ')}.`,
		);
	}
}

export function checkEnricherTarget(enricherName, enricherContent, context, report) {
	if (enricherName === 'UUID') {
		if (/[[\]{}]/.test(enricherContent) || /\s/.test(enricherContent.trim())) {
			report('error', 'uuid-malformed', `Invalid characters in @UUID target "${enricherContent}".`);
			return;
		}
		for (const finding of checkUuid(enricherContent, context)) {
			report(finding.severity, finding.rule, finding.message);
		}
	} else if (enricherName === 'Compendium') {
		checkCompendiumTarget(enricherContent.trim(), context, report);
	} else if (enricherName === 'Embed') {
		checkEmbedTarget(enricherContent, context, report);
	} else if (enricherName === 'prof' && !enricherContent.trim()) {
		report('error', 'prof-empty', '@prof[] has no content.');
	}
}
