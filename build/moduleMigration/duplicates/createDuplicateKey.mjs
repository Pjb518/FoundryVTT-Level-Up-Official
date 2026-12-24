export function createDuplicateKey(packFolder, document) {
	const normalizedName = String(document?.name ?? '')
		.trim()
		.toLowerCase();
	return `${packFolder}|${document?.type ?? ''}|${normalizedName}`;
}
