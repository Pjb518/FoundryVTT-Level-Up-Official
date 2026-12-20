export function* listItemImageSlots(item, pathPrefix) {
	for (const [actionId, action] of Object.entries(item?.system?.actions ?? {})) {
		if (!action) continue;
		yield {
			owner: action,
			label: `action "${action.name || actionId}"`,
			path: `${pathPrefix}system.actions.${actionId}.img`,
		};
	}
	for (const [index, effect] of (Array.isArray(item?.effects) ? item.effects : []).entries()) {
		if (!effect) continue;
		yield {
			owner: effect,
			label: `effect "${effect.name || effect._id}"`,
			path: `${pathPrefix}effects[${index}].img`,
		};
	}
}
