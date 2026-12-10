export function createFileName(documentName) {
	return String(documentName ?? 'unnamed')
		.trim()
		.toLowerCase()
		.replace(/[‘’]/g, "'")
		.replace(/\s+/g, '-')
		.replace(/[:?/"\\<>|*]/g, '_');
}
