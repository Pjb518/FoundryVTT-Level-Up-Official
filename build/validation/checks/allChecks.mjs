import { checkActionTargets } from '#validation/checks/actions/checkActionTargets.mjs';
import { checkItemUsesConsumers } from '#validation/checks/actions/checkItemUsesConsumers.mjs';
import { checkManeuverExertionCost } from '#validation/checks/actions/checkManeuverExertionCost.mjs';
import { checkDescriptionEnrichers } from '#validation/checks/descriptions/checkDescriptionEnrichers.mjs';
import { checkEmptyDescriptions } from '#validation/checks/descriptions/checkEmptyDescriptions.mjs';
import { checkClassKeyCase } from '#validation/checks/features/checkClassKeyCase.mjs';
import { checkFeatAbilityScores } from '#validation/checks/features/checkFeatAbilityScores.mjs';
import { checkFeatSynergy } from '#validation/checks/features/checkFeatSynergy.mjs';
import { checkFeatureClasses } from '#validation/checks/features/checkFeatureClasses.mjs';
import { checkFeatureType } from '#validation/checks/features/checkFeatureType.mjs';
import { checkFormulas } from '#validation/checks/formulas/checkFormulas.mjs';
import { checkGrants } from '#validation/checks/grants/checkGrants.mjs';
import { checkIdRecorded } from '#validation/checks/ids/checkIdRecorded.mjs';
import { checkPlaceholderImages } from '#validation/checks/images/checkPlaceholderImages.mjs';
import { checkDocumentLocation } from '#validation/checks/location/checkDocumentLocation.mjs';
import { checkMigrationVersion } from '#validation/checks/migration/checkMigrationVersion.mjs';
import { checkDocumentSource } from '#validation/checks/source/checkDocumentSource.mjs';
import { checkCastSpellActionNames } from '#validation/checks/spells/checkCastSpellActionNames.mjs';
import { checkSpellLinks } from '#validation/checks/spells/checkSpellLinks.mjs';

export const allChecks = [
	{ name: 'ids', run: checkIdRecorded, needsSystemPack: true },
	{ name: 'descriptionEnrichers', run: checkDescriptionEnrichers },
	{ name: 'documentLocation', run: checkDocumentLocation, needsSystemPack: true },
	{ name: 'documentSource', run: checkDocumentSource },
	{ name: 'migrationVersion', run: checkMigrationVersion, needsSystemPack: true },
	{ name: 'featureType', run: checkFeatureType },
	{ name: 'featureClasses', run: checkFeatureClasses },
	{ name: 'classKeyCase', run: checkClassKeyCase },
	{ name: 'featSynergy', run: checkFeatSynergy },
	{ name: 'featAbilityScores', run: checkFeatAbilityScores },
	{ name: 'grants', run: checkGrants },
	{ name: 'formulas', run: checkFormulas },
	{ name: 'actionTargets', run: checkActionTargets },
	{ name: 'itemUses', run: checkItemUsesConsumers },
	{ name: 'maneuverExertion', run: checkManeuverExertionCost },
	{ name: 'images', run: checkPlaceholderImages },
	{ name: 'emptyDescriptions', run: checkEmptyDescriptions },
	{ name: 'spellLinks', run: checkSpellLinks },
	{ name: 'spellActionNames', run: checkCastSpellActionNames },
];
