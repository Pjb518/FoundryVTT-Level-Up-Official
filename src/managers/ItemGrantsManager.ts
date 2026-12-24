import type { Grant, GrantTypes } from '#data/item/Grants/GrantsField.ts';
import { ITEM_GRANT_TYPES } from '#data/item/Grants/index.ts';

export class ItemGrantsManager extends Map<string, Grant> {
	#item: Item.OfType<'feature'> | OriginItems;

	constructor(item: any) {
		super();

		this.#item = item;
		Object.entries(this.#item.system.grants ?? {}).forEach(([id, grant]: Array<any>) => {
			grant.id = id;
			this.set(id, grant);
		});
	}

	/** Gets the first grant */
	get first(): Grant | undefined {
		const grant = this.values().next();
		if (!grant) return undefined;
		return grant.value;
	}

	/** Returns all the optional grants on this item */
	get optionalGrants(): Array<Grant> {
		return [...this.values()].filter((grant) => grant.optional);
	}

	/** Returns all grants of a certain type */
	byType(type: GrantTypes): Array<Grant> {
		return [...this.values()].filter((grant) => grant.type === type);
	}

	/** Returns all grants of a level */
	byLevel(level: number): Array<Grant> {
		return [...this.values()].filter((grant) => grant.level === level);
	}

	/** Returns filtered grants based on levelType being class or character */
	byLevelType(levelType: 'character' | 'class'): Array<Grant> {
		return [...this.values()].filter((grant) => grant.levelType === levelType);
	}

	/** Returns all grants of a certain type and level*/
	byLevelAndType(level: number, grantType: GrantTypes): Array<Grant> {
		return [...this.values()].filter((grant) => grant.level === level && grant.type === grantType);
	}

	/** ************************************************
	 *               External methods
	 * ************************************************ */
	async add(data = {}) {
		await ItemGrantsManager.addGrant(this.#item, data);
	}

	// configure(id: string): void {
	//   const grant = this.get(id);
	//   if (!grant) return;

	//   grant.configureDialog();
	// }

	override async clear() {
		await this.#item.update({
			'system.grants': _del,
		});

		// @ts-expect-error
		await this.#item.update({ 'system.grants': {} });
	}

	async duplicate(id: string) {
		const source: any = this.#item.system.grants?.[id];
		if (!source) return;

		const newGrant: any = foundry.utils.deepClone(
			typeof source.toObject === 'function' ? source.toObject() : source,
		);

		const newId = foundry.utils.randomID();
		newGrant.id = newId;
		if (newGrant._id) newGrant._id = newId;
		if (newGrant.name) newGrant.name = `${newGrant.name} (Copy)`;

		await this.#item.update({
			[`system.grants.${newId}`]: newGrant,
		});
	}

	// @ts-expect-error
	override async delete(id: string): Promise<void> {
		super.delete(id);

		// Keep the manager since the item update rebuilds it without this grant
		const actor = this.#item.parent;
		const actorGrants = actor?.documentName === 'Actor' ? actor.grants : null;

		await this.#item.update({
			// @ts-expect-error
			'system.grants': {
				[`${id}`]: _del,
			},
		});

		await actorGrants?.removeGrant(id);
	}

	/** ************************************************
	 *                Static methods
	 * ************************************************ */
	static async addGrant(item: any, data = {}, update = true, returnId = false) {
		const model = ITEM_GRANT_TYPES[data.type || 'skill'];

		// For Resource Grants assign the default resource type
		foundry.utils.setProperty(data, 'config.type', 'uses');

		const initial = model.schema.getInitialValue(data);
		initial.levelType = ['class', 'archetype'].includes(item.type) ? 'class' : 'character';

		const newGrant: Grant = foundry.utils.mergeObject(initial, data);

		const id = foundry.utils.randomID();
		newGrant.id = id;

		const updateData = {
			[`system.grants.${id}`]: newGrant,
		};

		if (update) await item.update(updateData);
		if (returnId) return [id, updateData];
		return updateData;
	}
}
