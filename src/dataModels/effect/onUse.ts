import { A5EBaseData } from './base.ts';

declare namespace A5EOnUseData {
	type Schema = A5EBaseData.Schema;
	type BaseData = A5EBaseData.BaseData;
	type DerivedData = A5EBaseData.DerivedData;
}

/** Effects applied when an action is used. */
class A5EOnUseData extends A5EBaseData<
	A5EOnUseData.Schema,
	A5EOnUseData.BaseData,
	A5EOnUseData.DerivedData
> {
	static override defineSchema(): A5EOnUseData.Schema {
		return {
			...super.defineSchema(),
		};
	}
}

export { A5EOnUseData };
