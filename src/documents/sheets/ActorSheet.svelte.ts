import * as R from 'remeda';

import { SvelteApplicationMixin } from '#lib/ApplicationMixin/SvelteApplicationMixin.svelte.ts';
import {
	type ActorSheetTempSetting,
	actorSheetTempSettings,
} from '#stores/ActorSheetTempSettingsStore.svelte.ts';
import getDocumentSourceTooltip from '#utils/getDocumentSourceTooltip.ts';
import { GenericConfigDialog } from '#view/dialogs/initializers/GenericConfigDialog.svelte.ts';
import ObjectQuantitySelector from '#view/dialogs/ObjectQuantitySelector.svelte';
import ActorSheetComponent from '#view/sheets/ActorSheet.svelte';
import LimitedSheetComponent from '#view/sheets/LimitedSheet.svelte';

export default class ActorSheet extends SvelteApplicationMixin(
	foundry.applications.sheets.ActorSheetV2,
) {
	declare public options: any;

	public tempSettings: any;

	/** Sets the component a subclass shows to those with more than limited permission. */
	static rootComponent: any = ActorSheetComponent;

	/** Sets the component a subclass shows to those with limited permission. */
	static limitedComponent: any = LimitedSheetComponent;

	protected root;

	constructor(actor: { document: any }, options: any = {}) {
		let root: any;

		if (
			[CONST.DOCUMENT_OWNERSHIP_LEVELS.NONE, CONST.DOCUMENT_OWNERSHIP_LEVELS.LIMITED].includes(
				actor.document.permission,
			)
		) {
			options.classes = ['a5e-sheet', 'a5e-sheet--actor', 'a5e-sheet--actor-limited'];
			options.position = { width: 512, height: 'auto' };
			options.window = { resizable: false };
			root = (new.target as unknown as typeof ActorSheet).limitedComponent;
		} else {
			root = (new.target as unknown as typeof ActorSheet).rootComponent;
			options.position ??= {};
			const scale = Math.max((game.settings.get('core', 'uiConfig')?.fontScale ?? 5) / 5, 1);
			options.position.width = ActorSheet.DEFAULT_OPTIONS.position.width * scale;
		}

		super(
			// @ts-expect-error
			foundry.utils.mergeObject(options, {
				document: actor.document,
			}),
		);

		this.root = root;
		// this.actor = actor.document.isToken ? actor.document.parent?.actor : actor.document;

		actorSheetTempSettings[this.actor.uuid!] ??= {} as ActorSheetTempSetting;

		this.tempSettings = actorSheetTempSettings[this.actor.uuid!];
	}

	/** ---------------------------------- */
	// Sheet Override Methods
	/** ---------------------------------- */

	/** @inheritdoc */
	static override DEFAULT_OPTIONS = {
		baseApplication: 'ActorSheet',
		classes: ['actor', 'a5e-sheet', 'a5e-sheet--actor'],
		position: { width: 795, height: 706 },
		actions: {
			openSourceLink: ActorSheet.#onSourceLinkClick,
			editImage: ActorSheet.#onEditImage,
		},
		window: { resizable: true },
	};

	// @ts-expect-error
	protected override async _prepareContext(
		options: foundry.applications.api.DocumentSheetV2.RenderOptions,
	) {
		const context = await super._prepareContext(options);
		const actor = this.actor;

		const permissions: SheetPermissions = {
			editable: this.isEditable,
			owner: actor.isOwner,
			limited: actor.limited,
			lootable: this.isLootSheet,
			observer: actor.testUserPermission(game.user, 'OBSERVER'),
		};

		return {
			...context,
			sheet: this,
			actor: this.actor,
			state: { permissions },
		};
	}

	/** ---------------------------------- */
	// Getters
	/** ---------------------------------- */
	override get title(): string {
		const title = super.title;
		return this.actor.isToken
			? `[${_loc(foundry.documents.TokenDocument.metadata.label)}] ${title}`
			: title;
	}

	protected get isLootSheet(): boolean {
		return !this.actor.isOwner && this.actor.isLootableBy(game.user);
	}

	/** ---------------------------------- */
	// Core Overrides
	/** ---------------------------------- */

	/** Writes go through sheet methods, a submit does nothing */
	protected override async _onSubmitForm(_, event: Event) {
		event.preventDefault();
	}

	/** Remove sheet wide core disable */
	protected override _toggleDisabled(): void {}

	/** @inheritdoc */
	protected override _canDragDrop(selector: string): boolean {
		return this.isLootSheet || super._canDragDrop(selector);
	}

	/** ---------------------------------- */
	// Write Helpers
	/** ---------------------------------- */

	/** Update an actor field and return its stored value */
	async updateField(path: string, value: unknown): Promise<unknown> {
		try {
			if (this.isEditable) await this.actor.update({ [path]: value });
		} catch (error) {
			ui.notifications.error(error instanceof Error ? error.message : String(error), {
				console: true,
			});
		}

		return foundry.utils.getProperty(this.actor._source, path);
	}

	/** ---------------------------------- */
	// Drop Helpers
	/** ---------------------------------- */

	/** Core reads the drop data too late for uncached compendium items and doesn't pass drop zone context */
	protected override async _onDrop(event: DragEvent): Promise<void> {
		const data = foundry.applications.ux.TextEditor.implementation.getDragEventData(event);
		await this.handleDrop(R.isPlainObject(data) ? data : {}, event);
	}

	/** Handle drop data, from the root drop target or a zone inside the sheet */
	async handleDrop(
		data: Record<string, unknown>,
		event: DragEvent,
		context: SheetDropContext = {},
	) {
		const actor = this.actor;
		// @ts-expect-error
		if (Hooks.call('dropActorSheetData', actor, this, data) === false) return;

		// Add spell book and container id to context
		// @ts-expect-error
		const target = event.target?.closest('.a5e-item, [data-row]') as HTMLElement;
		if (target) {
			context.containerId = target.dataset?.containerId;
			context.spellBookId =
				this.tempSettings?.currentSpellBook ?? this.actor?.spellBooks?.default?._id ?? undefined;
		}

		// @ts-expect-error
		const documentClass = foundry.utils.getDocumentClass(data.type);
		if (documentClass) {
			// @ts-expect-error
			const document = (await documentClass.fromDropData(data)) as foundry.abstract.Document.Any;
			await this._onDropDocument(event, document, data, context);
		}
	}

	/** @inheritdoc */
	// @ts-expect-error
	override async _onDropDocument(
		event: DragEvent,
		document: foundry.abstract.Document.Any,
		data: Record<string, unknown>,
		context: SheetDropContext = {},
	) {
		switch (document.documentName) {
			case 'ActiveEffect':
				// @ts-expect-error
				return (await this._onDropActiveEffect(event, document)) ?? null;
			case 'Actor':
				// @ts-expect-error
				return (await this._onDropActor(event, document)) ?? null;
			case 'Item':
				// @ts-expect-error
				return (await this._onDropItem(event, document, data, context)) ?? null;
			case 'Folder':
				// @ts-expect-error
				return (await this._onDropFolder(event, document)) ?? null;
			default:
				return null;
		}
	}

	/** @inheritdoc */
	// @ts-expect-error
	override async _onDropActor(event: DragEvent, actor: Actor.Implementation) {
		if (this.actor.type !== 'vehicle') return super._onDropActor?.(event, actor);
		if (!this.actor.isOwner) return null;

		if (!actor?.isCreature?.()) {
			ui.notifications.warn('Only a player character or NPC can be assigned as a driver.');
			return null;
		}

		// @ts-expect-error
		return this.actor.update({ 'system.driver': actor.uuid });
	}

	/** @inheritdoc */
	// @ts-expect-error
	override async _onDropItem(
		event: DragEvent,
		item: Item.Implementation,
		data: Record<string, unknown>,
		context: SheetDropContext,
	) {
		if (!this.actor.isOwner) return null;
		if (!this.isEditable) return null;

		if (this.actor.uuid === item.parent?.uuid) {
			const result = await this._onSortItem(event, item);
			return result?.length ? item : null;
		}

		if (item.isType('destiny')) return this.#onDropDestiny(item);
		if (item.isType('object')) return this.#onDropObject(event, item, data, context);
		if (item.isType('spell')) return this.#onDropSpell(item, context);

		const keepId = !this.actor.items.has(item.id!);
		const source = item.inCompendium
			? game.items.fromCompendium(item, { clearFolder: true, keepId })
			: item.toObject();

		return (await Item.implementation.create(source, { parent: this.actor, keepId })) ?? null;
	}

	/** Handle dropping of a destiny Item */
	async #onDropDestiny(item: Item.OfType<'destiny'>) {
		if (item.type !== 'destiny') return;

		if (this.actor.type !== 'character') {
			ui.notifications.warn('Destiny documents can only be added to Characters.');
			return;
		}

		await this.actor.setFlag('a5e', 'destinyFulfilled', false);
		const uuids = [item.system.sourceOfInspiration, item.system.inspirationFeature];
		const features = (await Promise.all(uuids.map((uuid) => fromUuid(uuid)))).filter(
			(f) => f,
		) as unknown as Item.OfType<'feature'>[];
		await this.actor.createEmbeddedDocuments('Item', [item, ...features]);
	}

	/** Handle dropping of objects */
	async #onDropObject(
		event: DragEvent,
		item: Item.OfType<'object'>,
		_data: any,
		context: SheetDropContext,
	) {
		if (item.actor && item.actor?.uuid !== this.actor.uuid) {
			return this.moveItemBetweenActors(event, item, this.actor, context);
		}

		const i = item.toObject() as unknown as Item.OfType<'object'>;
		i.system.containerId = context.containerId ?? '';

		const equippedStates = {
			notCarried: CONFIG.A5E.EQUIPPED_STATES.NOT_CARRIED,
			carried: CONFIG.A5E.EQUIPPED_STATES.CARRIED,
			equipped: CONFIG.A5E.EQUIPPED_STATES.EQUIPPED,
		};

		const droppedState = game.settings.get('a5e', 'droppedObjectEquippedState');
		if (droppedState in equippedStates) {
			i.system.equippedState = equippedStates[droppedState as keyof typeof equippedStates];
		}

		const { EQUIPPED, CARRIED } = CONFIG.A5E.EQUIPPED_STATES;
		if (i.system.equippedState === EQUIPPED) {
			const equippedOfType = (type: string) =>
				this.actor.items.filter(
					(o: Item) => o.system.equippedState === EQUIPPED && o.system.objectType === type,
				);

			if (i.system.objectType === 'armor') {
				const isUnderarmor = i.system.materialProperties?.includes('underarmor');
				const slotTaken = equippedOfType('armor').some(
					(o: Item) => !!o.system.materialProperties?.includes('underarmor') === !!isUnderarmor,
				);
				if (slotTaken) i.system.equippedState = CARRIED;
			} else if (i.system.objectType === 'shield') {
				if (equippedOfType('shield').length >= 2) i.system.equippedState = CARRIED;
			}
		}

		return (
			await this.actor.inventory.add(new Item.implementation(i) as Item.OfType<'object'>, {
				containerId: context.containerId,
			})
		)?.at(0);
	}

	/** Move an object from another actor */
	protected async moveItemBetweenActors(
		_event: DragEvent,
		item: Item.OfType<'object'>,
		recipient: Actor.Implementation,
		context: SheetDropContext = {},
	) {
		const sourceActor = item.actor;
		if (!sourceActor) throw new Error('Missing Actor');

		// TODO: Trading via purchase

		const containerId = context.containerId ?? '';

		const dialog = new GenericConfigDialog(
			item,
			`Select Quantity: ${item.name}`,
			ObjectQuantitySelector,
			{ item },
		);

		await dialog.render({ force: true });
		const quantity = await dialog.promise;
		if (!quantity) return;

		await sourceActor.transferItemToActor(recipient, item, quantity, containerId, false, false);
	}

	/** Handle dropping of a spell item */
	async #onDropSpell(item: Item.OfType<'spell'>, context: SheetDropContext) {
		const currentTab = this.tempSettings?.currentTab;

		// Create Spell Scroll, but not on an NPC's compact view, which has no tabs
		if (currentTab === 'inventory' && !this.element?.classList.contains('a5e-sheet--compact')) {
			const spellLevel = item.system.level;

			const { attackBonus, cost, craftingComponent, saveDC, rarity } =
				CONFIG.A5E.scrollData[spellLevel];

			const scroll = {
				name: `Spell Scroll (${item.name})`,
				img: 'icons/sundries/scrolls/scroll-writing-brown-gold.webp',
				type: 'object',
				system: {
					actions: {},
					craftingComponents: craftingComponent,
					description: item.system.description,
					price: { value: cost.value, denomination: cost.denomination, special: '' },
					objectType: 'consumable',
					rarity,
				},
			};

			const scrollEffects: any[] = [];

			scroll.system.actions = [...item.actions.values()].reduce((actions, _action) => {
				const action = { ..._action };

				// @ts-expect-error
				action.effects = [...(_action.effects ?? [])].flatMap((id: string) => {
					const effect = item.effects.get(id)?.toObject();
					if (!effect) return [];

					effect._id = foundry.utils.randomID();
					scrollEffects.push(effect);
					return [effect._id];
				});

				action.prompts = Object.entries(action?.prompts ?? {}).reduce(
					(prompts, [key, _prompt]: [string, any]): object => {
						const prompt = { ..._prompt };

						if (prompt.type === 'savingThrow') {
							prompt.saveDC.type = 'custom';
							prompt.saveDC.bonus = saveDC;
						}

						prompts[key] = prompt;

						return prompts;
					},
					{},
				);

				action.rolls = Object.entries(action?.rolls ?? {}).reduce(
					(rolls, [key, _roll]: [string, any]): object => {
						const roll = { ..._roll };

						if (roll.type === 'attack') {
							roll.ability = 'none';
							roll.bonus = attackBonus.toString(10);
						}

						if (roll.scaling) {
							delete roll.scaling;
						}

						rolls[key] = roll;

						return rolls;
					},
					{},
				);

				// @ts-expect-error
				action.consumers = {
					[foundry.utils.randomID()]: {
						itemId: '',
						quantity: 1,
						type: 'quantity',
					},
				};

				actions[foundry.utils.randomID()] = action;
				return actions;
			}, {});

			// @ts-expect-error
			scroll.effects = scrollEffects;

			// @ts-expect-error
			const createdItem = (await this.actor.createEmbeddedDocuments('Item', [scroll]))?.[0];
			if (!createdItem) return;

			// Set itemId on consumer
			const updateData = {};
			// @ts-expect-error
			Object.entries(createdItem.system.actions).forEach(([actionId, action]: [string, any]) => {
				Object.entries(action.consumers ?? {}).forEach(([consumerId]) => {
					updateData[`system.actions.${actionId}.consumers.${consumerId}.itemId`] = createdItem.id;
				});
			});

			createdItem.update(updateData);
			return;
		}

		// Update SpellBook Id
		const spellBookId =
			context.spellBookId ??
			this.tempSettings?.currentSpellBook ??
			this.actor?.spellBooks?.default?._id ??
			'';

		if (spellBookId) {
			const spellBook = this.actor.spellBooks.get(spellBookId);
			await spellBook?.addSpell(item);
		} else {
			ui.notifications.warn('No Spell Book selected.');
		}

		return;
	}

	_sortEmbeddedAlphabetically(docs: any[], documentName: 'Item' | 'ActiveEffect', reverse = false) {
		const entities = [...docs];
		entities.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));

		if (reverse) entities.reverse();

		const updateData = entities.map((entity, idx) => ({
			_id: entity.id,
			sort: idx,
		}));

		this.document.updateEmbeddedDocuments(documentName, updateData);
	}

	override _onSortItem(event, item) {
		const items = this.actor.items;
		const source = items.get(item.id) as unknown as Item.Implementation;

		// Confirm the drop target
		const dropTarget = event.target.closest('[data-item-id]:not([data-sub-row])');
		if (!dropTarget) return;
		const target = items.get(dropTarget.dataset.itemId) as unknown as Item.Implementation;
		if (!target) return;
		if (source.id === target.id) return;

		// Update container information
		const isMovingOut = !!source.system.containerId && !target.system.containerId;
		let isContainerAction = !!target.containerItems || !!target.system.containerId;

		const isSameContainer =
			source.system.containerId &&
			target.system.containerId &&
			source.system.containerId === target.system.containerId;

		isContainerAction = isContainerAction && !isSameContainer;

		if ((isContainerAction || isMovingOut) && source.type === 'object') {
			if (isMovingOut) {
				// @ts-expect-error
				source.update({ 'system.containerId': '' });
				return;
			}

			let containerId: string;
			if (target.system.objectType === 'container') containerId = target.uuid!;
			else if (target.system.containerId) containerId = target.system.containerId;
			else containerId = '';

			// @ts-expect-error
			source.update({ 'system.containerId': containerId });
			return;
		}

		// Blocks reordering by drop, as a sorted list isn't shown in the saved order.
		if (dropTarget.closest('[data-sorted]')) return;

		// Reorders rows only within their own group.
		const group = dropTarget.closest('[data-sort-group]');
		if (group && !group.querySelector(`[data-item-id="${source.id}"]`)) return;

		// Identify sibling items based on adjacent HTML elements
		// Note: Bypassing svelte css wrapper
		const parent = dropTarget.closest('ul');
		const children = parent.querySelectorAll(':scope > li[data-row], :scope > * > li');

		const siblings = [];
		for (const element of children) {
			const siblingId = element.dataset.itemId;
			// @ts-expect-error
			if (siblingId && siblingId !== source.id) siblings.push(items.get(element.dataset.itemId));
		}

		// Perform the sort
		const sortUpdates = foundry.utils.performIntegerSort(source, {
			target,
			siblings,
		});
		const updateData = sortUpdates.map((u) => {
			const update = u.update;
			// @ts-expect-error
			update._id = u.target._id;
			return update;
		});

		// Perform the update
		return this.actor.updateEmbeddedDocuments('Item', updateData);
	}

	override async _onDragStart(event: DragEvent) {
		const target = event.currentTarget! as HTMLElement;
		if ('link' in (target?.dataset ?? {})) return;
		let dragData: any;

		// Owned Items
		if (target.dataset.itemId) {
			const item = this.actor.items.get(target.dataset.itemId);
			dragData = item?.toDragData();
			dragData.actorId = item?.actor?.id;
		}

		// Active Effect
		if (target.dataset.effectId) {
			const effect = this.actor.effects.get(target.dataset.effectId);
			dragData = effect?.toDragData();
		}

		// Action Id
		if (target.dataset.actionId) {
			dragData ??= {};
			dragData.actionId = target.dataset.actionId;
		}

		// Exiting here because we don't really have an item to move
		if (!dragData) return;

		// Container Id
		if (target.dataset.containerId) dragData.containerId = target.dataset.containerId;

		// Current spellbook
		dragData.spellBookId =
			this.tempSettings?.currentSpellBook ?? this.actor?.spellBooks?.default?._id ?? '';

		// Set data transfer
		return event.dataTransfer?.setData('text/plain', JSON.stringify(dragData));
	}

	override async _renderFrame(options) {
		const frame = await super._renderFrame(options);
		if (!this.hasFrame) return frame;

		// @ts-expect-error
		const docSource = CONFIG.A5E.products?.[this.actor?.system.source];
		if (docSource) {
			const sourceLink = document.createElement('button');
			sourceLink.type = 'button';
			sourceLink.classList.add('header-control');
			sourceLink.classList.add('a5e-document-source-link');
			sourceLink.dataset.action = 'openSourceLink';
			sourceLink.dataset.tooltip = getDocumentSourceTooltip(docSource);
			sourceLink.dataset.tooltipClass =
				'a5e-tooltip a5e-tooltip--dark a5e-tooltip--document-source';
			sourceLink.dataset.tooltipDirection = 'DOWN';
			sourceLink.dataset.url = docSource.url;
			sourceLink.innerHTML = `<i class="fa-solid fa-book-open"></i> ${docSource?.abbreviation}`;

			this.window.title!.insertAdjacentElement('afterend', sourceLink);
		}

		return frame;
	}

	/** ---------------------------------- */
	// Click Actions
	/** ---------------------------------- */

	static async #onEditImage(this: ActorSheet) {
		if (!this.isEditable) return;

		const actor = this.actor;
		// @ts-expect-error
		const defaultImg: string = actor.constructor.getDefaultToken(actor._source).img;

		await new foundry.applications.apps.FilePicker.implementation({
			type: 'image',
			current: actor._source.img as unknown as string,
			redirectToRoot: defaultImg ? [defaultImg] : [],
			callback: async (path: string) => actor.update({ img: path }),
			position: { top: this.position.top + 40, left: this.position.left + 10 },
			document: actor,
		}).browse();
	}

	/** Open link to document source */
	static #onSourceLinkClick(this: ActorSheet, _event: Event, target) {
		const url = target.dataset.url;
		if (!url) return;
		window.open(url, '_blank')?.focus();
	}
}

interface SheetPermissions {
	/** The sheet allows edits (core `isEditable`: owner, not in a locked compendium) */
	editable: boolean;
	/** Has Owner Permissions */
	owner: boolean;
	/** Limited perms */
	limited: boolean;
	/** Not an owner, but may take and deposit items */
	lootable: boolean;
	/** Can only observe */
	observer: boolean;
}

interface SheetDropContext {
	/** An action is being dragged. */
	actionId?: string;
	/** Drop landed on a spell book. Add to it. */
	spellBookId?: string;
	/** A container to place the item into. */
	containerId?: string;
	/** Favorites what was dropped on the new Character sheet's Core page. */
	favorite?: boolean;
}

export type { SheetDropContext };
