import type { EnricherDefinition, Owner } from '../A5eEnricherManager.ts';

/**
 * Creates the element of an enricher, storing its arguments for the click.
 */
function createEnricherElement(modifier: string, args: Record<string, string | undefined> = {}) {
	const span = document.createElement('span');
	span.classList.add('a5e-enricher', `a5e-enricher--${modifier}`);

	for (const [key, value] of Object.entries(args)) {
		if (value) span.dataset[key] = value;
	}

	return span;
}

function createInvalidEnricher(hint: string) {
	const span = createEnricherElement('invalid');
	span.dataset.tooltip = hint;
	span.innerHTML = 'Invalid Enricher';

	return span;
}

/**
 * Creates a link that rolls, showing its DC to those allowed to see it.
 */
async function createRollEnricher(
	args: Record<string, string>,
	options: TextEditor.EnrichmentOptions | undefined,
	label: string,
) {
	const span = createEnricherElement('roll', args);

	let dc: number | undefined;
	if (args.dc) dc = (await new Roll(args.dc, options?.rollData as any).evaluate()).total;

	const showDC = (game.user?.isGM || options?.secrets) && dc;
	const dcTag = showDC ? `<span class="a5e-enricher__dc">DC ${dc}</span>` : '';
	span.innerHTML = `<i class="icon fa-solid fa-dice-d20"></i>${dcTag}${label}`;

	return span;
}

/**
 * Listens on the link itself, so that clicks work in detached windows and stored chat cards.
 */
function activateEnricher(
	definition: EnricherDefinition,
	element: HTMLElement,
	signal: AbortSignal,
) {
	const link = element.firstElementChild as HTMLElement | null;
	if (!link || link.classList.contains('a5e-enricher--invalid')) return;

	element.addEventListener(
		'click',
		(event) => {
			event.stopPropagation();
			definition.click?.(link, event);
		},
		{ signal },
	);
}

/**
 * Finds the item and actor whose text is being enriched.
 */
function getOwner(options?: TextEditor.EnrichmentOptions): Owner {
	const document = options?.relativeTo;
	const item = document?.documentName === 'Item' ? (document as Item.OfType<'base'>) : null;
	let actor = document?.documentName === 'Actor' ? (document as Creature) : null;

	if (item?.isEmbedded) actor = item.actor as Creature;

	return { item, actor };
}

/**
 * Lists the actors a clicked link applies to, and reports when there are none.
 */
function getRollers(): Creature[] {
	const tokens = canvas?.tokens?.controlled;
	if (!tokens?.length) {
		ui.notifications?.error('No tokens selected.');
		return [];
	}

	const actors: Creature[] = [];
	for (const token of tokens) {
		if (token.actor) actors.push(token.actor as unknown as Creature);
		else ui.notifications?.error(`No actor found on given token "${token.name}"`);
	}

	return actors;
}

/**
 * Reads the roll options stored on a link.
 */
function getRollOptions(link: HTMLElement, extraOptions: OptionMap = {}): Record<string, any> {
	const validOptions = { ...UNIVERSAL_OPTIONS, ...extraOptions };
	const rollOptions: Record<string, any> = {};

	for (const [key, value] of Object.entries(link.dataset)) {
		if (!value || !(key in validOptions)) continue;

		const { name, type } = validOptions[key];
		if (type === 'number') rollOptions[name] = Number.parseInt(value, 10);
		else if (type === 'boolean') rollOptions[name] = value.toLowerCase() !== 'false';
		else rollOptions[name] = value;
	}

	return rollOptions;
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------

const UNIVERSAL_OPTIONS: OptionMap = {
	dc: { name: 'dc', type: 'number' },
	expertisedice: { name: 'expertiseDice', type: 'number' },
	rollmode: { name: 'rollMode', type: 'number' },
	situationalmods: { name: 'situationalMods', type: 'string' },
	skiprolldialog: { name: 'skipRollDialog', type: 'boolean' },
	visibilitymode: { name: 'visibilityMode', type: 'string' },
};

// ----------------------------------------------
// Types
// ----------------------------------------------

type OptionMap = Record<string, { name: string; type: 'boolean' | 'number' | 'string' }>;

// ----------------------------------------------
// Exports
// ----------------------------------------------

export {
	activateEnricher,
	createEnricherElement,
	createInvalidEnricher,
	createRollEnricher,
	getOwner,
	getRollers,
	getRollOptions,
};
