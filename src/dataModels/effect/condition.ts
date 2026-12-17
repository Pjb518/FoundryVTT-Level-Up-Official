import { A5EBaseData } from './base.ts';

declare namespace A5EConditionData {
	type Schema = A5EBaseData.Schema;
	type BaseData = A5EBaseData.BaseData;
	type DerivedData = A5EBaseData.DerivedData;
}

/** Effects created from status effects / conditions. */
class A5EConditionData extends A5EBaseData<
	A5EConditionData.Schema,
	A5EConditionData.BaseData,
	A5EConditionData.DerivedData
> {
	static override defineSchema(): A5EConditionData.Schema {
		return {
			...super.defineSchema(),
		};
	}
}

export { A5EConditionData };
