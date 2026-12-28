/** Builds the data of the items a new actor starts with, from `CONFIG.A5E.defaultItems`. */
async function getDefaultItems(actor: any): Promise<object[]> {
	const { driverFeatures, maneuvers } = CONFIG.A5E.defaultItems;
	const items = [...actor.items];
	const uuids: string[] = [];

	if (actor.isVehicle()) {
		const hasDriverFeature = items.some(
			(i) => i.type === 'feature' && i.system.featureType === 'driverFeature',
		);
		if (!hasDriverFeature) uuids.push(...driverFeatures);
	}

	if (actor.isCreature()) {
		const hasBasicManeuver = items.some((i) => i.type === 'maneuver' && i.system.degree === 0);
		if (!hasBasicManeuver) uuids.push(...maneuvers);
		if (!items.some((i) => i.type === 'interaction')) uuids.push(...getInteractionUuids());
	}

	return getMissingItems(actor, uuids);
}

/** Adds the default interactions the actor doesn't have, and gives the number added. */
async function restoreInteractions(actor: any): Promise<number> {
	const data = await getMissingItems(actor, getInteractionUuids());
	if (data.length) await actor.createEmbeddedDocuments('Item', data);

	return data.length;
}

function getInteractionUuids(): string[] {
	const { favorPointInteractions, interactions } = CONFIG.A5E.defaultItems;
	const showFavorPoints = game.settings.get('a5e', 'showFavorPoints');

	return showFavorPoints ? [...interactions, ...favorPointInteractions] : interactions;
}

/**
 * Loads the items the actor doesn't have.
 *
 * One is there when an item comes from the same compendium entry, or has its type and name.
 */
async function getMissingItems(actor: any, uuids: string[]): Promise<object[]> {
	const own = [...actor.items];
	const sources = new Set(own.map((item) => item._stats?.compendiumSource));
	const missing = [...new Set(uuids)].filter((uuid) => !sources.has(uuid));
	const docs = await Promise.all(missing.map(loadItem));

	return docs
		.filter((doc) => doc && !own.some((i) => i.type === doc.type && i.name === doc.name))
		.map((doc) => {
			const { _id, ...source } = doc.toObject();
			source._stats.compendiumSource = doc.uuid;
			return source;
		});
}

/** Skips a uuid that can't be loaded, so a bad config entry doesn't stop the actor's creation. */
async function loadItem(uuid: string): Promise<any> {
	try {
		const doc = await fromUuid(uuid);
		if (doc?.documentName === 'Item') return doc;
		console.warn(`A5E | Default item ${uuid} was not found.`);
	} catch (error) {
		console.error(`A5E | Default item ${uuid} could not be loaded.`, error);
	}

	return null;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getDefaultItems, restoreInteractions };
