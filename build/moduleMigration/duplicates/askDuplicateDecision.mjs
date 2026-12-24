import { describeDuplicate } from '#moduleMigration/duplicates/describeDuplicate.mjs';

const DECISION_BY_ANSWER = { e: 'existing', n: 'new', o: 'overwrite' };

export async function askDuplicateDecision(duplicate, questionReader) {
	console.log(`\n${describeDuplicate(duplicate)}`);

	let decision = null;
	while (!decision) {
		const answer = await questionReader.question(
			'Use [e]xisting, import as [n]ew, or [o]verwrite? ',
		);
		decision = DECISION_BY_ANSWER[answer.trim().toLowerCase()[0]] ?? null;
	}

	if (decision === 'new' || duplicate.matches.length === 1)
		return { decision, match: duplicate.matches[0] };

	let matchIndex = Number.NaN;
	while (!(matchIndex >= 1 && matchIndex <= duplicate.matches.length)) {
		matchIndex = Number(
			await questionReader.question(`Which system document [1-${duplicate.matches.length}]? `),
		);
	}
	return { decision, match: duplicate.matches[matchIndex - 1] };
}
