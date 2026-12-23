export function isBlankDescription(description) {
	if (typeof description !== 'string') return true;
	const visibleText = description
		.replace(/<[^>]*>/g, '')
		.replace(/&nbsp;/g, ' ')
		.trim();
	return visibleText === '' && !/<(img|table|hr)\b/i.test(description);
}
