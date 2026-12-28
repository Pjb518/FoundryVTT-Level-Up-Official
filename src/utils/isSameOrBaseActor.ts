/**
 * Checks whether a change to `changed` reaches `actor`.
 *
 * Token actors also follow their base actor, which fires no hooks for them.
 */
function isSameOrBaseActor(changed: any, actor: any): boolean {
	if (!changed || !actor) return false;
	if (changed.uuid === actor.uuid) return true;

	return !!actor.isToken && changed === actor.token?.baseActor;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { isSameOrBaseActor };
