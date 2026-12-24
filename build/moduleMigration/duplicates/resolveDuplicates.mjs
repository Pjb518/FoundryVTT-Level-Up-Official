import { createInterface } from 'node:readline/promises';

import { askDuplicateDecision } from '#moduleMigration/duplicates/askDuplicateDecision.mjs';
import { findDuplicateDocuments } from '#moduleMigration/duplicates/findDuplicateDocuments.mjs';
import { MigrationError } from '#moduleMigration/shared/MigrationError.mjs';

export async function resolveDuplicates(placements, systemIndex, presetDecisions) {
	const duplicates = findDuplicateDocuments(placements, systemIndex);
	const undecided = duplicates.filter(
		({ placement }) => !presetDecisions[placement.moduleDocument.moduleUuid],
	);
	const canPrompt = Boolean(process.stdin.isTTY);

	if (undecided.length && !canPrompt) {
		throw new MigrationError(
			'Duplicates need a decision, but this terminal cannot prompt. Add them to duplicateDecisions in migration.json.',
			undecided.map(
				({ placement }) =>
					`${placement.moduleDocument.moduleUuid}  (${placement.moduleDocument.document.name})`,
			),
		);
	}

	const questionReader = undecided.length
		? createInterface({ input: process.stdin, output: process.stdout })
		: null;
	const decisions = [];

	try {
		for (const duplicate of duplicates) {
			const { moduleUuid } = duplicate.placement.moduleDocument;
			const presetDecision = presetDecisions[moduleUuid];
			const answer = presetDecision
				? { decision: presetDecision, match: duplicate.matches[0] }
				: await askDuplicateDecision(duplicate, questionReader);

			duplicate.placement.duplicateDecision = answer.decision;
			duplicate.placement.duplicateMatch = answer.match;
			decisions.push({
				moduleUuid,
				name: duplicate.placement.moduleDocument.document.name,
				decision: answer.decision,
				systemFile: `packs/${answer.match.relativePath}`,
			});
		}
	} finally {
		questionReader?.close();
	}

	return decisions;
}
