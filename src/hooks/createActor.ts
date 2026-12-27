/* eslint-disable no-console */
import { addStandardInteractions } from '#utils/standardInteractions.ts';

export default function createActor(actor, options, userId) {
	if (actor.isFollower()) return;

	if (actor.isVehicle()) {
		if (!options.fromCompendium) addDriverFeatures(actor, userId);
		return;
	}

	if (!options.fromCompendium) {
		addBasicManuevers(actor, userId);
		addDefaultInteractions(actor, userId);
	}
}

async function addDriverFeatures(actor, userId: string) {
	if (game.user.id !== userId) return;

	const existing = actor.items.find(
		(i) => i.type === 'feature' && i.system.featureType === 'driverFeature',
	);
	if (existing) return;

	const uuids = [
		'Compendium.a5e.a5e-driver-features.Item.NvSdwycFbahkPBw0',
		'Compendium.a5e.a5e-driver-features.Item.yXiVdcfxYGsIyJ6F',
		'Compendium.a5e.a5e-driver-features.Item.D3O5y94DskBG2WHV',
		'Compendium.a5e.a5e-driver-features.Item.GSW0zx4uRO94GOai',
		'Compendium.a5e.a5e-driver-features.Item.aWkc8DfCDmVt0dPv',
	];

	try {
		const features = await Promise.all(
			uuids.map(async (uuid) => {
				const doc = (await fromUuid(uuid)) as any;
				doc._stats.compendiumSource = uuid;
				return doc;
			}),
		);

		await actor.createEmbeddedDocuments('Item', features);
		console.info(`Added Driver Features to ${actor.name}`);
	} catch (e) {
		console.error(e);
		console.error(`Error while adding Driver Features to ${actor.name}`);
	}
}

// TODO: V1 - Move to preCreate
async function addBasicManuevers(actor: Creature, userId: string) {
	if (!actor.isCreature()) return;
	const currentUser = game.user;
	if (currentUser.id !== userId) return;

	const existing = actor.items.find((i) => i.type === 'maneuver' && i.system.degree === 0);
	if (existing) return;

	const uuids = [
		'Compendium.a5e.a5e-maneuvers.9umrahwm68f81d7l',
		'Compendium.a5e.a5e-maneuvers.jewmp4pzrg9cdui9',
		'Compendium.a5e.a5e-maneuvers.c0bv7fsy2akld5lp',
		'Compendium.a5e.a5e-maneuvers.zzg7j7cb0vkgctwi',
		'Compendium.a5e.a5e-maneuvers.210ihnnejao46r20',
		'Compendium.a5e.a5e-maneuvers.md35qozzy2fxy2o6',
	];

	try {
		const manuevers = await Promise.all(
			uuids.map(async (uuid) => {
				const doc = await fromUuid(uuid);
				doc._stats.compendiumSource = uuid;
				return doc;
			}),
		);

		await actor.createEmbeddedDocuments('Item', manuevers);
		console.info(`Added Manuevers to ${actor.name}`);
	} catch (e) {
		console.error(e);
		console.error(`Error while adding Manuevers to ${actor.name}`);
	}
}

// TODO: V1 - Move to preCreate
async function addDefaultInteractions(actor, userId) {
	if (game.user.id !== userId) return;

	const existing = actor.items.find((i) => i.type === 'interaction');
	if (existing) return;

	try {
		await addStandardInteractions(actor);
		console.info(`Added Interactions to ${actor.name}`);
	} catch (e) {
		console.error(e);
		console.error(`Error while adding Interactions to ${actor.name}`);
	}
}
