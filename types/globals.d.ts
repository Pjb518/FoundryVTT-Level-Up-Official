import type { A5EActionData } from '#data/item/actions/ActionDataModel.ts';
import type { Grant as GrantData } from '#data/item/Grants/GrantsField.ts';

import type { A5E } from '../src/config.ts';
import type { BaseRoll } from '../src/dice/rolls/BaseRoll.ts';
import type { D20Roll } from '../src/dice/rolls/D20Roll.ts';
import type { DamageRoll } from '../src/dice/rolls/DamageRoll.ts';
import type { BaseDie } from '../src/dice/terms/BaseDie.ts';
import type { D20Die } from '../src/dice/terms/D20Die.ts';
import type { ExpertiseDie } from '../src/dice/terms/ExpertiseDie.ts';
import type A5eGame from '../src/interfaces/A5eGame.interface';
import type { ThemeSettings } from '../src/settings/ThemeSettings.svelte.ts';

declare global {
	/** Condition effect definitions from packs/conditions, injected at build time */
	const CONDITION_SOURCES: ActiveEffect.CreateData[];

	/** Alias for foundry.data.fields.DataSchema used in TypeDataModel schema declarations */
	type DataSchema = foundry.data.fields.DataSchema;

	/** Alias for Actor.OfType<'char | npc'> */
	type Creature = Actor.OfType<'character'> | Actor.OfType<'npc'>;

	/** Alias for Actor.OfType<char> */
	type Character = Actor.OfType<'character'>;

	/** Alias for Items that support actions */
	type ActionItem =
		| Item.OfType<'feature'>
		| Item.OfType<'hacking'>
		| Item.OfType<'interaction'>
		| Item.OfType<'maneuver'>
		| Item.OfType<'object'>
		| Item.OfType<'spell'>;

	/** Alias for Item.OfType<archetype | background | class | culture | destiny | heritage> */
	type OriginItems =
		| Item.OfType<'archetype'>
		| Item.OfType<'background'>
		| Item.OfType<'class'>
		| Item.OfType<'culture'>
		| Item.OfType<'destiny'>
		| Item.OfType<'heritage'>;

	/** Alias for Item.OfType<archetype | background | class | culture | destiny | heritage> */
	type OriginItem = OriginItems;

	/** Alias for ActionData */
	type Action = A5EActionData;

	/** Alias for Grant Data */
	type Grant = GrantData;

	// Other

	/** A JSON-compatible value */
	type JSONValue = string | number | boolean | object | null | undefined;

	/** Selected filters of a sheet page */
	type FilterSelection = { inclusive: string[]; exclusive: string[] };

	/** Homebrew entries as label maps, tools and weapons are grouped by category */
	type HomebrewSetting = {
		damageTypes: Record<string, string>;
		languages: Record<string, string>;
		objectTypes: Record<string, string>;
		spellSchools: {
			primary: Record<string, string>;
			secondary: Record<string, string>;
		};
		proficiencies: {
			armor: Record<string, string>;
			tradition: Record<string, string>;
			tool: Record<string, Record<string, string>>;
			weapon: Record<string, Record<string, string>>;
		};
	};
}

declare module 'fvtt-types/configuration' {
	interface SystemNameConfig {
		name: 'a5e';
	}

	interface SystemConfig {
		Item: {
			discriminate: all;
		};
		Actor: {
			discriminate: all;
		};
	}

	interface AssumeHookRan {
		ready: true;
	}

	interface ReadyGame {
		a5e: A5eGame;
	}

	interface CONFIG {
		A5E: typeof A5E;
		ActiveEffect: {
			changeTypes: {
				custom: 0;
				multiply: 10;
				add: 20;
				subtract: 20;
				downgrade: 30;
				upgrade: 40;
				override: 50;
				conditional: 60;
			};
		};
		Dice: CONFIG.Dice & {
			BaseRoll: typeof BaseRoll;
			BaseDie: typeof BaseDie;
			D20Die: typeof D20Die;
			D20Roll: typeof D20Roll;
			DamageRoll: typeof DamageRoll;
			terms: { d: typeof BaseDie };
			termTypes: {
				ExpertiseDie: typeof ExpertiseDie;
			};
		};
	}

	interface FlagConfig {
		Actor: {
			a5e: {
				autoApplyFSConditions?: boolean;
				automateClasses?: boolean;
				automateHitDice?: boolean;
				automateHitPoints?: boolean;
				automateSpellResources?: boolean;
				automatePrototypeTokenSize?: boolean;
				automaticallyExecuteAvailableMacros?: boolean;
				criticalHitThresholdSpell?: number;
				criticalHitThresholdWeapon?: number;
				deathSaves?: boolean;
				deathSaveThreshold?: number;
				destinyFulfilled?: boolean;
				disableRandomizedHP?: boolean;
				filters?: {
					features?: FilterSelection;
					maneuvers?: FilterSelection;
					objects?: FilterSelection;
					spells?: Record<string, FilterSelection>;
				};
				halflingLuck?: boolean;
				hideGenericResources?: boolean;
				includeAbilityModifiersForSkills?: boolean;
				jackOfAllTrades?: boolean;
				restoreSpellPointsOnShortRest?: boolean;
				restoreSpellSlotsOnShortRest?: boolean;
				sheetIsLocked?: boolean;
				showFavoritesSection?: boolean;
				showHackingTab?: boolean;
				showManeuverTab?: boolean;
				showPassiveScores?: boolean;
				showSpellTab?: boolean;
				showWeightColumn?: number;
				showXP?: boolean;
				trackCurrencyWeight?: boolean;
				trackInventoryWeight?: boolean;
			};
		};
		ActiveEffect: {
			a5e: {
				riderOf?: string[];
				/** Last fire key of each trigger, by trigger id */
				triggers?: Record<string, string>;
			};
		};
		ChatMessage: {
			a5e: {
				actorId?: string;
				castingLevel?: number | string;
				img?: string;
				isCrit?: boolean;
				itemId?: string;
				name?: string;
				title?: string;
			};
		};
		Combatant: {
			a5e: {
				roundOfLastTurn?: number;
			};
		};
		Item: {
			a5e: {
				showActionList?: boolean;
				showContainer?: boolean;
			};
		};
		Macro: {
			a5e: {
				itemMacro?: boolean;
			};
		};
		Region: {
			a5e: {
				actorId?: string;
				isAura?: boolean;
				origin?: {
					actor?: string | null;
					item?: string | null;
					action?: string | null;
					message?: string;
				};
				originItem?: string | null;
			};
		};
	}

