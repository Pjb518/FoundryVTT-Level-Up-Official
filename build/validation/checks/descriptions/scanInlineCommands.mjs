const knownInlineCommands = new Set([
	'r',
	'roll',
	'gmr',
	'gmroll',
	'br',
	'broll',
	'blindroll',
	'sr',
	'selfroll',
	'pr',
	'publicroll',
	'check',
	'save',
	'condition',
	'ref',
	'browser',
]);

export function scanInlineCommands(text, context, report) {
	const commandPattern = /\[\[\/([A-Za-z]*)/g;
	let match = commandPattern.exec(text);

	for (; match !== null; match = commandPattern.exec(text)) {
		const commandName = match[1];
		const start = match.index;
		context.stats.enrichersChecked += 1;

		const closeIndex = text.indexOf(']]', start + 3);
		const nextOpenIndex = text.indexOf('[[', start + 2);
		const isNestedBeforeClose =
			nextOpenIndex !== -1 && nextOpenIndex < closeIndex && commandName !== 'browser';
		if (closeIndex === -1 || isNestedBeforeClose) {
			const message = `Unbalanced [[ ]] in [[/${commandName}.`;
			report('error', 'inline-unbalanced', message, start, start + match[0].length);
			continue;
		}

		if (!knownInlineCommands.has(commandName.toLowerCase())) {
			const message = `Unknown inline command "[[/${commandName}".`;
			report('error', 'inline-unknown-command', message, start, closeIndex + 2);
		}
		commandPattern.lastIndex = closeIndex + 2;
	}
}
