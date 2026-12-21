export function getStaticId(id: string) {
	if (id.length >= 16) return id.substring(0, 16);
	// Pad digit-ending ids with underscores so generic1 and generic10 stay distinct
	return id.padEnd(16, /\d$/.test(id) ? '_' : '0');
}
