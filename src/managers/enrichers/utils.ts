import { getKeyPressAsOptions } from '../../utils/view/getKeyPressAsOptions.ts';
import { prepareSelectedTokenActors } from '../../utils/view/helpers/prepareSelectedTokenActors.ts';
import type { EnricherDefinition, KnownValues, Owner } from '../A5eEnricherManager.ts';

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
	// Leaves out DCs that are not formulas, such as `spell`
	const { dc: formula, ...rest } = args;
	const hasFormula = !!formula && Roll.validate(formula);
	const span = createEnricherElement('roll', hasFormula ? args : rest);

	let dc: number | undefined;
	if (hasFormula) dc = (await new Roll(formula, options?.rollData as any).evaluate()).total;

	const showDC = (game.user?.isGM || options?.secrets) && dc;
	const dcTag = showDC ? `<span class="a5e-enricher__dc">DC ${dc}</span>` : '';
	span.innerHTML = `<i class="icon fa-solid fa-dice-d20"></i>${dcTag}${foundry.utils.escapeHTML(label)}`;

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
 * Posts a message for a link, using the current user's message mode.
 */
async function postEnricherMessage(actor: Creature | null, data: Record<string, unknown>) {
	const chatData = {
		author: game.user?.id,
		speaker: ChatMessage.getSpeaker({ actor: actor as any }),
		...data,
	};

	// @ts-expect-error
	ChatMessage.applyMode(chatData, game.settings.get('core', 'messageMode'));
	await ChatMessage.create(chatData as any);
}

/**
 * Finds the item and actor whose text is being enriched.
 */
function getOwner(options?: TextEditor.EnrichmentOptions): Owner {
	return getDocumentOwner(options?.relativeTo);
}

/**
 * Stores on a link whose text it is in, for when it is clicked later.
 */
function setEnricherOwner(link: HTMLElement, options?: TextEditor.EnrichmentOptions) {
	const { item, actor } = getOwner(options);
	const uuid = (item ?? actor)?.uuid;
	if (uuid) link.dataset.ownerUuid = uuid;
}

/**
 * Finds the owner of a clicked link, loading it if it is inside a compendium.
 */
async function getEnricherOwner(link: HTMLElement): Promise<Owner> {
	const { ownerUuid } = link.dataset;
	if (!ownerUuid) return getSheetOwner(link);

	return getDocumentOwner(await fromUuid(ownerUuid as any));
}

/**
 * Lists the actors a clicked link applies to, and reports when there are none.
 *
 * Pass `canSheetActorRoll` for enrichers that are about the actor whose sheet they are on.
 */
function getRollers(link: HTMLElement, canSheetActorRoll?: (actor: any) => boolean): Creature[] {
	if (canSheetActorRoll) {
		const { actor } = getSheetOwner(link);
		if (actor?.isOwner && canSheetActorRoll(actor)) return [actor];
	}

	const selected = prepareSelectedTokenActors().filter(Boolean) as unknown as Creature[];
	if (selected.length) return selected;

	const character = game.user?.character as unknown as Creature | null | undefined;
	if (character) return [character];

	ui.notifications?.error(_loc('A5E.enrichers.noRoller'));
	return [];
}

/**
 * Reads the roll options stored on a link, letting held keys win over them.
 */
function getRollOptions(
	link: HTMLElement,
	event: MouseEvent,
	extraOptions: OptionMap = {},
): Record<string, any> {
	const validOptions = { ...UNIVERSAL_OPTIONS, ...extraOptions };
	// Reads the event, as the key store doesn't follow detached windows
	const keys = {
		Shift: event.shiftKey,
		Control: event.ctrlKey || event.metaKey,
		Alt: event.altKey,
	};
	const fromKeys = getKeyPressAsOptions(keys);
	const rollOptions: Record<string, any> = { skipRollDialog: fromKeys.skipRollDialog };

	for (const [key, value] of Object.entries(link.dataset)) {
		if (!value || !(key in validOptions)) continue;

		const { name, type } = validOptions[key];
		if (type === 'number') rollOptions[name] = Number.parseInt(value, 10);
		else if (type === 'boolean') rollOptions[name] = value.toLowerCase() !== 'false';
		else rollOptions[name] = value;
	}

	if (keys.Shift || keys.Control) rollOptions.rollMode = fromKeys.rollMode;
	if (keys.Alt) rollOptions.skipRollDialog = fromKeys.skipRollDialog;

	return rollOptions;
}

/**
 * Lists the codes the running game accepts in an enricher.
 */
function getKnownValues(): KnownValues {
	return {
		get abilities() {
			return Object.keys(CONFIG.A5E.abilities);
		},
		get skills() {
			return Object.keys(CONFIG.A5E.skills);
		},
		get conditions() {
			return [...game.a5e.ConditionManager.conditions.keys()];
		},
	};
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------

/**
 * Finds the owner of the sheet holding an element, which chat cards and journals don't have.
 */
function getSheetOwner(element: HTMLElement): Owner {
	const id = element.closest('.application')?.id;
	const app: any = id ? foundry.applications.instances.get(id) : null;
	const isDocumentSheet = app instanceof foundry.applications.api.DocumentSheetV2;

	// Reads the item of the action sheet, which is not a document sheet
	return getDocumentOwner(isDocumentSheet ? app.document : app?.item);
}

function getDocumentOwner(document: any): Owner {
	const item =
		document?.documentName === 'Item' ? (document as unknown as Item.OfType<'base'>) : null;
	let actor = document?.documentName === 'Actor' ? (document as unknown as Creature) : null;

	if (item?.isEmbedded) actor = item.actor as Creature;

	return { item, actor };
}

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
	getEnricherOwner,
	getKnownValues,
	getOwner,
	getRollers,
	getRollOptions,
	postEnricherMessage,
	setEnricherOwner,
};
