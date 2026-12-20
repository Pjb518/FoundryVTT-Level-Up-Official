import { findLinkedSpellName } from '#validation/checks/spells/findLinkedSpellName.mjs';
import { formatSpellLinkLabel } from '#validation/checks/spells/formatSpellLinkLabel.mjs';
import { spellLinkPattern } from '#validation/checks/spells/spellLinkPattern.mjs';

export function fixSpellLinkLabels(text, context, report) {
	return text.replace(spellLinkPattern, (link, spellId, label) => {
		const fixedLabel = formatSpellLinkLabel(label, findLinkedSpellName(spellId, context));
		if (fixedLabel === label) return link;
		const fixedLink = link.replace(`{${label}}`, `{${fixedLabel}}`);
		report(
			'fixed',
			'spell-link-label-case',
			`Spell link label "${label}" changed to "${fixedLabel}".`,
			fixedLink,
		);
		return fixedLink;
	});
}
