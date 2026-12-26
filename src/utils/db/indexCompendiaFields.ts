const FIELD_MAPPINGS = {
	archetype: ['system.description', 'system.class', 'system.source'],
	feature: [
		'system.actions',
		'system.asi',
		'system.description',
		'system.classes',
		'system.concentration',
		'system.experienceType',
		'system.followerType',
		'system.featClasses',
		'system.featType',
		'system.featureType',
		'system.prerequisite',
		'system.source',
		'system.synergy',
	],
	hacking: ['system.actions', 'system.description', 'system.diceCost', 'system.source'],
	interaction: ['system.actions', 'system.description', 'system.interactionType', 'system.source'],
	maneuver: [
		'system.actions',
		'system.description',
		'system.exertionCost',
		'system.concentration',
		'system.degree',
		'system.isStance',
		'system.source',
		'system.tradition',
	],
	npc: [
		'system.description',
		'system.details.cr',
		'system.details.creatureTypes',
		'system.details.elite',
		'system.details.isSquad',
		'system.details.isSwarm',
		'system.details.terrain',
		'system.traits.size',
		'system.source',
	],
	vehicle: ['system.description', 'system.details.terrain', 'system.traits.size', 'system.source'],
	spell: [
		'system.actions',
		'system.concentration',
		'system.components',
		'system.classes',
		'system.description',
		'system.level',
		'system.rare',
		'system.ritual',
		'system.schools',
		'system.source',
	],
	object: [
		'system.actions',
		'system.requiresAttunement',
		'system.bulky',
		'system.objectType',
		'system.description',
		'system.price',
		'system.quantity',
		'system.rarity',
		'system.source',
	],
	generic: ['system.source', 'system.description'],
} as const;

async function updateIndex(
	packId: string,
	type: keyof typeof FIELD_MAPPINGS,
	invalidSources: string[],
) {
	const pack = game.packs.get(packId);

	// Needs to be done to update indexed fields
	const originalIndex = await pack?.getIndex({
		// @ts-expect-error
		fields: FIELD_MAPPINGS[type],
	});

	const index = [...((originalIndex?.values() ?? []) as Iterable<any>)].filter(
		(v) => !invalidSources.includes(v.system.source),
	);

	const newIndexIds = new Set<number>();

	// Assign the index to the collection
	const restoreArt = pack.documentName === 'Actor';
	for (const i of index) {
		const x = pack.index.get(i._id);
		const indexed = x ? foundry.utils.mergeObject(x, i) : i;
		indexed.uuid = pack.getUuid(indexed._id);
		// Restore compendium art if previously assigned
		if (restoreArt) {
			const img = game.compendiumArt.get(indexed.uuid)?.actor ?? indexed.img;
			indexed.img = img;
		}
		pack.index.set(i._id, indexed);
		newIndexIds.add(i._id);
	}

	if (pack.index.size !== newIndexIds.size) {
		// Remove any old entries that were not in the new index
		for (const id of pack.index.keys()) {
			if (!newIndexIds.has(id)) {
				pack.index.delete(id);
			}
		}
	}

	pack?.initializeTree();

	// Record that the pack has been indexed
	console.log(
		`${CONST.vtt} | Constructed index of ${pack.collection} Compendium containing ${pack.index.size} entries`,
	);

	return pack.index;
}

function getMostFrequentElement(arr) {
	const freqMap = arr.reduce((acc, val) => {
		acc[val] = (acc[val] || 0) + 1;
		return acc;
	}, {});

	let maxCount = 0;
	let mostFreqItem: string;

	for (const item of Object.keys(freqMap)) {
		if (freqMap[item] > maxCount) {
			maxCount = freqMap[item];
			mostFreqItem = item;
		}
	}

	return mostFreqItem;
}

export async function indexCompendiaFields() {
	const invalidSources =
		game.settings.storage.get('world')?.getItem('a5e.disabledCompendiaSources') ?? [];

	// await Promise.all(
	game.packs.forEach((pack) => {
		const id = pack.metadata.id || pack.collection;
		if (!id) return;

		const documentType = pack.metadata.type;
		if (!documentType) return;

		const indexTypes: string[] = [...pack.index].map((idx) => idx.type).filter(Boolean);

		const indexType = getMostFrequentElement(indexTypes) as any;
		if (!indexType) return;

		if (FIELD_MAPPINGS[indexType]) updateIndex(id, indexType, invalidSources);
		else updateIndex(id, 'generic', invalidSources);
	});
	// );
}

export function collectSynergies() {
	const synergies = new Set<string>();

	for (const pack of game.packs.values()) {
		if (pack.metadata.type !== 'Item') continue;

		for (const doc of pack.index.values() as Iterable<any>) {
			if (doc.type !== 'feature') continue;
			if (doc.system?.featureType !== 'feat') continue;

			const synergy = doc.system?.synergy;
			if (synergy?.trim()) synergies.add(synergy.trim());
		}
	}

	const sorted = [...synergies].sort((a, b) => a.localeCompare(b));
	// Should not be in CONFIG
	CONFIG.A5E.synergies = Object.fromEntries(sorted.map((s) => [s, s]));
}
