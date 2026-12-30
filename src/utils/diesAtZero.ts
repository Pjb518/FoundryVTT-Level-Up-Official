/** Says whether the actor dies at 0 HP, as an NPC without death saves does. */
function diesAtZero(actor: any): boolean {
	return actor.type === 'npc' && !actor.flags?.a5e?.deathSaves;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { diesAtZero };
