
export function prepareCreatureTypes(data: any): string[] {
  const types = data.system.details.creatureTypes.sort((a, b) =>
    a.toLowerCase().localeCompare(b.toLowerCase()),
  );

  const typeLabels = types.map((type) =>
    _loc(CONFIG.A5E.creatureTypes[type] ?? type),
  );

  if (data.system.details.isShapechanger) {
    typeLabels.push(_loc("A5E.details.creature.labels.shapechanger"));
  }

  if (data.system.details.isSquad) {
    typeLabels.push(_loc("A5E.details.creature.labels.squad"));
  }

  if (data.system.details.isSwarm) {
    typeLabels.push(_loc("A5E.details.creature.labels.swarm"));
  }

  return typeLabels;
}
