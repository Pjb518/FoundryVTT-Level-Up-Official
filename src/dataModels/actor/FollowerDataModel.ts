import { migrationData } from '../common.ts';

import fields = foundry.data.fields;

const followerSchema = () => ({
	personality: new fields.HTMLField({ required: true, initial: '' }),
	quirk: new fields.HTMLField({ required: true, initial: '' }),
	motivation: new fields.HTMLField({ required: true, initial: '' }),
	follows: new fields.DocumentUUIDField({ required: true, nullable: true, initial: null }),
});

declare namespace A5EFollowerData {
	type Schema = DataSchema & ReturnType<typeof followerSchema> & ReturnType<typeof migrationData>;

	interface BaseData extends Record<string, any> {}
	interface DerivedData extends Record<string, any> {
		followerType: string;
		experienceType: (typeof CONFIG.A5E.FOLLOWER_EXPERIENCE_RANKS)[number];
		/** Lists the Follower Features, the highest rank first. */
		features: any[];
	}
}

class A5EFollowerData extends foundry.abstract.TypeDataModel<
	A5EFollowerData.Schema,
	Actor.Implementation,
	A5EFollowerData.BaseData,
	A5EFollowerData.DerivedData
> {
	static override defineSchema(): A5EFollowerData.Schema {
		return {
			...migrationData(),
			...followerSchema(),
		};
	}

	override prepareDerivedData() {
		super.prepareDerivedData();

		const ranks: readonly string[] = CONFIG.A5E.FOLLOWER_EXPERIENCE_RANKS;
		const rankOf = (item: any) => ranks.indexOf(item.system.experienceType);

		this.features = [...(this.parent.items as Iterable<any>)]
			.filter((i) => i.type === 'feature' && i.system.featureType === 'followerFeature')
			.sort((a, b) => rankOf(b) - rankOf(a));

		// Takes both from the same Feature, so they belong together.
		const [lead] = this.features;
		this.experienceType = lead?.system.experienceType || CONFIG.A5E.FOLLOWER_EXPERIENCE_RANKS[0];
		this.followerType = lead?.system.followerType ?? '';
	}
}

export { A5EFollowerData };
