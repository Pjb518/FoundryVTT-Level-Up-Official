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
				automaticallyExecuteAvailableMacros: boolean;
				automateClasses: boolean;
				automateHitDice: boolean;
				automateHitPoints: boolean;
				automateSpellResources: boolean;
				automatePrototypeTokenSize: boolean;
				carryCapacityAbility: string;
				criticalHitThresholdWeapon: number;
				criticalHitThresholdSpell: number;
				deathSaveThreshold: number;
				destinyFulfilled: boolean;
				halflingLuck: boolean;
				jackOfAllTrades: boolean;
				showHackingTab: boolean;
				trackCurrencyWeight: boolean;
			};
		};
	}

	namespace Hooks {
		interface HookConfig {}
	}

	interface SettingConfig {
		'a5e.5eStyleDeathSaves': boolean;
		'a5e.automateBloodiedApplication': boolean;
		'a5e.automateMovement': boolean;
		'a5e.automatePrototypeTokenSize': boolean;
		'a5e.automateUnconsciousApplication': boolean;
		'a5e.automateVisionRules': boolean;
		'a5e.blindDeathSaves': boolean;
		'a5e.cascadingDamageAndHealingDelay': number;
		'a5e.consumeSupplyByDefault': boolean;
		'a5e.customConditionIcons': Record<string, string>;
		'a5e.collapseActionList': boolean;
		'a5e.currencyWeight': boolean;
		'a5e.enableCascadingDamageAndHealing': boolean;
		'a5e.enableRadialEffects': boolean;
		'a5e.droppedObjectEquippedState': string;
		'a5e.hideExpertiseDice': boolean;
		'a5e.itemRightClickConfigure': boolean;
		'a5e.lastSeenChangelogVersion': string;
		'a5e.removeActiveEffectsOnLongRest': boolean;
		'a5e.replaceFatigueAndStrife': boolean;
		'a5e.showCombatRoundCards': boolean;
		'a5e.showCombatRoundCardsToPlayers': boolean;
		'a5e.showEffectsPanel': boolean;
		'a5e.showFavorPoints': boolean;
		'a5e.showVRCImplants': boolean;
		'a5e.simpleRests': boolean;
		'a5e.themeSettings': ThemeSettings.Config;
		'a5e.useCredits': boolean;
		'a5e.visionRulesApplyToCharactersOnly': boolean;
		'a5e.worldSchemaVersion': number;
	}
}

/**
 * Custom defs
 */

declare global {}

export default (something = {});
