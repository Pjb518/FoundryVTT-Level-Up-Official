export function assignTargetFiles(placements, systemIndex) {
	const takenFiles = new Set(systemIndex.existingFiles);

	for (const placement of placements) {
		if (placement.duplicateDecision === 'existing') {
			placement.isSkipped = true;
			continue;
		}

		if (placement.duplicateDecision === 'overwrite') {
			placement.targetRelativePath = placement.duplicateMatch.relativePath;
			continue;
		}

		const folderPath = [placement.packFolder, ...placement.directoryParts].join('/');
		let candidatePath = `${folderPath}/${placement.fileName}.json`;
		for (let suffix = 2; takenFiles.has(candidatePath.toLowerCase()); suffix += 1) {
			candidatePath = `${folderPath}/${placement.fileName}-${suffix}.json`;
		}

		takenFiles.add(candidatePath.toLowerCase());
		placement.targetRelativePath = candidatePath;
	}
}
