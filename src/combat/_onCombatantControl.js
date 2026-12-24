export default async function _onCombatantControl(event, target) {
  event.preventDefault();
  event.stopPropagation();

  const { combatantId } = target.closest("[data-combatant-id]")?.dataset ?? {};
  const combatant = this.viewed?.combatants.get(combatantId);
  if (!combatant) return;

  switch (target.dataset.action) {
    case "pingCombatant":
      return this._onPingCombatant(combatant);
    case "panToCombatant":
      return this._onPanToCombatant(combatant);
    case "rollInitiative":
      return this._onRollInitiative(combatant);
    case "toggleDefeated":
      return this._onToggleDefeatedStatus(combatant);
    case "toggleHidden":
      return this._onToggleHidden(combatant);
  }
}
