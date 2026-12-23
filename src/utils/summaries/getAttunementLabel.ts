
export default function getAttunementLabel(item: Item.OfType<'object'>) {
	const { requiresAttunement, attuned, attunementHint } = item.system;

	if (!requiresAttunement) return '';
	if (attuned) return _loc('A5E.attunement.headings.attuned');
	if (!item.actor) {
		if (!attunementHint) return _loc('A5E.attunement.headings.requiredPrompt');
		return `${_loc('A5E.attunement.headings.requiredPrompt')} ${attunementHint}`;
	}

	return `${_loc('A5E.attunement.headings.requiredPrompt')} - ${_loc('A5E.attunement.not')}`;
}
