export function toCamelCase(text) {
	const words = String(text ?? '')
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/['’]/g, '')
		.split(/[^A-Za-z0-9]+/)
		.filter(Boolean);

	return words
		.map((word, index) =>
			index === 0 ? word.toLowerCase() : word[0].toUpperCase() + word.slice(1).toLowerCase(),
		)
		.join('');
}
