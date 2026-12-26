/**
 * Remembers which skills a player has opened to show their specialties.
 *
 * It is kept in the player's browser, as opening a skill is never written to the actor.
 */
function isSkillOpen(actorUuid: string, skillKey: string): boolean {
	return load(actorUuid).includes(skillKey);
}

function toggleSkillOpen(actorUuid: string, skillKey: string): void {
	const open = load(actorUuid);
	const next = open.includes(skillKey)
		? open.filter((key) => key !== skillKey)
		: [...open, skillKey];

	openSkills[actorUuid] = next;
	localStorage.setItem(getStorageKey(actorUuid), JSON.stringify(next));
}

function getStorageKey(actorUuid: string): string {
	return `a5e.openSkills.${game.user?.id}.${actorUuid}`;
}

function load(actorUuid: string): string[] {
	if (openSkills[actorUuid]) return openSkills[actorUuid];

	try {
		const stored: unknown = JSON.parse(localStorage.getItem(getStorageKey(actorUuid)) ?? '[]');
		return Array.isArray(stored) ? stored : [];
	} catch {
		return [];
	}
}

/** Holds what changed this session, the rest is read from the browser. */
const openSkills: Record<string, string[]> = $state({});

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { isSkillOpen, toggleSkillOpen };
