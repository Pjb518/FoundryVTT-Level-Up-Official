import { A5EAugmentationData } from './augmentation.ts';
import { A5EBaseData } from './base.ts';
import { A5EConditionData } from './condition.ts';
import { A5EOnUseData } from './onUse.ts';
import { A5EPassiveData } from './passive.ts';

const activeEffectModels = {
	base: A5EBaseData,
	condition: A5EConditionData,
	passive: A5EPassiveData,
	onUse: A5EOnUseData,
	augmentation: A5EAugmentationData,
};

export default activeEffectModels;

declare module 'fvtt-types/configuration' {
	interface DataModelConfig {
		ActiveEffect: {
			base: typeof A5EBaseData;
			condition: typeof A5EConditionData;
			passive: typeof A5EPassiveData;
			onUse: typeof A5EOnUseData;
			augmentation: typeof A5EAugmentationData;
		};
	}
}
