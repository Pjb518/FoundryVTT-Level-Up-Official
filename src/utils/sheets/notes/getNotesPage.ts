/** Lists the short fields of a Character's details, by key, with their labels. */
const DETAIL_FIELDS = {
	age: 'A5E.details.age',
	eyeColor: 'A5E.details.eyeColor',
	hairColor: 'A5E.details.hairColor',
	skinColor: 'A5E.details.skinColor',
	height: 'A5E.details.height',
	weight: 'A5E.details.weight',
	gender: 'A5E.details.gender',
};

/** Lists the page's sections in order, with the texts each holds. */
const NOTE_SECTIONS: NoteSection[] = [
	{ id: 'notes', texts: ['notes'] },
	{ id: 'personality', texts: ['bonds', 'ideals', 'flaws', 'goals'] },
	{ id: 'looks', texts: ['appearance'] },
	{ id: 'bio', texts: ['bio'] },
	{ id: 'gm', texts: ['gmNotes'] },
];

const NPC_NOTE_SECTIONS: NoteSection[] = [
	{ id: 'biography', texts: ['bio'] },
	{ id: 'gm', texts: ['privateNotes'] },
	{ id: 'notes', texts: ['notes'] },
];

/**
 * Says whether a section is for GMs only.
 *
 * A Character's backstory isn't, unlike an NPC's biography.
 */
function isGmSection(id: string): boolean {
	return id === 'gm' || id === 'biography';
}

/** Tells whether a text shows nothing, as the editor leaves behind empty paragraphs. */
function isBlank(html: string): boolean {
	if (/<(img|hr|table|iframe|video|audio)\b/i.test(html)) return false;

	return !html.replace(/<[^>]*>|&nbsp;/g, '').trim();
}

/** Tells whether a text shows anything to this user, as viewers don't get secrets. */
function isWritten(text: unknown, viewer: boolean): boolean {
	const html = String(text ?? '');
	return !isBlank(viewer ? parseWithoutSecrets(html).innerHTML : html);
}

/**
 * Lists the sections to show, each with only the texts to show in it.
 *
 * Empty Personality boxes and NPC sections only show while editing. Viewers get nothing empty.
 * GM sections are listed for GMs only, which includes assistant GMs.
 */
function getNoteSections(
	details: Record<string, unknown>,
	{ editing, viewer, gm, npc }: { editing: boolean; viewer: boolean; gm: boolean; npc: boolean },
): NoteSection[] {
	return (npc ? NPC_NOTE_SECTIONS : NOTE_SECTIONS).flatMap<NoteSection>(({ id, texts }) => {
		if (isGmSection(id) && !gm) return [];

		const written = texts.filter((key) => isWritten(details[key], viewer));
		if (npc) return editing || written.length ? [{ id, texts }] : [];

		if (id === 'personality') {
			const boxes = editing ? texts : written;
			return boxes.length ? [{ id, texts: boxes }] : [];
		}

		if (!viewer) return [{ id, texts }];

		const hasFields = id === 'looks' && Object.keys(DETAIL_FIELDS).some((key) => details[key]);
		return written.length || hasFields ? [{ id, texts: written }] : [];
	});
}

function getTextName(field: NoteText, npc: boolean): string {
	if (field === 'privateNotes') return _loc('A5E.notesPage.texts.gmNotes');
	if (field === 'bio' && npc) return _loc('A5E.notesPage.sections.biography');
	if (field === 'notes') return _loc('A5E.tabs.notes');
	if (field === 'appearance') return _loc('A5E.details.appearance');
	if (field === 'bio') return _loc('A5E.details.backstory');
	return _loc(`A5E.notesPage.texts.${field}`);
}

/** Marks the blocks of a text that folded headings hide, given each block's heading level or 0. */
function getHiddenBlocks(levels: number[], folded: boolean[]): boolean[] {
	let under = 0;

	return levels.map((level, index) => {
		if (under && (!level || level > under)) return true;

		under = level && folded[index] ? level : 0;
		return false;
	});
}

function canRollHeightAndWeight(
	details: { height?: string; weight?: string },
	formulas: { height: string; weight: string },
	editing: boolean,
): boolean {
	return editing && !details.height && !details.weight && !!formulas.height && !!formulas.weight;
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function parseWithoutSecrets(html: string): HTMLElement {
	const { body } = new DOMParser().parseFromString(html, 'text/html');
	for (const secret of body.querySelectorAll('section.secret:not(.revealed)')) secret.remove();

	return body;
}

// ----------------------------------------------
// Types
// ----------------------------------------------
type NoteText =
	| 'notes'
	| 'bonds'
	| 'ideals'
	| 'flaws'
	| 'goals'
	| 'appearance'
	| 'bio'
	| 'gmNotes'
	| 'privateNotes';

interface NoteSection {
	id: 'notes' | 'personality' | 'looks' | 'bio' | 'biography' | 'gm';
	texts: NoteText[];
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export {
	canRollHeightAndWeight,
	DETAIL_FIELDS,
	getHiddenBlocks,
	getNoteSections,
	getTextName,
	isBlank,
	isWritten,
	isGmSection,
	parseWithoutSecrets,
};
export type { NoteSection, NoteText };
