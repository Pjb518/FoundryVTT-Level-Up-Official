import { listDocumentItems } from '#validation/shared/listDocumentItems.mjs';

const genericActionName = 'Cast Spell';

export function checkCastSpellActionNames(doc) {
	const findings = [];
	for (const { item, pathPrefix } of listDocumentItems(doc)) {
		if (item?.type !== 'spell' || !item.name) continue;
		for (const [actionId, action] of Object.entries(item.system?.actions ?? {})) {
			if (action?.name !== genericActionName) continue;
			action.name = item.name;
			findings.push({
				severity: 'fixed',
				rule: 'spell-action-generic-name',
				path: `${pathPrefix}system.actions.${actionId}.name`,
				message: `Spell "${item.name}" had an action named "${genericActionName}"; renamed it to "${item.name}".`,
			});
		}
	}
	return findings;
}
