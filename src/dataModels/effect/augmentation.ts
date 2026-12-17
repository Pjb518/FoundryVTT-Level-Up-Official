import { A5EBaseData } from './base.ts';

declare namespace A5EAugmentationData {
	type Schema = A5EBaseData.Schema;
	type BaseData = A5EBaseData.BaseData;
	type DerivedData = A5EBaseData.DerivedData;
}

/** Effects that modify another document (an item or action) rather than the actor. */
class A5EAugmentationData extends A5EBaseData<
	A5EAugmentationData.Schema,
	A5EAugmentationData.BaseData,
	A5EAugmentationData.DerivedData
> {
	static override defineSchema(): A5EAugmentationData.Schema {
		return {
			...super.defineSchema(),
		};
	}
}

export { A5EAugmentationData };
