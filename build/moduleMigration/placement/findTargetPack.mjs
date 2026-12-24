import { LOCATION_RULES } from '#build/lib/validators/documentLocation.mjs';

const PACK_BY_DOCUMENT_TYPE = { JournalEntry: 'journals', RollTable: 'roll-tables' };
const PACK_BY_ACTOR_TYPE = { npc: 'monsters', vehicle: 'vehicles' };

const PACK_BY_ITEM_KIND = new Map();
for (const [packFolder, rule] of Object.entries(LOCATION_RULES)) {
	if (!rule.featureTypes) PACK_BY_ITEM_KIND.set(rule.type, packFolder);
	for (const featureType of rule.featureTypes ?? []) {
		PACK_BY_ITEM_KIND.set(`${rule.type}:${featureType}`, packFolder);
	}
}

export function findTargetPack({ documentType, document }, systemPacks) {
	let packFolder = PACK_BY_DOCUMENT_TYPE[documentType] ?? null;

	if (documentType === 'Actor') packFolder = PACK_BY_ACTOR_TYPE[document.type] ?? 'miscActors';

	if (documentType === 'Item') {
		const itemKind =
			document.type === 'feature' ? `feature:${document.system?.featureType}` : document.type;
		packFolder = PACK_BY_ITEM_KIND.get(itemKind) ?? null;
	}

	const isUsablePack =
		packFolder && !packFolder.startsWith('dnd5e-') && systemPacks.has(packFolder);
	return isUsablePack ? packFolder : null;
}
