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
 * Creates the element of a link that rolls, with the die icon before its label.
 */
function createRollElement(label: string, args: Record<string, string | undefined>) {
	const span = createEnricherElement('roll', args);
	span.innerHTML = `<i class="icon fa-solid fa-dice-d20"></i>${foundry.utils.escapeHTML(label)}`;

	return span;
}

/**
 * Creates a link that rolls.
 *
 * Its DC is computed here, but only shown per viewer by `showDC`.
 */
async function createRollEnricher(
	args: Record<string, string>,
	options: TextEditor.EnrichmentOptions | undefined,
	label: string,
) {
	const { dc: written, ...rest } = args;
	const dc = written ? await computeDC(written, getOwner(options)) : null;

	const span = createRollElement(label, { ...rest, dc: dc === null ? undefined : String(dc) });

	// Names a DC that has no owner to give it a number
	if (dc === null && Object.hasOwn(DC_NAMES, written ?? '')) {
		span.querySelector('i')?.after(createDCTag(_loc(DC_NAMES[written])));
	}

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

	// Listens first, so that a failure below leaves the link clickable
	element.addEventListener(
		'click',
		(event) => {
			event.stopPropagation();
			definition.click?.(link, event);
		},
		{ signal },
	);

	definition.onShow?.(link);
	addShareButton(element, link, signal);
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
 * Stores on a link where its text is from, for when it is shown or clicked later.
 */
function setEnricherOwner(link: HTMLElement, options?: TextEditor.EnrichmentOptions) {
	const { item, actor } = getOwner(options);
	const uuid = (item ?? actor)?.uuid;
	if (uuid) link.dataset.ownerUuid = uuid;

	const documentUuid = (options?.relativeTo as any)?.uuid;
	if (documentUuid) link.dataset.documentUuid = documentUuid;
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
 */
function getRollers(link: HTMLElement, canSheetActorRoll?: (actor: any) => boolean): Creature[] {
	const rollers = findRollers(link, canSheetActorRoll);
	if (!rollers.length) ui.notifications?.error(_loc('A5E.enrichers.noRoller'));

	return rollers;
}

/**
 * Lists the actors a clicked link applies to, for links that can work without one.
 *
 * Pass `canSheetActorRoll` for enrichers that are about the actor whose sheet they are on.
 */
function findRollers(link: HTMLElement, canSheetActorRoll?: (actor: any) => boolean): Creature[] {
	if (canSheetActorRoll) {
		const { actor } = getSheetOwner(link);
		if (actor?.isOwner && canSheetActorRoll(actor)) return [actor];
	}

	const selected = prepareSelectedTokenActors().filter(Boolean) as unknown as Creature[];
	if (selected.length) return selected;

	const character = game.user?.character as unknown as Creature | null | undefined;
	return character ? [character] : [];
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

	// Keeps the dialog from revealing what the link hides
	if (link.dataset.dc && !canSeeDC(link)) rollOptions.hideDC = true;

	if (keys.Shift || keys.Control) rollOptions.rollMode = fromKeys.rollMode;
	if (keys.Alt) rollOptions.skipRollDialog = fromKeys.skipRollDialog;

	return rollOptions;
}

/**
 * Adds the DC to a shown link, as stored HTML must not hold the view of whoever rendered it.
 */
function showDC(link: HTMLElement) {
	const { dc } = link.dataset;
	if (!dc) return;

	link.querySelector('.a5e-enricher__dc')?.remove();
	if (canSeeDC(link)) link.querySelector('i')?.after(createDCTag(`DC ${dc}`));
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
		get damageTypes() {
			return Object.keys(CONFIG.A5E.damageTypes);
		},
		get healingTypes() {
			return Object.keys(CONFIG.A5E.healingTypes);
		},
	};
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------

const DC_NAMES: Record<string, string> = {
	maneuver: 'A5E.maneuvers.dc',
	spell: 'A5E.spells.dc',
};

/**
 * Adds a button that posts a link to chat, for viewers who may share it.
 */
function addShareButton(element: HTMLElement, link: HTMLElement, signal: AbortSignal) {
	element.querySelector('.a5e-enricher__share')?.remove();
	if (!canShare(link)) return;

	const button = element.ownerDocument.createElement('a');
	button.classList.add('a5e-enricher__share');
	button.dataset.tooltip = _loc('A5E.enrichers.share');
	button.setAttribute('aria-label', _loc('A5E.enrichers.share'));
	button.innerHTML = '<i class="fa-solid fa-comment"></i>';
	button.addEventListener(
		'click',
		(event) => {
			event.preventDefault();
			// Keeps the link itself from being clicked
			event.stopPropagation();
			shareEnricher(element, link);
		},
		{ signal },
	);

	element.append(button);
}

/**
 * Lets the Narrator and the document's owners share links that are not in chat already.
 */
function canShare(link: HTMLElement) {
	if (link.closest('[data-message-id]')) return false;
	if (game.user?.isGM) return true;

	return Boolean(findSourceDocument(link)?.isOwner);
}

async function shareEnricher(element: HTMLElement, link: HTMLElement) {
	const { item, actor } = await getEnricherOwner(link);

	await postEnricherMessage(actor, {
		content: `<p>${getSharedHTML(element, link, item ?? actor)}</p>`,
	});
}

/**
 * Copies a shown link without what was added for the current viewer.
 */
function getSharedHTML(element: HTMLElement, link: HTMLElement, owner: any) {
	const wrapper = element.cloneNode(false) as HTMLElement;
	const copy = link.cloneNode(true) as HTMLElement;

	// Keeps the name of a DC that has no number, as it is not per viewer
	if (copy.dataset.dc) copy.querySelector('.a5e-enricher__dc')?.remove();

	// Stores what was found through the sheet, which chat doesn't have
	const documentUuid = findSourceDocument(link)?.uuid;
	if (owner) copy.dataset.ownerUuid ??= owner.uuid;
	if (documentUuid) copy.dataset.documentUuid ??= documentUuid;

	wrapper.append(copy);
	return wrapper.outerHTML;
}

/**
 * Finds the owner of the sheet holding an element, which chat cards and journals don't have.
 */
function getSheetOwner(element: HTMLElement): Owner {
	return getDocumentOwner(getSheetDocument(element));
}

/**
 * Finds the document holding the text of a link without loading anything.
 */
function findSourceDocument(link: HTMLElement): any {
	const uuid = link.dataset.documentUuid ?? link.dataset.ownerUuid;
	// Returns null for items on compendium actors, which the sheet still holds
	const found = uuid ? fromUuidSync(uuid as any, { strict: false }) : null;

	return found ?? getSheetDocument(link);
}

function getSheetDocument(element: HTMLElement): any {
	const id = element.closest('.application')?.id;
	const app: any = id ? foundry.applications.instances.get(id) : null;
	const isDocumentSheet = app instanceof foundry.applications.api.DocumentSheetV2;

	// Reads the item of the action sheet, which is not a document sheet
	return isDocumentSheet ? app.document : app?.item;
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

/**
 * Computes the DC of a link from its owner, or null when there is nothing to compute it from.
 */
async function computeDC(dc: string, { actor, item }: Owner): Promise<number | null> {
	// Keeps Roll from replacing the missing values of a formula with zeros
	if (!actor && dc.includes('@')) return null;

	const data: any = actor?.getRollData(item as any);
	let formula = dc;

	if (dc === 'spell') formula = actor ? String(data.spellDC ?? '') : '';
	else if (dc === 'maneuver') formula = actor ? String(data.maneuverDC ?? '') : '';

	if (!formula || !Roll.validate(formula)) return null;

	// Treats 0 as no DC
	return (await new Roll(formula, data).evaluate()).total || null;
}

/**
 * Decides whether the current viewer may see the DC of a link.
 */
function canSeeDC(link: HTMLElement): boolean {
	const { showdc } = link.dataset;
	if (game.user?.isGM || showdc === 'all') return true;
	if (showdc === 'gm') return false;

	const source = findSourceDocument(link);
	if (source) return Boolean(source.isOwner);

	// Falls back to the chat message, such as for links typed into chat
	const messageId = link.closest<HTMLElement>('[data-message-id]')?.dataset.messageId;

	return Boolean(messageId && game.messages?.get(messageId)?.isOwner);
}

function createDCTag(text: string) {
	const tag = document.createElement('span');
	tag.classList.add('a5e-enricher__dc');
	tag.textContent = text;

	return tag;
}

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
	createRollElement,
	createRollEnricher,
	findRollers,
	getEnricherOwner,
	getKnownValues,
	getOwner,
	getRollers,
	getRollOptions,
	postEnricherMessage,
	setEnricherOwner,
	showDC,
};
