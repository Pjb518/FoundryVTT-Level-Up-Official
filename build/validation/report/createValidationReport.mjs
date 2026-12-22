import { summarizeFindings } from '#validation/report/summarizeFindings.mjs';

export function createValidationReport(findings, { context, skippedPacks, fixedFiles, isDryRun }) {
	const sortedResourceSlugs = [...context.resourceSlugs].sort(([first], [second]) =>
		first.localeCompare(second),
	);
	return {
		generatedAt: new Date().toISOString(),
		isDryRun,
		summary: summarizeFindings(findings, { context, skippedPacks, fixedFiles }),
		skipFlags: Object.fromEntries(
			skippedPacks.map(({ packFolder, skipFlag }) => [packFolder, skipFlag]),
		),
		findings,
		fixedFiles,
		resourceSlugs: Object.fromEntries(sortedResourceSlugs),
	};
}
