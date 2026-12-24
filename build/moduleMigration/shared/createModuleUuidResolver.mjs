export function createModuleUuidResolver(moduleDocuments, moduleId) {
	const documentsByPackAndId = new Map(
		moduleDocuments.map((moduleDocument) => [
			`${moduleDocument.modulePackName}.${moduleDocument.document._id}`,
			moduleDocument,
		]),
	);
	const escapedModuleId = moduleId.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&');
	const uuidPattern = new RegExp(
		`^Compendium\\.${escapedModuleId}\\.([\\w-]+)\\.(?:\\w+\\.)?([A-Za-z0-9]{16})$`,
	);

	return (uuid) => {
		const match = String(uuid).match(uuidPattern);
		return match ? (documentsByPackAndId.get(`${match[1]}.${match[2]}`) ?? null) : null;
	};
}
