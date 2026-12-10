export function findConstObjectOpenIndex(text, constName) {
	const match = text.match(new RegExp(`(?:const|let)\\s+${constName}\\b[^=]*=\\s*\\{`));
	return match ? match.index + match[0].length - 1 : -1;
}
