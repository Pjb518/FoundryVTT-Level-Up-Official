import { regionBehaviors } from '#data/regions/index.ts';
import { TerrainDataA5E } from '#data/terrainDataA5E.ts';
import { getDeterministicBonus } from '#dice/getDeterministicBonus.ts';
import { BaseRoll } from '#dice/rolls/BaseRoll.ts';
import { D20Roll } from '#dice/rolls/D20Roll.ts';
import { DamageRoll } from '#dice/rolls/DamageRoll.ts';
import { BaseDie } from '#dice/terms/BaseDie.ts';
import { D20Die } from '#dice/terms/D20Die.ts';
import { ExpertiseDie } from '#dice/terms/ExpertiseDie.ts';
import { ActorA5E } from '#documents/actor/actor.svelte.ts';
import { ItemA5E } from '#documents/item/item.svelte.ts';
import CharacterSheetA5e from '#documents/sheets/CharacterSheet.svelte.ts';
import { CompactFollowerSheet } from '#documents/sheets/CompactFollowerSheet.svelte.ts';
import { ConditionManager } from '#managers/ConditionManager.ts';
import { managers } from '#managers/index.ts';
import { CompendiumBrowser } from '#view/dialogs/initializers/CompendiumBrowser.svelte.ts';

import { RegionLayerA5E } from '../canvas/layers/region.ts';
import { TokenLayerA5E } from '../canvas/layers/token.ts';
import { TokenA5E } from '../canvas/token/token.ts';
import { TokenRulerA5E } from '../canvas/tokenRulerA5E.ts';
import _onCombatantControl from '../combat/_onCombatantControl.js';
import _onCombatControl from '../combat/_onCombatControl.js';
import getInitiativeFormula from '../combat/getInitiativeFormula.js';
import getInitiativeRoll from '../combat/getInitiativeRoll.js';
import rollCombatantInitiative from '../combat/rollCombatantInitiative.js';
import rollInitiative from '../combat/rollInitiative.js';
import { A5E } from '../config.ts';
import actorDataModels from '../dataModels/actor/actorDataModels.ts';
import chatDataModels from '../dataModels/chat/chatCardDataModels.ts';
import activeEffectModels from '../dataModels/effect/effectDataModels.ts';
import itemDataModels from '../dataModels/item/itemDataModels.ts';
import { ActiveEffectA5E } from '../documents/activeEffect/ae.svelte.ts';
import EffectOption from '../documents/activeEffect/EffectOption.ts';
import constructEffectOptions from '../documents/activeEffect/utils/constructEffectOptions.ts';
import trackableAttributes from '../documents/actor/trackableAttributes.js';
import { ChatMessageA5e } from '../documents/chatMessage.ts';
import ActiveEffectSheetA5e from '../documents/sheets/ActiveEffectSheet.svelte.ts';
import ActorSheetA5e from '../documents/sheets/ActorSheet.svelte.ts';
import { FollowerSheetA5E } from '../documents/sheets/FollowerSheet.svelte.ts';
import ItemSheetA5e from '../documents/sheets/ItemSheet.svelte.ts';
import { PartySheetA5E } from '../documents/sheets/PartySheet.svelte.ts';
import { CombatantA5e } from '../encounter/Combatant.ts';
import { EncounterA5e } from '../encounter/Encounter.ts';
import { registerKeybindings } from '../keybindings.ts';
import activateActionMacro from '../macros/activateActionMacro.js';
import activateItemMacro from '../macros/activateItemMacro.js';
import createMacro from '../macros/createMacro.js';
import { A5eEnricherManager } from '../managers/A5eEnricherManager.ts';
import { handleDocumentMigration } from '../migration/handlers/handleDocumentMigration.ts';
import { handleMigration } from '../migration/handlers/handleMigration.ts';
import { handlePackMigration } from '../migration/handlers/handlePackMigration.ts';
import { MigrationList } from '../migration/MigrationList.ts';
import { MigrationRunnerFoundry } from '../migration/runner/foundryRunner.ts';
import prepareDetectionModes from '../pixi/visionModes/prepareDetectionModes.js';
import { SceneA5E } from '../scene/scene.ts';
import { TokenDocumentA5E } from '../scene/token/tokenDocument.ts';
import registerSystemSettings from '../settings.ts';
import preloadHandlebarsTemplates from '../templates.js';
import performPreLocalization from '../utils/localization/performLocalization.js';

