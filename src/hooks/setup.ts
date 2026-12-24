import { indexCompendiaFields } from '#utils/db/indexCompendiaFields.ts';

import registerCustomCanvasLayers from '../config/registerCustomCanvasLayers.ts';
import registerExtraContentConfig from '../config/registerExtraContentConfig.ts';
import registerHomebrewContentConfig from '../config/registerHomebrewContentConfig.ts';
import registerLogicRollFunctions from '../config/registerLogicRollFunctions.ts';
import updateGMTitle from './updateGMTitle.ts';

export default async function setup() {
	registerLogicRollFunctions();

	registerCustomCanvasLayers();
	registerExtraContentConfig();
	registerHomebrewContentConfig();
	indexCompendiaFields();
	updateGMTitle();

	game.a5e.ConditionManager.configureStatusEffects();
	Object.assign(CONFIG.A5E.conditions, game.a5e.ConditionManager.getNames());
}
