import { getNearestDocument } from '#utils/getNearestDocument.ts';
import { GenericConfigDialog } from '#view/dialogs/initializers/GenericConfigDialog.svelte.ts';

import fields = foundry.data.fields;
import DataModel = foundry.abstract.DataModel;

// ======================================================
// Schema
// ======================================================
const baseSchema = () => ({
	/** @deprecated */
	_id: new fields.StringField({ persisted: false, required: true, nullable: false, initial: '' }),
	id: new fields.StringField({ required: true, nullable: false, initial: '' }),
	/** @deprecated */
	label: new fields.StringField({ required: true, nullable: false, initial: '' }),
	name: new fields.StringField({ required: true, nullable: false, initial: '' }),
	img: new fields.StringField({
		required: true,
		nullable: false,
		initial: '',
	}),
	flags: new fields.DocumentFlagsField({ required: true, nullable: false }),
	grantedBy: new fields.SchemaField(
		{
			/** The id of the grant that grants this grant */
			id: new fields.StringField({ required: true, nullable: false, initial: '' }),
			/** The id from _stats.compendiumSource */
			selectionId: new fields.StringField({ required: true, nullable: false, initial: '' }),
		},
		{ persisted: false, required: true, nullable: false },
	),
	level: new fields.NumberField({ required: true, nullable: false, initial: 1, min: 1 }),
	levelType: new fields.StringField({
		required: true,
		nullable: false,
		initial: 'character',
		choices: ['character', 'class'],
	}),
	optional: new fields.BooleanField({ required: true, nullable: false, initial: false }),
	restriction: new fields.StringField({ required: true, nullable: false, initial: undefined }),
	type: new fields.StringField({ required: true, nullable: false, blank: false, initial: '' }),
	/** @deprecated */
	grantType: new fields.StringField({ required: true, nullable: false, blank: false, initial: '' }),
});

// ======================================================
//                      NameSpace
// ======================================================
declare namespace BaseGrant {
	type Schema = DataSchema & ReturnType<typeof baseSchema>;
}

class BaseGrant<
	const GrantSchema extends BaseGrant.Schema = BaseGrant.Schema,
> extends DataModel<GrantSchema> {
	#component: any;

	static type: string = '';

	static override defineSchema(): BaseGrant.Schema {
		return {
			...baseSchema(),
		};
	}

	/** Returns Itemid.grantId */
	get fullId() {
		if (this.item) return `${this.item.id!}.${this.id}`;
		return this.id;
	}

	/** Returns the Parent Item */
	get item() {
		// const doc = this.getNearestDocument();
		const doc = getNearestDocument(this);
		if (doc?.documentName === 'Item') return doc;
		return null;
	}

	/** Returns the UUID */
	get uuid() {
		if (this.item) return `${this.item.uuid}.Grant.${this.id}`;
		return this.id;
	}

	async getApplyData(
		_actor: any,
		_data: any,
	): Promise<{
		appliedData?: Record<string, any>;
		documents?: any[];
		updateData?: Record<string, any>;
	}> {
		return {};
	}

	/** Gets a formatted update for applied data */
	_getAppliedUpdate(data: any) {
		return { _id: this.item.id, [`system.grants.${this.id}.applied`]: data };
	}

	getSelectionComponent(): any {
		return this.#component;
	}

	getSelectionComponentProps(data: any): any {
		return { ...data };
	}

	requiresConfig() {
		return false;
	}

	async configureGrant(title: string, data: any, component: any, options: any = {}): Promise<any> {
		const dialog = new GenericConfigDialog(this.item, title, component, data, options);

		await dialog.render(true);
		const promise = await dialog.promise;

		if (!promise) return {};
		return promise;
	}

	async deleteGrant(): Promise<void> {
		const item = this.item;
		if (!item) return;

		// Keep the manager since the item update rebuilds it without this grant
		const actorGrants = item.parent?.documentName === 'Actor' ? item.parent.grants : null;

		await item.update({
			[`system.grants.${this.id}`]: _del,
		});

		await actorGrants?.removeGrant(this.id);
	}
}

export { BaseGrant };

export default BaseGrant;
