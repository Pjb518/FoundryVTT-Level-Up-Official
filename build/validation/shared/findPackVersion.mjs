// Stamps up to this version are leftovers from before the migration stamped documents
const LAST_UNSTAMPED_VERSION = 0.027;

// Finds the newest version stamped on any pack document, or 0 when the packs aren't stamped yet
export function findPackVersion(documentsByPack) {
	let newest = 0;

	for (const documents of documentsByPack.values()) {
		for (const { doc } of documents) {
			newest = Math.max(newest, doc?.system?.migrationData?.version ?? 0);
		}
	}

	return newest > LAST_UNSTAMPED_VERSION ? newest : 0;
}
