/** The interactions every Character starts with, and adding back the ones that are missing. */

const STANDARD_IDS = [
	'LTqX56OBfR8yXOOQ',
	'hiOLwAemTfjkqdjU',
	'mrBB6aHoawLItPHe',
	'lctpftDNP4vULPiR',
	'n1NrQ4LYAWIc1hZq',
	'5E8zslR8LlMnpzay',
	'Q5C1re55J27oUyMF',
	'd1dU5SDu0Z8tSRBn',
	'gWWPlqlSWRwVNbRK',
	'Q6fwmMroGk0aMnoR',
	'OcPK6F30k28lUZcS',
	'JzsYBHWtsPQT3dHh',
	'J8fyIvGoKtnENXnI',
	'Y5Q4qpP4IZ9sdDx1',
	'YdXD7EbjBVibT4zj',
	'HOA5RjRV4X6h0l2l',
	'L00RxOHwIuINQZ5e',
	'KiXaYpeI9bAk1BDP',
	'VbaGtPoDbMZbBCju',
	'VMq49ePIORrwEiqu',
	'05G1Mu3N7Cp5ZzHM',
	'FAwy4lWwNJpAAgrO',
	'MpEfNxp04oAlsMe0',
	'hvWV7oi2QNfdkPa4',
	'iGAfOTgrIDsAwDEd',
	'hLOL2LS93RgdIGVm',
	'Cl1lq9pGggF9IQFi',
	'5m3jcUYaWQh94tx5',
	'uvXydteIZ242VIX4',
	'C2boQIUT2kr9wUdH',
	'iP1Wprm3MLHYurJM',
	'gdcBx5igCdYJV69A',
	'mdWVb05sdqxtwkQi',
	'ZS33ajylExuqXeUj',
	'tBTGoP8j4MkUVggx',
	'kJGpsGxk0jFlDUa6',
	'I4JdDjTtPWOoTZUp',
	'dc1HUU3mHT3PlChY',
	'B5WlqQfe3WauHIsy',
	'G3AZgPRJuCzNAi8v',
	'NMl7RMJURpMuGI7T',
	'iaUwC2LW7Fw6tgHB',
	'M3kiz6eooJdcv1Cm',
	'W3YiQqFSsgVazjTf',
	'NKC3yUEICuo0uflN',
	'BVFnhGsk41LvXeVd',
	'rrMBjCBjIapcg0Zp',
];

/** Network uses favor points, so it only comes with them. */
const FAVOR_POINT_ID = '8ysPqygBCvjoMZlQ';

function getStandardUuids(showFavorPoints: boolean): string[] {
	const ids = showFavorPoints ? [...STANDARD_IDS, FAVOR_POINT_ID] : STANDARD_IDS;
	return ids.map((id) => `Compendium.a5e.a5e-interactions.Item.${id}`);
}

/**
 * Adds the standard interactions the actor doesn't have, and gives the number added.
 *
 * One is there when an interaction comes from the same compendium entry, or has its name.
 */
async function addStandardInteractions(actor: any): Promise<number> {
	const own = [...actor.items].filter((item: any) => item.type === 'interaction');
	const sources = new Set(own.map((item: any) => item._stats?.compendiumSource));
	const names = new Set(own.map((item: any) => item.name));

	const uuids = getStandardUuids(!!game.settings.get('a5e', 'showFavorPoints'));
	const docs = await Promise.all(
		uuids
			.filter((uuid) => !sources.has(uuid))
			.map(async (uuid) => ({ uuid, doc: (await fromUuid(uuid)) as any })),
	);

	const data = docs
		.filter(({ doc }) => doc && !names.has(doc.name))
		.map(({ uuid, doc }) => {
			const source = doc.toObject();
			source._stats.compendiumSource = uuid;
			return source;
		});

	if (data.length) await actor.createEmbeddedDocuments('Item', data);

	return data.length;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { addStandardInteractions, getStandardUuids };