	namespace Hooks {
		interface HookConfig {
			/** Reports a used or shared item, only a use has an `actionId`. */
			'a5e.itemActivate': (item: any, data: { actionId?: string; action?: any }) => void;
		}
	}

	interface SettingConfig {
		'a5e.5eStyleDeathSaves': boolean;
		'a5e.5eStyleExpertise': boolean;
		'a5e.5eStyleJackOfAllTrades': boolean;
		'a5e.automateBloodiedApplication': boolean;
		'a5e.automateMovement': boolean;
		'a5e.automatePrototypeTokenSize': boolean;
		'a5e.automateUnconsciousApplication': boolean;
		'a5e.automateVisionRules': boolean;
		'a5e.automatedConditions': string[];
		'a5e.blindDeathSaves': boolean;
		'a5e.cascadingDamageAndHealingDelay': number;
		'a5e.collapseActionList': boolean;
		'a5e.conditionFlowDirection': 'row' | 'column';
		'a5e.consumeSupplyByDefault': boolean;
		'a5e.critCalculationMode':
			| 'doubleAllDamage'
			| 'doubleDiceDamage'
			| 'doubleDiceQuantity'
			| 'doubleDiceQuantityAndMods'
			| 'maxDamage'
			| 'maxDamagePlusRoll';
		'a5e.currencyWeight': boolean;
		'a5e.customConditionIcons': Record<string, string>;
		'a5e.disabledCompendiaSources': string[];
		'a5e.droppedObjectEquippedState': 'itemDefined' | 'notCarried' | 'carried' | 'equipped';
		'a5e.effectsPanelIconSize': 'small' | 'medium' | 'large';
		'a5e.effectsPanelOffset': { top: number; bottom: number; right: number };
		'a5e.enableCascadingDamageAndHealing': boolean;
		'a5e.enableDamageRollColors': boolean;
		'a5e.enableRadialEffects': boolean;
		'a5e.encounters': { encounters: Record<string, unknown>; templates: Record<string, unknown> };
		'a5e.gamemasterTitle': string;
		'a5e.hideA5eSkills': boolean;
		'a5e.hideActorCompendiumSelectionDialog': boolean;
		'a5e.hideBrokenAndDamaged': boolean;
		'a5e.hideChatDescriptionsByDefault': boolean;
		'a5e.hideDeleteConfirmation': boolean;
		/** Keeps what a player folded on the sheets, by row. */
		'a5e.openRows': Record<string, boolean>;
		'a5e.npcTwoColumns': boolean;
		'a5e.showRowButtons': boolean;
		'a5e.switchViewsAutomatically': boolean;
		'a5e.npcSheetView': string;
		'a5e.hideExpertiseDice': boolean;
		'a5e.hideNonFriendlyNpcDescriptions': boolean;
		'a5e.hideRandomizedHPRolls': boolean;
		'a5e.hideSkillCriticalPrompt': boolean;
		'a5e.hideSkillSpecialties': boolean;
		'a5e.homebrewContent': HomebrewSetting;
		'a5e.itemRightClickConfigure': boolean;
		'a5e.lastSeenChangelogVersion': string;
		'a5e.newActionNameType': string;
		'a5e.playersCanAccessPartyViewer': boolean;
		'a5e.preventActionRollOnWarning': boolean;
		'a5e.protectRolls': boolean;
		'a5e.randomizeNPCHitPoints': boolean;
		'a5e.replaceFatigueAndStrife': boolean;
		'a5e.reverseAltBehavior': boolean;
		'a5e.reverseInitiativeAltBehavior': boolean;
		'a5e.showActorImagesInPartyViewer': boolean;
		'a5e.showCombatRoundCards': boolean;
		'a5e.showCombatRoundCardsToPlayers': boolean;
		'a5e.showDescriptionOnLimitedPerms': boolean;
		'a5e.showEffectsPanel': boolean;
		'a5e.showFavorPoints': boolean;
		'a5e.showVRCImplants': boolean;
		'a5e.showVRCProficiencies': boolean;
		'a5e.showVRCSkills': boolean;
		'a5e.showVRCSpecialties': boolean;
		'a5e.showVRCTechLevel': boolean;
		'a5e.simpleInitiative': boolean;
		'a5e.simpleRests': boolean;
		'a5e.skillListFlowDirection': 'row' | 'column';
		'a5e.systemMigrationVersion': string;
		'a5e.terseRollFormulae': boolean;
		'a5e.themeSettings': ThemeSettings.Config;
		'a5e.useCredits': boolean;
		'a5e.useNPCExpertisePassiveRulesForCharacters': boolean;
		'a5e.usePoSTables': boolean;
		'a5e.visionRulesApplyToCharactersOnly': boolean;
		'a5e.worldSchemaVersion': number;
	}
}

/**
 * Custom defs
 */

declare global {}

export default (something = {});
