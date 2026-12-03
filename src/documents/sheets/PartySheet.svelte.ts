import { SvelteApplicationMixin } from '#lib/ApplicationMixin/SvelteApplicationMixin.svelte.ts';
import { type PartySheetStoreData, partySheetStore } from '#stores/PartySheetStore.svelte.ts';
import { GenericConfigDialog } from '#view/dialogs/initializers/GenericConfigDialog.svelte.ts';
import ObjectQuantitySelector from '#view/dialogs/ObjectQuantitySelector.svelte';
import PartySheetComponent from '#view/sheets/PartySheet.svelte';

class PartySheetA5E extends SvelteApplicationMixin(foundry.applications.sheets.ActorSheetV2) {
	public party: Actor.OfType<'party'>;

	public tempSettings: PartySheetStoreData = $derived({});

	protected root = PartySheetComponent;

	constructor(actor: { document: Actor.OfType<'party'> }, options: any = {}) {
		options.position ??= {};
		const scale = Math.max((game.settings.get('core', 'uiConfig')?.fontScale ?? 5) / 5, 1);
		options.position.width = PartySheetA5E.DEFAULT_OPTIONS.position.width * scale;

		super(
			// @ts-expect-error
			foundry.utils.mergeObject(options, {
				classes: ['a5e-sheet, a5e-sheet--party'],
				document: actor.document,
				position: { width: 700, height: 'auto' },
				window: { resizable: true },
			}),
		);

		// @ts-expect-error
		this.party = actor.document.isToken ? actor.document.parent?.actor : actor.document;

		partySheetStore[this.party.uuid!] ??= {};
		this.tempSettings = partySheetStore[this.party.uuid!];
	}

	/** ---------------------------------- */
	// Sheet Override Methods
	/** ---------------------------------- */

	static override DEFAULT_OPTIONS = {
		baseApplication: 'ActorSheet',
		classes: ['actor', 'a5e-sheet', 'a5e-sheet--party'],
		position: { width: 700, height: 'auto' },
		window: { minimizable: true, resizable: true },
	};

	// @ts-expect-error
	protected override async _prepareContext(
		options: foundry.applications.api.DocumentSheetV2.RenderOptions,
	) {
		const context = await super._prepareContext(options);
		const party = this.party;

		const permissions: SheetPermissions = {
			editable: this.isEditable,
			owner: party.isOwner,
			limited: party.limited,
			lootable: this.isLootSheet,
			observer: party.testUserPermission(game.user, 'OBSERVER'),
		};

		return {
			...context,
			state: { permissions },
			party: this.party,
			sheet: this,
		};
	}

	/** ---------------------------------- */
	// Getters
	/** ---------------------------------- */
	protected get isLootSheet(): boolean {
		return !this.actor.isOwner && this.actor.isLootableBy(game.user);
	}

	/** ---------------------------------- */
	// Core Overrides
	/** ---------------------------------- */

	override _canDragDrop(selector: string) {
		return this.isLootSheet || super._canDragDrop(selector);
	}

	override async _onDropActor(event: DragEvent, actor: Creature) {
		if (!game.user.isGM) return null;
		if (!actor.isCreature()) return null;

		// Update member list
		const currentMembers = this.party.system.details.members;
		currentMembers.add(actor.uuid!);
		await this.party.update({
			// @ts-expect-error
			'system.details.members': currentMembers,
		});

		return actor;
	}

	// @ts-expect-error
	override async _onDropItem(event: DragEvent, item: Item.OfTYpe<'object'>) {
		if (!this.party.canUserModify(game.user, 'update')) return null;
		if (!['object', 'spell'].includes(item.type)) return null;

		// Item Transfer for non-gms
		if (!game.user.isGM) {
			console.log(`Non-GM User adding an item to ${this.party.name}`);
			if (item.actor && item.actor?.uuid !== this.party.uuid) {
				return this.moveItemBetweenActors(event, item, this.party);
			}

			return null;
		}

		if (item.isType('spell')) {
			this.#onDropSpell(item);
			return;
		}

		return super._onDropItem(event, item);
	}

	/** Move an object from another actor */
	protected async moveItemBetweenActors(
		event: DragEvent,
		item: Item.OfType<'object'>,
		recipient: Actor.Implementation,
	) {
		const sourceActor = item.actor;
		if (!sourceActor) throw Error('Missing Actor');

		const dialog = new GenericConfigDialog(
			item,
			`Select Quantity: ${item.name}`,
			ObjectQuantitySelector,
			{ item },
		);

		await dialog.render({ force: true });
		// @ts-expect-error
		const quantity = await dialog.promise;
		if (!quantity) return;

		sourceActor.transferItemToActor(recipient, item, quantity, undefined, false, false);
	}

	async #onDropSpell(item: Item.OfType<'spell'>) {
		// Create Spell Scroll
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

	override async _onDropActiveEffect(event: DragEvent, effect: ActiveEffect) {
		if (!game.user.isGM) return null;
		const members = this.party.members;

		// @ts-expect-error
		return Promise.all(members.map((a) => effect.transferEffect(a)));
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

declare namespace PartySheetA5E {}

export { PartySheetA5E };
