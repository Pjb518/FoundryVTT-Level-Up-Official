import { isFeat } from '#validation/checks/features/isFeat.mjs';
import { listDocumentItems } from '#validation/shared/listDocumentItems.mjs';

const synergyFeatTypes = new Set(['first', 'second', 'third', 'fourth']);

function checkFeatItem(item, pathPrefix) {
	const { featType, synergy } = item.system;
	const hasSynergy = typeof synergy === 'string' && synergy.trim() !== '';

	if (synergyFeatTypes.has(featType) && !hasSynergy) {
		if (featType === 'first') {
			item.system.synergy = item.name;
			return {
				severity: 'fixed',
				rule: 'feat-synergy-missing',
				path: `${pathPrefix}system.synergy`,
				message: `First synergy feat "${item.name}" had no synergy; set it to "${item.name}".`,
			};
		}
		return {
			severity: 'error',
			rule: 'feat-synergy-missing',
			path: `${pathPrefix}system.synergy`,
			message: `Feat "${item.name}" has featType "${featType}" but no synergy.`,
		};
	}

	if (hasSynergy && !featType) {
		return {
			severity: 'error',
			rule: 'feat-type-missing',
			path: `${pathPrefix}system.featType`,
			message: `Feat "${item.name}" has synergy "${synergy}" but no featType.`,
		};
	}

	return null;
}

export function checkFeatSynergy(doc) {
	return listDocumentItems(doc)
		.filter(({ item }) => isFeat(item))
		.map(({ item, pathPrefix }) => checkFeatItem(item, pathPrefix))
		.filter(Boolean);
}