// Update namespace

export default function init() {
	CONFIG.A5E = A5E;
	CONFIG.ActiveEffect.documentClass = ActiveEffectA5E;
	CONFIG.Actor.documentClass = ActorA5E;
	CONFIG.Actor.trackableAttributes = trackableAttributes;
	CONFIG.ChatMessage.documentClass = ChatMessageA5e;
	CONFIG.Combat.documentClass = EncounterA5e;
	CONFIG.Combatant.documentClass = CombatantA5e;
	CONFIG.Item.documentClass = ItemA5E;
	CONFIG.Token.documentClass = TokenDocumentA5E;
	CONFIG.Token.objectClass = TokenA5E;
	CONFIG.Token.rulerClass = TokenRulerA5E;
	CONFIG.Token.movement.TerrainData = TerrainDataA5E;
	CONFIG.Scene.documentClass = SceneA5E;

	CONFIG.Dice.BaseRoll = BaseRoll;
	CONFIG.Dice.D20Roll = D20Roll;
	CONFIG.Dice.DamageRoll = DamageRoll;
	CONFIG.Dice.rolls.push(BaseRoll, D20Roll, DamageRoll);

	CONFIG.Dice.BaseDie = BaseDie;
	CONFIG.Dice.D20Die = D20Die;
	CONFIG.Dice.terms.d = BaseDie;
	CONFIG.Dice.termTypes.D20Die = D20Die;
	CONFIG.Dice.termTypes.ExpertiseDie = ExpertiseDie;
	CONFIG.Dice.types.push(D20Die, ExpertiseDie);

	CONFIG.MeasuredTemplate.defaults.angle = 60;

	// DataModels
	CONFIG.Actor.dataModels = actorDataModels;
	CONFIG.ActiveEffect.dataModels = activeEffectModels;
	CONFIG.ChatMessage.dataModels = chatDataModels;
	CONFIG.Item.dataModels = itemDataModels;

	CONFIG.RegionBehavior.dataModels = {
		...CONFIG.RegionBehavior.dataModels,
		...regionBehaviors.dataModels,
	};
	CONFIG.RegionBehavior.typeIcons = {
		...CONFIG.RegionBehavior.typeIcons,
		...regionBehaviors.typeIcons,
	};

	// ActiveEffect Config
	CONFIG.ActiveEffect.changeTypes = {
		custom: 0,
		multiply: 10,
		add: 20,
		subtract: 20,
		downgrade: 30,
		upgrade: 40,
		override: 50,
		conditional: 60,
	};
	CONFIG.ActiveEffect.expiryAction = 'delete';

	// Lets core convert round durations to seconds
	CONFIG.time.roundTime = 6;

	// Layers
	CONFIG.Canvas.layers.regions.layerClass = RegionLayerA5E;
	CONFIG.Canvas.layers.tokens.layerClass = TokenLayerA5E;

	TokenDocumentA5E.registerMovementActions();

	// Initialize the game's A5E namespace
	game.a5e = {
		applications: {
			ActorSheetA5e,
			ItemSheetA5e,
		},
		activeEffects: {
			conditions: { ConditionManager },
			EffectOption,
			options: {},
			effectsPanel: null,
		},
		compendium: {
			applicationClass: CompendiumBrowser,
		},
		config: A5E,
		dice: {
			D20Roll,
		},
		documentClasses: {
			ActorA5E,
			ItemA5E,
			TokenDocumentA5E,
			TokenA5E,
		},
		dialogs: {
			bonuses: {
				abilities: {},
				damage: {},
				healing: {},
				skills: {},
			},
			partyViewer: null,
		},
		macros: {
			activateActionMacro,
			activateItemMacro,
			createMacro,
		},
		managers: managers,
		migrations: {
			MigrationList,
			MigrationRunner: MigrationRunnerFoundry,
			handleMigration,
			handlePackMigration,
			handleDocumentMigration,
			lock: false,
		},
		settings: {
			// store: gameSettings,
		},
		utils: {
			getDeterministicBonus,
			// compendiaIndexFunctions,
			// openCompendium,
		},
	};

	// Create before world documents prepare, which happens ahead of the setup hook
	registerSystemSettings();
	const conditionManager = new ConditionManager();
	conditionManager.init();
	game.a5e.ConditionManager = conditionManager;

	// Register sheet application classes
	foundry.documents.collections.Actors.unregisterSheet(
		'core',
		foundry.applications.sheets.ActorSheetV2,
	);
	foundry.documents.collections.Actors.registerSheet('a5e', ActorSheetA5e, {
		types: ['character'],
		makeDefault: false,
		label: 'A5E.sheetClasses.characterOld',
	});

	foundry.documents.collections.Actors.registerSheet('a5e', CharacterSheetA5e, {
		types: ['character'],
		makeDefault: true,
		label: 'A5E.sheetClasses.character',
	});

	foundry.documents.collections.Actors.registerSheet('a5e', ActorSheetA5e, {
		types: ['npc'],
		makeDefault: false,
		label: 'A5E.sheetClasses.npcOld',
	});

	foundry.documents.collections.Actors.registerSheet('a5e', CharacterSheetA5e, {
		types: ['npc'],
		makeDefault: true,
		label: 'A5E.sheetClasses.npc',
	});

	foundry.documents.collections.Actors.registerSheet('a5e', ActorSheetA5e, {
		types: ['vehicle'],
		makeDefault: true,
		label: 'A5E.sheetClasses.vehicle',
	});

	// @ts-expect-error
	foundry.documents.collections.Actors.registerSheet('a5e', PartySheetA5E, {
		types: ['party'],
		makeDefault: true,
		label: 'A5E.sheetClasses.party',
	});

	foundry.documents.collections.Actors.registerSheet('a5e', FollowerSheetA5E, {
		types: ['follower'],
		makeDefault: false,
		label: 'A5E.sheetClasses.followerOld',
	});

	foundry.documents.collections.Actors.registerSheet('a5e', CompactFollowerSheet, {
		types: ['follower'],
		makeDefault: true,
		label: 'A5E.sheetClasses.follower',
	});

	foundry.documents.collections.Items.unregisterSheet(
		'core',
		foundry.applications.sheets.ItemSheetV2,
	);
	foundry.documents.collections.Items.registerSheet('a5e', ItemSheetA5e, {
		makeDefault: true,
		label: 'A5E.sheetClasses.item',
	});

	foundry.applications.apps.DocumentSheetConfig.unregisterSheet(
		ActiveEffect,
		'core',
		foundry.applications.sheets.ActiveEffectConfig,
	);
	foundry.applications.apps.DocumentSheetConfig.registerSheet(
		ActiveEffect,
		'a5e',
		ActiveEffectSheetA5e,
		{
			makeDefault: true,
			label: 'A5E.SheetClassActiveEffectConfig',
		},
	);

	// @ts-expect-error
	Combatant.prototype._getInitiativeFormula = getInitiativeFormula;
	Combatant.prototype.getInitiativeRoll = getInitiativeRoll;
	Combatant.prototype.rollInitiative = rollCombatantInitiative;

	Combat.prototype.rollInitiative = rollInitiative;

	// @ts-expect-error
	foundry.applications.sidebar.tabs.CombatTracker.prototype._onCombatantControl =
		_onCombatantControl;
	// @ts-expect-error
	foundry.applications.sidebar.tabs.CombatTracker.prototype._onCombatControl = _onCombatControl;

	// Register detection modes
	prepareDetectionModes();

	// Set tooltips to animate faster
	foundry.helpers.interaction.TooltipManager.TOOLTIP_ACTIVATION_MS = 100;

	// Pre-localize any static strings once localization files become available.
	Hooks.once('i18nInit', () => {
		performPreLocalization(CONFIG.A5E);
		game.a5e.activeEffects.options = constructEffectOptions();
	});

	registerKeybindings();

	// Add enricher
	const enricherManager = new A5eEnricherManager();
	enricherManager.registerCustomEnrichers();

	return preloadHandlebarsTemplates();
}
