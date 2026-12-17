import { A5EBaseData } from './base.ts';

declare namespace A5EPassiveData {
	type Schema = A5EBaseData.Schema;
	type BaseData = A5EBaseData.BaseData;
	type DerivedData = A5EBaseData.DerivedData;
}

/** Always-on effects, transferred from items and gated by equip state. */
class A5EPassiveData extends A5EBaseData<
	A5EPassiveData.Schema,
	A5EPassiveData.BaseData,
	A5EPassiveData.DerivedData
> {
	static override defineSchema(): A5EPassiveData.Schema {
		return {
			...super.defineSchema(),
		};
	}
}

export { A5EPassiveData };
