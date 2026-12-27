// *****************************************************************************************

import { createSubscriber } from 'svelte/reactivity';

import { RESOURCE_DATA_TYPES } from '#data/fields/ResourcesField.ts';
import type { RollModeData } from '#data/fields/RollModeField.ts';
import { ActorGrantsManager } from '#managers/ActorGrantsManager.ts';
import { BonusesManager } from '#managers/BonusesManager.ts';
import { EffectTriggerManager } from '#managers/EffectTriggerManager.ts';
import HitDiceManager from '#managers/HitDiceManager.ts';
import { RestManager } from '#managers/RestManager.ts';
import { RollOverrideManager } from '#managers/RollOverrideManager.ts';
import { RollPreparationManager } from '#managers/RollPreparationManager.ts';
import SpellBookManager from '#managers/SpellBookManager.ts';
import { endStanceAtZeroHp } from '#utils/activeStance.ts';
import { calculateCarryCapacity } from '#utils/calculateCarryCapacity.ts';
import { getRollFormula } from '#utils/getRollFormula.ts';
import AbilityBonusConfigDialog from '#view/components/bonuses/AbilityBonusConfigDialog.svelte';
import AttackBonusConfigDialog from '#view/components/bonuses/AttackBonusConfigDialog.svelte';
import DamageBonusConfigDialog from '#view/components/bonuses/DamageBonusConfigDialog.svelte';
import ExertionBonusConfigDialog from '#view/components/bonuses/ExertionBonusConfigDialog.svelte';
import HealingBonusConfigDialog from '#view/components/bonuses/HealingBonusConfigDialog.svelte';
import HitDiceBonusConfigDialog from '#view/components/bonuses/HitDiceBonusConfigDialog.svelte';
import HitPointsBonusConfigDialog from '#view/components/bonuses/HitPointsBonusConfigDialog.svelte';
import InitiativeBonusConfigDialog from '#view/components/bonuses/InitiativeBonusConfigDialog.svelte';
import MovementBonusConfigDialog from '#view/components/bonuses/MovementBonusConfigDialog.svelte';
import SensesBonusConfigDialog from '#view/components/bonuses/SensesBonusConfigDialog.svelte';
import SkillBonusConfigDialog from '#view/components/bonuses/SkillBonusConfigDialog.svelte';
import AbilityCheckRollDialog from '#view/dialogs/actor/AbilityCheckRollDialog.svelte';
import AbilityConfigDialog from '#view/dialogs/actor/AbilityConfigDialog.svelte';
import ArmorClassConfigDialog from '#view/dialogs/actor/ArmorClassConfigDialog.svelte';
import ConditionResistanceConfigDialog from '#view/dialogs/actor/ConditionResistanceConfigDialog.svelte';
import DetailsConfigDialog from '#view/dialogs/actor/DetailsConfigDialog.svelte';
import HitPointsConfigDialog from '#view/dialogs/actor/HitPointsConfigDialog.svelte';
import InitiativeConfigDialog from '#view/dialogs/actor/InitiativeConfigDialog.svelte';
import MovementConfigDialog from '#view/dialogs/actor/MovementConfigDialog.svelte';
import RestDialog from '#view/dialogs/actor/RestDialog.svelte';
import SavingThrowRollDialog from '#view/dialogs/actor/SavingThrowRollDialog.svelte';
import SensesConfigDialog from '#view/dialogs/actor/SensesConfigDialog.svelte';
import SkillCheckRollDialog from '#view/dialogs/actor/SkillCheckRollDialog.svelte';
import SkillConfigDialog from '#view/dialogs/actor/SkillConfigDialog.svelte';
import VehicleCollisionConfigDialog from '#view/dialogs/actor/VehicleCollisionConfigDialog.svelte';
import { GenericConfigDialog } from '#view/dialogs/initializers/GenericConfigDialog.svelte.ts';

import { getDeterministicBonus } from '../../dice/getDeterministicBonus.ts';
import type { D20Roll } from '../../dice/rolls/D20Roll.ts';
import { handleDocumentImportMigration } from '../../migration/handlers/handleDocumentMigration.ts';
import { MigrationRunnerBase } from '../../migration/runner/base.ts';
import displayCascadingNumbers from '../../utils/displayCascadingNumbers.js';
import { ActiveEffectA5E } from '../activeEffect/ae.svelte.ts';
import { automateHpConditions } from '../activeEffect/utils/automateHpConditions.ts';
import { generateExpandedChanges } from '../activeEffect/utils/generateExpandedChanges.ts';
import { ActorInventory } from './ActorInventory.ts';
import type {
	AbilityCheckRollOptions,
	ActorDialogs,
	LazyActorRefs,
	SavingThrowRollOptions,
	SkillCheckRollOptions,
} from './data.ts';
import { ItemTransfer } from './ItemTransfer.ts';

import FDoc = foundry.abstract.Document;

// *****************************************************************************************

declare module 'fvtt-types/configuration' {
	interface DocumentClassConfig {
		Actor: typeof ActorA5E<Actor.SubType>;
	}

	interface ConfiguredActor<SubType extends Actor.SubType> {
		document: ActorA5E<SubType>;
	}
}

// *****************************************************************************************

class ActorA5E<SubType extends Actor.SubType = Actor.SubType> extends Actor<SubType> {
	// Defaults
	#configDialogMap = {
		ability: AbilityConfigDialog,
		abilityBonus: AbilityBonusConfigDialog,
		alignment: DetailsConfigDialog,
		armor: DetailsConfigDialog,
		armorClass: ArmorClassConfigDialog,
		attackBonus: AttackBonusConfigDialog,
		conditionImmunities: DetailsConfigDialog,
		conditionResistances: ConditionResistanceConfigDialog,
		damageBonus: DamageBonusConfigDialog,
		damageImmunities: DetailsConfigDialog,
		damageResistances: DetailsConfigDialog,
		damageVulnerabilities: DetailsConfigDialog,
		exertionBonus: ExertionBonusConfigDialog,
		healingBonus: HealingBonusConfigDialog,
		hitDiceBonus: HitDiceBonusConfigDialog,
		hitPointsBonus: HitPointsBonusConfigDialog,
		health: HitPointsConfigDialog,
		initiative: InitiativeConfigDialog,
		initiativeBonus: InitiativeBonusConfigDialog,
		languages: DetailsConfigDialog,
		maneuverTraditions: DetailsConfigDialog,
		movement: MovementConfigDialog,
		movementBonus: MovementBonusConfigDialog,
		senses: SensesConfigDialog,
		sensesBonus: SensesBonusConfigDialog,
		size: DetailsConfigDialog,
		skill: SkillConfigDialog,
		skillBonus: SkillBonusConfigDialog,
		terrain: DetailsConfigDialog,
		tools: DetailsConfigDialog,
		types: DetailsConfigDialog,
		vehicleCollision: VehicleCollisionConfigDialog,
		vehicleProperties: DetailsConfigDialog,
		weapons: DetailsConfigDialog,
	};

	dialogs: ActorDialogs;

	// Managers
	declare BonusesManager: BonusesManager;

	declare HitDiceManager: HitDiceManager;

	declare inventory: ActorInventory;

	/** Holds the winning ability and bulky bonus of creatures */
	declare carryingCapacity?: { ability: string; bulkyBonus: number };

	declare grants: ActorGrantsManager;

	declare spellBooks: SpellBookManager;

	// Props
	/**
	 * Stores a lazy instaces of origin items
	 */
	_lazy: LazyActorRefs = {
		classes: undefined,
	};

	automationAvailable = false;

	/** A list of members in a party. Only available on parties */
	members: Creature[] = [];

	declare classAutomationFlags: Record<string, boolean>;
	declare levels: { character: number; classes: Record<string, number> };

	// Custom
	effectPhases: { beforeDerived: any[]; afterDerived: any[] };

	#subscribe: () => void;

	/** Serializes rider updates, which effect data models run */
	riderQueue = new foundry.utils.Semaphore(1);

	#conditionQueue = new foundry.utils.Semaphore(1);

	// *****************************************************************************************

	constructor(data, context) {
		super(data, context);

		this.dialogs ??= {
			abilities: {},
			bonuses: {},
			genericResources: {},
			skills: {},
			notes: {},
		};

		this.#subscribe = createSubscriber((update: any) => {
			const updateActorHook = Hooks.on('updateActor', (triggeringDocument: any, _, { diff }) => {
				if (diff === false) return;
				if (triggeringDocument._id === this.id) update();
			});

			const embeddedItemHooks = ['create', 'delete', 'update'].reduce(
				(hooks, hookType) => {
					// @ts-expect-error
					hooks[hookType] = Hooks.on(`${hookType}Item`, (triggeringDocument: any, _, { diff }) => {
						if (diff === false) return;

						if (triggeringDocument?.actor?._id === this.id) update();
					});

					return hooks;
				},
				{} as Record<string, number>,
			);

			const embeddedEffectHooks = ['create', 'delete', 'update'].reduce(
				(hooks, hookType) => {
					hooks[hookType] = Hooks.on(
						// @ts-expect-error
						`${hookType}ActiveEffect`,
						(triggeringDocument: any, _, { diff }) => {
							if (diff === false) return;

							// Looks one level deeper for effects on the actor's items.
							const parent = triggeringDocument?.parent;
							if (parent?._id === this.id || parent?.parent?._id === this.id) update();
						},
					);

					return hooks;
				},
				{} as Record<string, number>,
			);

			return () => {
				Hooks.off('updateActor', updateActorHook);
				Hooks.off('createItem', embeddedItemHooks.create);
				Hooks.off('deleteItem', embeddedItemHooks.delete);
				Hooks.off('updateItem', embeddedItemHooks.update);
				Hooks.off('createActiveEffect', embeddedEffectHooks.create);
				Hooks.off('deleteActiveEffect', embeddedEffectHooks.delete);
				Hooks.off('updateActiveEffect', embeddedEffectHooks.update);
			};
		});

		this.effectPhases = { beforeDerived: [], afterDerived: [] };
	}

	/** Gets a reactive instance of the actor */
	get reactive() {
		this.#subscribe();

		return this;
	}

	/** ================================================================= */
	// Type Helpers
	/** ================================================================= */

	/** Returns if the actor is a creature */
	isCreature(): this is Creature {
		return this.type === 'character' || this.type === 'npc';
	}

	isChar(): this is Actor.OfType<'character'> {
		return this.type === 'character';
	}

	isNPC(): this is Actor.OfType<'npc'> {
		return this.type === 'npc';
	}

	isFollower(): this is Actor.OfType<'follower'> {
		return this.type === 'follower';
	}

	isParty(): this is Actor.OfType<'party'> {
		return this.type === 'party';
	}

	isVehicle(): this is Actor.OfType<'vehicle'> {
		return this.type === 'vehicle';
	}

	/** ================================================================= */
	// Getters
	/** ================================================================= */

	/** Get effects available on the actor */
	get actorEffects() {
		return this.effects.map((e) => e);
	}

	/** Get available spellslots on an actor */
	get availableSpellSlots(): string[] {
		if (!this.isCreature()) return [];

		return Object.entries(this.system.spellResources.slots ?? {}).reduce(
			(acc: string[], [level, slot]: [string, any]) => {
				if (slot.max > 0 && slot.current > 0) acc.push(level);
				return acc;
			},
			[],
		);
	}

	/** Check if an actor is bloodied */
	get isBloodied(): boolean {
		if (!this.isCreature() && !this.isVehicle()) return false;

		const { max, value } = this.system.attributes.hp;
		return (value / max) * 100 <= 50;
	}

	get driver(): Actor.Implementation | null {
		if (!this.isVehicle() || !this.system.driver) return null;

		const driver = fromUuidSync(this.system.driver as any) as Actor.Implementation | null;
		return driver instanceof ActorA5E && driver.isCreature() ? driver : null;
	}

	/** Get current schema version of the actor */
	get migrationVersion() {
		return this.system.migrationData.version;
	}

	/**
	 * An array of ActiveEffect instances which are present on the
	 * Actor which have a limited duration.
	 */
	// @ts-expect-error
	override get temporaryEffects() {
		const effects: ActiveEffect[] = [];

		for (const effect of this.allApplicableEffects()) {
			if (effect.active && (effect.isTemporary || effect.type === 'onUse')) {
				// @ts-expect-error
				effects.push(effect);
			}
		}

		return effects.sort((a, b) => a.name.localeCompare(b.name));
	}

	/** Get vision data for token use */
	get visionData() {
		if (!this.isCreature()) return undefined;
		const actor = this as Creature;

		const { senses } = actor.system.attributes;

		return {
			hasBlindsight: senses.blindsight.distance > 0,
			hasDarkvision: senses.darkvision.distance > 0,
			hasTremorsense: senses.tremorsense.distance > 0,
			hasTruesight: senses.truesight.distance > 0,
			senses,
		};
	}

	/** ---------------------------------- */
	// Getters (Creature)
	/** ---------------------------------- */

	/** Get coin data of a creature */
	get coins(): Record<string, number> {
		// @ts-expect-error
		return this.system.currency;
	}

	/** Get total wealth of Creature/ Party */
	get wealth(): { coins: number; wealth: number } {
		// Get Wealth for party
		if (this.isParty()) {
			const total = { coins: 0, wealth: 0 };
			this.members.forEach((a) => {
				const actorWealth = a.wealth;
				total.coins += actorWealth.coins;
				total.wealth += actorWealth.wealth;
			});

			return total;
		}

		const actor = this as Creature;

		const config = CONFIG.A5E.currencyToGold;

		const coins = Object.entries(actor.coins ?? {}).reduce((acc, [curr, val]) => {
			return acc + (config[curr]?.(val ?? 0) ?? 0);
		}, 0);

		const wealth = actor.itemTypes.object.reduce((acc, obj) => {
			if (obj.system.price.special) return acc;

			const denom = obj.system.price.denomination;
			const goldValue = config[denom]?.(obj.system.price.value ?? 0) ?? 0;
			return acc + goldValue;
		}, 0);

		return { coins, wealth };
	}

	/** ---------------------------------- */
	// Getters (Char)
	/** ---------------------------------- */

	/** Get classes on an actor */
	get classes() {
		if (this.type !== 'character') return undefined;

		if (this._lazy?.classes !== undefined) return this._lazy.classes;
		const classes = Object.fromEntries(
			this.itemTypes.class.map((cls) => [cls.slug, cls]),
		) as Record<string, Item.OfType<'class'>>;

		return classes;
	}

	/** Get what culture the actor has */
	get culture() {
		const cultures = this.itemTypes.culture;
		if (!cultures) return null;

		return cultures[0] as Item.OfType<'culture'>;
	}

	get heritage() {
		const heritages = this.itemTypes.heritage;
		if (!heritages) return null;

		return heritages[0] as Item.OfType<'heritage'>;
	}

	get heightWeightFormulas() {
		const details = (this.system as any).details ?? {};
		const heritage = this.heritage?.system as any;

		return {
			height: (details.heightFormula || heritage?.heightFormula || '').trim() as string,
			weight: (details.weightFormula || heritage?.weightFormula || '').trim() as string,
		};
	}

	async rollHeightAndWeight() {
		const { height: heightFormula, weight: weightFormula } = this.heightWeightFormulas;
		if (!heightFormula || !weightFormula) return;

		const speaker = ChatMessage.getSpeaker({ actor: this as any });
		const rollData = this.getRollData();

		const heightRoll = await new Roll(heightFormula, rollData).evaluate();
		const diceTotal = heightRoll.terms
			.filter((term: any) => term instanceof foundry.dice.terms.DiceTerm)
			.reduce((sum: number, term: any) => sum + (term.total ?? 0), 0);

		const weightRoll = await new Roll(weightFormula, {
			...rollData,
			heightRoll: diceTotal,
		}).evaluate();

		const inches = Math.round(heightRoll.total ?? 0);
		const pounds = Math.round(weightRoll.total ?? 0);

		await heightRoll.toMessage({
			speaker,
			flavor: _loc('A5E.details.heightWeightSpecific', {
				type: _loc('A5E.details.height'),
			}),
		});
		await weightRoll.toMessage({
			speaker,
			flavor: _loc('A5E.details.heightWeightSpecific', {
				type: _loc('A5E.details.weight'),
			}),
		});

		await this.update({
			'system.details.height': `${Math.floor(inches / 12)}' ${inches % 12}"`,
			'system.details.weight': `${pounds} lbs.`,
		} as any);
	}

	/** Gets the total supply from items and supply field */
	get totalSupply() {
		if (!this.isChar()) return 0;
		const actor = this as Actor.OfType<'character'>;

		const base = actor.system.supply ?? 0;
		const supplyCount = actor.items.reduce((acc, item) => {
			if (item.type !== 'object') return acc;
			if (item.system.supply && item.system.equippedState) {
				acc += item.system.quantity ?? 1;
			}

			return acc;
		}, 0);

		return base + supplyCount;
	}

	/** @deprecated  */
	get supply() {
		return this.totalSupply;
	}

	/** ---------------------------------- */
	// Getters (NPC)
	/** ---------------------------------- */
	get hitPointFormula() {
		if (this.type !== 'npc') return '';
		const actor = this as Actor.OfType<'npc'>;

		const { hitDice } = actor.system.attributes;
		const { mod } = actor.system.abilities.con;

		let hitDiceCount = 0;
		const parts: string[] = [];

		// @ts-expect-error
		Object.entries(hitDice ?? {}).forEach(([dieSize, { total: diceQuantity }]) => {
			if (!diceQuantity) return;

			parts.push(`${diceQuantity}${dieSize}`);
			hitDiceCount += diceQuantity;
		});

		if (hitDiceCount === 0) return '';
		return `${parts.join(' + ')} + ${hitDiceCount * mod}`;
	}

	/** ---------------------------------- */
	// Getters (Party)
	/** ---------------------------------- */

	/** ================================================================= */
	// Generators
	/** ================================================================= */

	/** Get Applicable effects on the actor */
	override *allApplicableEffects() {
		for (const effect of this.effects) yield effect;

		for (const item of this.items) {
			for (const effect of item.effects) {
				if (effect.transfer || effect.type === 'passive') yield effect;
			}
		}
	}

	/** ================================================================= */
	// Data Preparation Methods
	/** ================================================================= */

	/**
	 * @inheritdoc
	 */
	protected override _initialize(options?: FDoc.InitializeOptions) {
		// Unset Managers
		this.BonusesManager = null!;
		this.HitDiceManager = null!;
		this.grants = null!;
		this.spellBooks = null!;

		if (this.type === 'character') {
			this.classAutomationFlags = {};
		}

		super._initialize(options);
	}

	/**
	 * Sets the order of when to prepare data.
	 */
	override prepareData() {
		// Clear cached values
		this._lazy = {
			classes: undefined,
		};

		// Identify which special statuses had been active
		const specialStatuses = new Map();
		for (const statusId of Object.values(CONFIG.specialStatusEffects)) {
			specialStatuses.set(statusId, this.statuses.has(statusId));
		}

		const isTypeData = this.system instanceof foundry.abstract.TypeDataModel;

		// @ts-expect-error
		if (isTypeData) this.system?.prepareBaseData();
		this.prepareBaseData();

		this.prepareEmbeddedDocuments();

		// Initialize Grants
		if (this.isChar()) this.grants = new ActorGrantsManager(this);

		// @ts-expect-error
		if (isTypeData) this.system?.prepareDerivedData();
		this.prepareDerivedData();

		// Initialize the SpellBooks
		if (this.isCreature()) {
			this.spellBooks = new SpellBookManager(this);
			this.spellBooks.forEach((spellBook) => {
				spellBook.prepareBaseData();
			});
		}

		// Apply Derived effects after armor class data
		this.applyActiveEffects('final');
		this.dropImmuneStatuses();
		if (this.isCreature()) this.prepareArmorClass();

		// Apply special statuses that changed to active tokens
		let tokens: Token[];
		for (const [statusId, wasActive] of specialStatuses) {
			const isActive = this.statuses.has(statusId);
			if (isActive === wasActive) continue;
			// @ts-expect-error
			tokens ??= this.getDependentTokens({ scenes: canvas.scene })
				.filter((t) => t.rendered)
				.map((t) => t.object);

			// @ts-expect-error
			for (const token of tokens) token._onApplyStatusEffect(statusId, isActive);
		}
	}

	/** Rebuilds statuses without those the actor is immune to */
	protected dropImmuneStatuses() {
		const manager = game.a5e.ConditionManager;
		this.statuses.clear();

		for (const effect of this.allApplicableEffects()) {
			// Restore from source so a status returns when immunity ends
			if (effect.type !== 'condition') {
				effect.statuses.clear();
				for (const statusId of effect._source.statuses) {
					if (!manager.isImmune(this, statusId)) effect.statuses.add(statusId);
				}
			}

			if (!effect.active) continue;
			for (const statusId of effect.statuses) this.statuses.add(statusId);
		}
	}

	override prepareEmbeddedDocuments() {
		super.prepareEmbeddedDocuments();

		const objects = this.itemTypes.object;
		this.inventory = new ActorInventory(this, objects);

		this.prepareDataFromItems();
	}

	/** Prepare data from items */
	protected prepareDataFromItems() {
		for (const item of this.items) {
			item.prepareSiblingData?.();
		}

		for (const item of this.items) {
			item.prepareActorData?.();
		}
	}

	/** ================================================================= */
	// Base Data Prep Methods
	/** ================================================================= */

	/**
	 * Prepare base data for the actor.
	 */
	override prepareBaseData() {
		super.prepareBaseData();
		this._clearData();

		// Call Sub Methods
		if (this.isCreature()) this.prepareCreatureBaseData();
		if (this.isFollower()) this.prepareFollowerBaseData();
		if (this.isVehicle()) this.prepareVehicleBaseData();
		if (this.isParty()) this.preparePartyBaseData();
	}

	/** Prepares base data for vehicles */
	prepareVehicleBaseData(this: Actor.OfType<'vehicle'>) {
		this.BonusesManager = new BonusesManager(this as unknown as Creature);
	}

	/** Prepares base data for followers */
	prepareFollowerBaseData(this: Actor.OfType<'follower'>) {
		this.BonusesManager = new BonusesManager(this as unknown as Creature);
	}

	/** Prepares common base data for creatures */
	prepareCreatureBaseData(this: Creature) {
		// Register Managers
		this.BonusesManager = new BonusesManager(this);

		// Add AC data to the actor.
		// @ts-expect-error
		this.system.attributes.ac.changes = {
			override: null,
			bonuses: { components: [], value: 0 },
		};

		this.mirrorConditionLevels();

		// Call Sub Methods
		if (this.type === 'character') this.prepareCharBaseData();
		if (this.type === 'npc') this.prepareNPCBaseData();
	}

	/** Mirrors condition levels into `system.attributes`, runs in the base constructor so not `#` */
	mirrorConditionLevels(this: Creature) {
		const conditions = game.a5e.ConditionManager.conditions;

		for (const id of CONFIG.A5E.conditionLevelAttributes) {
			const condition = conditions.get(id);
			if (!condition) continue;

			const effect = this.effects.get(condition._id);
			(this.system.attributes as any)[id] =
				effect?.type === 'condition' ? (effect.system as any).level.value : 0;
		}
	}

	prepareCharBaseData(this: Actor.OfType<'character'>) {
		if (this.type !== 'character') return;

		const automationAvailable = Object.keys(this.classes ?? {}).length > 0;
		this.automationAvailable = automationAvailable;

		this.classAutomationFlags = {
			classes: this.getFlag('a5e', 'automateClasses') ?? automationAvailable ?? false,
			hitDice: this.getFlag('a5e', 'automateHitDice') ?? automationAvailable ?? false,
			hitPoints: this.getFlag('a5e', 'automateHitPoints') ?? automationAvailable ?? false,
			spellResources: this.getFlag('a5e', 'automateSpellResources') ?? automationAvailable ?? false,
		};

		this.prepareLevelData();

		// Calculate the proficiency bonus for the character with a minimum value of 2.
		this.system.attributes.prof = Math.max(2, Math.floor((this.levels.character + 7) / 4));
	}

	prepareNPCBaseData(this: Actor.OfType<'npc'>) {}

	preparePartyBaseData(this: Actor.OfType<'party'>) {
		this.members = [...this.system.details.members]
			.map((m) => fromUuidSync(m))
			.filter((m) => m instanceof ActorA5E && m.isCreature())
			.sort((a, b) => a.name.localeCompare(b.name));
	}

	/** ---------------------------------- */
	//  Base Data Prep (Char)
	/** ---------------------------------- */

	/**
	 * Prepares detailed level data for the actor.
	 */
	prepareLevelData(this: Actor.OfType<'character'>) {
		const classes = this.items.filter((item) => item.type === 'class');

		if (!this.classAutomationFlags.classes) {
			this.levels = {
				character: this.system.details.level,
				classes: {},
			};

			return;
		}

		const levelData = Object.values(classes ?? {}).reduce(
			(acc, cls) => {
				const level = cls.system.classLevels;
				if (!level) return acc;

				acc.classes[cls.system.slug || cls.name.slugify({ strict: true })] = level;
				acc.character += level;
				return acc;
			},
			{ character: 0, classes: {} },
		);

		this.levels = levelData;
	}

	/** ================================================================= */
	// Derived Data Prep Methods
	/** ================================================================= */

	/**
	 * Prepares derived data for the actor.
	 */
	override prepareDerivedData() {
		super.prepareDerivedData();

		if (this.isCreature()) this.prepareCreatureDerivedData();
		if (this.isVehicle()) this.prepareVehicleDerivedData();
	}

	/** Prepares derived data for vehicles */
	prepareVehicleDerivedData(this: Actor.OfType<'vehicle'>) {
		const { abilities, attributes, details } = this.system;
		const isSpace = details.terrain === 'space';

		const driverAbilities = this.driver?.system?.abilities as Record<string, any> | undefined;
		const driverScore = (key: string) => driverAbilities?.[key]?.value ?? 0;

		abilities.dex.value = driverScore('dex');

		if (isSpace) {
			abilities.str.value = driverScore('str');
			abilities.con.value = driverScore('con');
			abilities.wis.value = 10;
		}

		Object.values(abilities).forEach((ability: any) => {
			const mod = Math.floor((ability.value - 10) / 2);

			ability.mod = mod;
			ability.check.mod = mod;
			ability.check.deterministicBonus = mod;
			ability.save.mod = mod;
			ability.save.deterministicBonus = mod;
		});

		// Hit points
		attributes.hp.max = attributes.hp.baseMax + attributes.hp.bonus;

		// Armor class
		const baseAC = getDeterministicBonus(
			`${attributes.ac.baseFormula}` || '10',
			this.getRollData(),
		);
		const driverDexMod =
			attributes.ac.addDriverDex && isSpace ? Math.floor((driverScore('dex') - 10) / 2) : 0;

		attributes.ac.value = Number.parseInt(String((baseAC ?? 10) + driverDexMod), 10) || 10;
	}

	static readonly COLLISION_FORMULAS: Record<string, string> = {
		sm: '1d6',
		med: '2d6',
		lg: '4d6',
		huge: '8d6',
		grg: '12d6',
		titan: '16d6',
	};

	static readonly VEHICLE_SIZE_DEFAULT_PATHS: Record<string, 'str' | 'con' | 'passengers'> = {
		'system.abilities.str.value': 'str',
		'system.abilities.con.value': 'con',
		'system.passengers.max': 'passengers',
	};

	static getVehicleSizeDefaults(size: string) {
		return CONFIG.A5E.vehicleSizeDefaults[size as 'lg'] ?? CONFIG.A5E.vehicleSizeDefaults.lg;
	}

	get sizeCollisionFormula(): string {
		if (!this.isVehicle()) return '';
		return ActorA5E.COLLISION_FORMULAS[this.system.traits.size] ?? ActorA5E.COLLISION_FORMULAS.lg;
	}

	get defaultCollisionFormula(): string {
		if (!this.isVehicle()) return '';
		return this.system.collisionFormula?.trim() || this.sizeCollisionFormula;
	}

	async rollCollision(this: Actor.OfType<'vehicle'>, formula?: string) {
		if (!this.isOwner) return null;

		let rollFormula = formula;

		if (!rollFormula) {
			const result = await foundry.applications.api.DialogV2.prompt({
				window: { title: _loc('A5E.vehicle.collision.title', { name: this.name }) },
				classes: ['a5e-dialog'],
				content: `
					<div class="form-group">
						<label>${_loc('A5E.vehicle.collision.damage')}</label>
						<div class="form-fields">
							<input type="text" name="formula" value="${this.defaultCollisionFormula}" autofocus>
						</div>
					</div>`,
				ok: {
					label: _loc('A5E.vehicle.collision.roll'),
					icon: '',
					callback: (_event: Event, button: HTMLButtonElement) =>
						((button.form as HTMLFormElement).elements as any).formula.value as string,
				},
				rejectClose: false,
			} as any);

			rollFormula = (result as string | null)?.trim();
		}

		if (!rollFormula) return null;

		if (!Roll.validate(rollFormula)) {
			ui.notifications.warn(_loc('A5E.vehicle.collision.invalidFormula'));
			return null;
		}

		const damageType = 'bludgeoning';
		const roll = await new CONFIG.Dice.DamageRoll(rollFormula, this.getRollData()).evaluate({
			allowInteractive: false,
		});

		const label = _loc('A5E.damage.labels.specific', {
			damageType: _loc(CONFIG.A5E.damageTypes[damageType]),
		});

		const chatData = {
			author: game.user?.id,
			speaker: ChatMessage.getSpeaker({ actor: this as any }),
			sound: CONFIG.sounds.dice,
			rolls: [roll],
			system: {
				actorId: this.uuid,
				actorName: this.name,
				img: this.token?.texture.src ?? this.img,
				rollData: [
					{
						canCrit: false,
						critRoll: roll,
						damageType,
						label,
						userLabel: _loc('A5E.vehicle.collision.label'),
						type: 'damage',
					},
				],
				rollType: 'damage',
			},
			type: 'roll',
		};

		// @ts-expect-error
		ChatMessage.applyMode(chatData, game.settings.get('core', 'messageMode'));
		// @ts-expect-error
		await ChatMessage.create(chatData);

		await (this as any).applyDamage(roll.total ?? 0, damageType);
		return roll;
	}

	/** Prepares derived data for creatures */
	prepareCreatureDerivedData(this: Creature) {
		const actorData = this.system;

		// Add base bonuses for abilities
		Object.entries(actorData.abilities).forEach(([abilityKey, ability]) => {
			const value = getDeterministicBonus(
				[ability.value, this.BonusesManager?.getAbilityBonusesFormula(abilityKey, 'base').trim()]
					.filter(Boolean)
					.join(' + '),
			);

			ability.value = value ?? ability.value;
		});

		// Calculate the base ability modifier for each ability score.
		Object.values(actorData.abilities).forEach((ability) => {
			// @ts-expect-error
			const baseMod = Math.floor((ability.value - 10) / 2);

			ability.check.mod = baseMod;
			ability.save.mod = baseMod + (ability.save.proficient ? actorData.attributes.prof : 0);
		});

		/**
		 * Calculate the deterministic bonuses for each ability score.
		 *
		 * IMPORTANT: This step cannot be combined into the previous forEach; otherwise, deterministic
		 *            bonuses will be unable to refer to modifiers from subsequent ability scores.
		 */
		Object.entries(actorData.abilities).forEach(([abilityKey, ability]) => {
			['check', 'save'].forEach((key) => {
				let deterministicBonus: number;

				try {
					deterministicBonus = getDeterministicBonus(
						[
							ability[key].mod,
							// @ts-expect-error
							this.BonusesManager?.getAbilityBonusesFormula(abilityKey, key).trim(),
						]
							.filter(Boolean)
							.join(' + '),
						this.getRollData(),
					);
				} finally {
					// Fall back to the base ability mod if no bonus could be calculated.
					// @ts-expect-error
					ability[key].deterministicBonus = deterministicBonus ?? ability[key].mod;
				}
			});
		});

		try {
			actorData.attributes.maneuverDC = getDeterministicBonus(
				[
					8,
					actorData.attributes.prof,
					actorData.bonuses.maneuverDC,
					Math.max(actorData.abilities.str.check.mod, actorData.abilities.dex.check.mod),
				].join(' + '),
				this.getRollData(),
			);
		} catch {
			// eslint-disable-next-line no-console
			console.error(`Failed to calculate a maneuver DC for ${this.name}`);
			// @ts-expect-error
			actorData.attributes.maneuverDC = null;
		}

		try {
			// @ts-expect-error
			actorData.attributes.spellDC = getDeterministicBonus(
				[
					8,
					actorData.attributes.prof,
					actorData.bonuses?.spellDC || 0,
					actorData.abilities[actorData.attributes.spellcasting || 'int'].check.mod,
				].join(' + '),
				this.getRollData(),
			);
		} catch {
			console.error(`Failed to calculate a spell DC for ${this.name}`);
			// @ts-expect-error
			actorData.attributes.spellDC = null;
		}

		this.prepareHitPointBonuses();
		this.prepareSkills();
		this.prepareMovement();
		this.prepareSenses();
		this.prepareCarryingCapacity();

		foundry.utils.setProperty(this, 'system.attributes.ac.changes', this.prepareArmorChanges());

		// Call Sub Methods
		if (this.type === 'character') this.prepareCharDerivedData();
		if (this.type === 'npc') this.prepareNPCDerivedData();
	}

	prepareCarryingCapacity(this: Creature) {
		const { value, ability, bulkyBonus } = calculateCarryCapacity(this);

		this.system.attributes.carryingCapacity.value = value;
		this.carryingCapacity = { ability, bulkyBonus };
	}

	prepareCharDerivedData(this: Actor.OfType<'character'>) {
		this.HitDiceManager = new HitDiceManager(this, this.classAutomationFlags.hitDice);

		const actorData = this.system;

		actorData.attributes.attunement.current = this.items.reduce((acc, curr) => {
			const { requiresAttunement, attuned } = curr.system;
			return requiresAttunement && attuned ? acc + 1 : acc;
		}, 0);

		// Update Hit Dice based on manager
		this.system.attributes.hitDice = foundry.utils.mergeObject(
			this.system.attributes.hitDice,
			this.HitDiceManager.bySize,
		);

		foundry.utils.setProperty(actorData, 'attributes.exertion.max', this.prepareMaxExertion());
		foundry.utils.setProperty(
			actorData,
			'attributes.favorPoints.max',
			this.system.abilities.cha.mod,
		);

		this.prepareHitPoints();
		this.prepareSpellResources();
		this.prepareResources();
		this.prepareRollOverrides();
	}

	prepareNPCDerivedData(this: Actor.OfType<'npc'>) {
		this.HitDiceManager = new HitDiceManager(this, false);

		const { baseMax: baseHP, bonus: bonusHP } = this.system.attributes.hp;
		this.system.attributes.hp.max = baseHP + bonusHP;

		this.prepareHitPointBonuses();
	}

	/** ---------------------------------- */
	//  Derived Data Prep (Creature)
	/** ---------------------------------- */

	prepareArmorClass(this: Creature) {
		// @ts-expect-error
		const changes = this.system.attributes.ac.changes ?? {};

		// Add Base to changes
		let name = 'Natural Armor';
		const baseAC = getDeterministicBonus(
			`${this.system.attributes.ac.baseFormula}` || '10 + @dex.mod',
			this.getRollData(),
		);

		// Check for complete override of AC
		const valueOverride = foundry.utils.getProperty(this.overrides, 'system.attributes.ac.value');
		if (valueOverride !== null && valueOverride !== undefined) {
			const effectOverride = [...this.allApplicableEffects()].findLast(
				(effect) =>
					effect.system.changes.some((change) => change.key.includes('ac.value')) &&
					!effect.isSuppressed,
			);

			const tempFinalAC = (changes.override?.value ?? baseAC) + changes.bonuses.value;
			foundry.utils.mergeObject(this.system.attributes.ac, {
				changes,
				value: Number.parseInt(tempFinalAC, 10) || 10,
			});

			const overrideChange = ActiveEffectA5E.applyChange(
				this,
				effectOverride?.system?.changes?.find?.((change) => change.key.includes('ac.value')),
				{ replacementData: this.getRollData(), modifyTarget: true },
			);

			const overrideValue = Object.values(overrideChange)?.[0] ?? valueOverride;

			name = effectOverride?.name ?? name;
			changes.override = {
				name,
				mode: CONFIG.A5E.ARMOR_MODES.OVERRIDE,
				value: overrideValue,
			};
			changes.bonuses = {
				components: [],
				value: 0,
			};
		}

		// Check for baseArmor override
		const overrideProperty = foundry.utils.getProperty(
			this.overrides,
			'system.attributes.ac.baseFormula',
		);
		if (overrideProperty && !valueOverride) {
			const effectOverride = this.actorEffects.findLast(
				(effect) =>
					effect.system.changes.some((change) => change.key.includes('ac.baseFormula')) &&
					!effect.isSuppressed,
			);

			name = effectOverride?.name ?? name;
			changes.override = {
				name,
				mode: CONFIG.A5E.ARMOR_MODES.OVERRIDE,
				value: baseAC,
			};
		}

		changes.override ??= {
			name: 'Natural Armor',
			mode: CONFIG.A5E.ARMOR_MODES.OVERRIDE,
			formula: this.system.attributes.ac.baseFormula,
			value: baseAC,
		};

		// Calculate the final AC value.
		const finalAC = (changes.override?.value ?? baseAC) + changes.bonuses.value;

		foundry.utils.mergeObject(this.system.attributes.ac, {
			changes,
			value: Number.parseInt(finalAC, 10) || 10,
		});
	}

	determineDefenseConfiguration(this: Creature) {
		// const currentStr = this.system.abilities.str.value;
		return this.items.reduce(
			(acc, item) => {
				if (item.system.equippedState !== CONFIG.A5E.EQUIPPED_STATES.EQUIPPED) return acc;

				const { formula } = item.system.ac ?? {};
				if (!formula) return acc;

				if (item.system.objectType === 'armor') acc.hasArmor = true;
				else if (item.system.objectType === 'shield') acc.hasShield = true;

				return acc;
			},
			{ hasArmor: false, hasShield: false },
		);
	}

	prepareArmorChanges(this: Creature) {
		// const currentStr = this.system.abilities.str.value;
		const { hasArmor, hasShield } = this.determineDefenseConfiguration();

		const changes = this.items.reduce(
			(acc, item) => {
				const { formula, mode, requiresUnarmored, requiresNoShield } = item.system.ac ?? {};
				if (!formula) return acc;

				if (item.type === 'feature' && mode === CONFIG.A5E.ARMOR_MODES.OVERRIDE && hasArmor)
					return acc;
				if ((requiresUnarmored && hasArmor) || (requiresNoShield && hasShield)) return acc;

				if (
					item.type === 'object' &&
					item.system.equippedState !== CONFIG.A5E.EQUIPPED_STATES.EQUIPPED
				)
					return acc;

				if (item.system.objectType === 'armor') {
					const isUnderArmor = item.system.materialProperties.includes('underarmor');
					if (isUnderArmor && acc.override) return acc;
				}

				const value = getDeterministicBonus(formula, this.getRollData()) ?? 0;
				const change = {
					name: item.name,
					id: item.uuid,
					mode,
					value,
				};

				// @ts-expect-error
				if (mode === CONFIG.A5E.ARMOR_MODES.OVERRIDE) acc.override = change;
				// @ts-expect-error
				else if (item.system.objectType === 'shield' && value > (acc.shield?.value ?? 0)) {
					// @ts-expect-error
					acc.shield = change;
					// @ts-expect-error
				} else acc.bonuses.push(change);

				return acc;
			},
			{ override: null, shield: null, bonuses: [] },
		);

		if (changes.shield) changes.bonuses.unshift(changes.shield);
		// @ts-expect-error
		delete changes.shield;

		// Bring reduced changes in line with the expected format
		const bonuses = changes.bonuses.reduce((acc, { value }) => acc + value, 0);
		// @ts-expect-error TODO: Fix this type error
		changes.bonuses = { components: changes.bonuses, value: bonuses };

		return changes;
	}

	/** Prepare hit point bonuses for the actor. */
	prepareHitPointBonuses(this: Creature) {
		const { max } = this.system.attributes.hp;

		const bonus = getDeterministicBonus(
			this.BonusesManager.getHitPointsBonusFormula(),
			this.getRollData(),
		);

		foundry.utils.setProperty(this, 'system.attributes.hp.max', (max || 0) + bonus);
	}

	/** Prepare skill data for the actor. */
	prepareSkills(this: Creature) {
		const actorData = this.system;
		const proficiencyBonus = actorData.attributes.prof;
		const jackOfAllTrades = this.flags?.a5e?.jackOfAllTrades;

		Object.entries(actorData.skills).forEach(([skillKey, skill]) => {
			if (skill.proficient === 2) skill.mod = proficiencyBonus * 2;
			else if (skill.proficient) skill.mod = proficiencyBonus;
			else if (jackOfAllTrades) skill.mod = Math.floor(proficiencyBonus / 2);
			else skill.mod = 0;

			if (skill.ability.startsWith('@attributes.spellcasting')) {
				skill.ability = actorData.attributes.spellcasting;
			}

			// Set Default Skill Ability if not set
			if (!skill.ability) {
				skill.ability = CONFIG.A5E.skillDefaultAbilities[skillKey];
			}
		});

		// Prepare skill expertise die
		const grants = this.grants
			?.byType('expertiseDice')
			.filter((g) => g.applied?.expertiseType === 'skill');

		Object.entries(actorData.skills).forEach(([key, skill]) => {
			const baseDie = skill.expertiseDice ?? 0;
			const expertiseDice = (grants ?? []).reduce((acc, grant) => {
				const { expertiseCount, selected } = grant.applied;
				if (!selected.includes(key)) return acc;

				// Update Expertise Source
				const source = grant.item?.name || grant.name;
				skill.expertiseDieSources?.sources.push(source);

				return Math.clamp(acc + Number(expertiseCount), 0, 5);
			}, baseDie);

			skill.expertiseDice = expertiseDice;
		});

		// Prepare skill mod
		Object.entries(actorData.skills).forEach(([key, skill]) => {
			const skillName = _loc(CONFIG.A5E.skills[key]);

			let deterministicBonus = 0;

			try {
				deterministicBonus = getDeterministicBonus(
					[
						skill.mod,
						this.BonusesManager?.getSkillBonusesFormula(key, skill.ability, 'check', true),
					]
						.filter(Boolean)
						.join(' + '),
					this.getRollData(),
				);
			} catch {
				console.error(`Couldn't calculate a ${skillName} modifier for ${this.name}`);
			}

			skill.deterministicBonus = deterministicBonus ?? skill.mod;

			try {
				skill.passive = this._calculatePassiveScore(key, skill);
			} catch (_e) {
				console.error(`Couldn't calculate a ${skillName} passive score for ${this.name}`);
				// @ts-expect-error
				skill.passive = null;
			}
		});
	}

	/**  Calculate passive score for this actor. */
	_calculatePassiveScore(skillKey: string, skill) {
		const rollData = this.getRollData();

		return getDeterministicBonus(
			[
				10,
				skill.mod,
				// @ts-expect-error
				rollData.abilities[skill.ability]?.check?.deterministicBonus ?? 0,
				this.BonusesManager?.getSkillBonusesFormula(skillKey, skill.ability, 'passive', false),
			]
				.filter(Boolean)
				.join(' + '),
			rollData,
		);
	}

	/** Prepare movement data taking into account any bonuses. */
	prepareMovement(this: Creature) {
		const { movement } = this.system.attributes;

		const movementKeys = Object.keys(movement);
		const deferApplication: string[] = [];

		// @ts-expect-error
		for (const [type, { distance }] of Object.entries(movement)) {
			const bonusFormula = this.BonusesManager?.getMovementBonusFormula(type);
			if (!bonusFormula) continue;

			if (movementKeys.some((k) => bonusFormula.includes(k))) {
				deferApplication.push(type);
				continue;
			}

			const bonus = getDeterministicBonus(bonusFormula, this.getRollData());
			if (!bonus) continue;
			this.system.attributes.movement[type].distance = distance + bonus;
		}

		// Apply deferred bonuses
		deferApplication.forEach((type) => {
			const bonusFormula = this.BonusesManager?.getMovementBonusFormula(type);
			if (!bonusFormula) return;

			const bonus = getDeterministicBonus(bonusFormula, this.getRollData());
			if (!bonus) return;
			this.system.attributes.movement[type].distance = movement[type].distance + bonus;
		});
	}

	/** Prepare senses data taking into account any bonuses.
	 */
	prepareSenses(this: Creature) {
		const { senses } = this.system.attributes;

		const sensesKeys = Object.keys(senses);
		const deferApplication: string[] = [];

		for (const [type, { distance }] of Object.entries(senses)) {
			const bonusFormula = this.BonusesManager?.getSensesBonusFormula(type);
			if (!bonusFormula) continue;

			if (bonusFormula === 'unlimited') {
				this.system.attributes.senses[type].distance = 0;
				this.system.attributes.senses[type].unit = 'unlimited';
				continue;
			}

			if (sensesKeys.some((k) => bonusFormula.includes(k))) {
				deferApplication.push(type);
				continue;
			}

			const bonus = getDeterministicBonus(bonusFormula, this.getRollData());
			if (!bonus) continue;
			this.system.attributes.senses[type].distance = distance + bonus;
		}

		// Apply deferred bonuses
		deferApplication.forEach((type) => {
			const bonusFormula = this.BonusesManager?.getSensesBonusFormula(type);
			if (!bonusFormula) return;

			const bonus = getDeterministicBonus(bonusFormula, this.getRollData());
			if (!bonus) return;
			this.system.attributes.senses[type].distance = senses[type].distance + bonus;
		});
	}

	/** ---------------------------------- */
	//  Derived Data Prep (Char)
	/** ---------------------------------- */

	/** Prepare the maximum exertion available to a char */
	prepareMaxExertion(this: Actor.OfType<'character'>) {
		const { max: baseMax } = this.system.attributes.exertion;
		if (!this.automationAvailable) return baseMax;

		let max = 0;

		// Get best pool type from actor grants
		const pools = this.grants?.byType('exertion').reduce((acc, grant) => {
			if (grant.applied.exertionType === 'pool') acc.push(grant.config.poolType);
			return acc;
		}, [] as string[]);

		if (pools.length === 0) max = baseMax;
		else if (pools.includes('doubleProf')) max = this.system.attributes.prof * 2;
		else if (pools.includes('prof')) max = this.system.attributes.prof;
		else max = baseMax;

		// Add bonuses
		const bonuses =
			getDeterministicBonus(this.BonusesManager?.getExertionBonusFormula(), this.getRollData()) ??
			0;

		return max + bonuses;
	}

	/** Prepare Hit Points for a char */
	prepareHitPoints(this: Actor.OfType<'character'>) {
		if (!this.classAutomationFlags.hitPoints) {
			const { baseMax: baseHP, bonus: bonusHP } = this.system.attributes.hp;
			this.system.attributes.hp.max = baseHP + bonusHP;
			this.prepareHitPointBonuses();
			return;
		}

		const { classes } = this;
		const bonusHP = this.system.attributes.hp.bonus ?? 0;
		const maxHP = Object.values(classes ?? {}).reduce((acc, cls) => acc + cls.maxHP, 0);
		const conMod = (this.system.abilities.con.check.mod ?? 0) * this.levels.character;

		this.system.attributes.hp.max = maxHP + conMod + bonusHP;
		this.prepareHitPointBonuses();
	}

	/** Prepare Spell Resources for a char */
	prepareSpellResources(this: Actor.OfType<'character'>) {
		const actorData = this.system;
		const { classes } = this;
		const { spellResources } = actorData;

		// Handle no automation option
		if (!this.classAutomationFlags.spellResources) {
			// @ts-expect-error
			Object.entries(spellResources.slots).forEach(([level, { override }]) => {
				actorData.spellResources.slots[level].max = override || 0;
			});

			actorData.spellResources.points.max = spellResources.points.override || 0;
			// @ts-expect-error
			actorData.spellResources.inventions.max = spellResources.inventions.override || 0;
			// @ts-expect-error
			actorData.spellResources.artifactCharges.max = spellResources.artifactCharges.override || 0;

			return;
		}

		// Reset max values
		Object.entries(spellResources.slots).forEach(([level]) => {
			actorData.spellResources.slots[level].max = 0;
		});
		actorData.spellResources.points.max = 0;
		// @ts-expect-error
		actorData.spellResources.inventions.max = 0;
		// @ts-expect-error
		actorData.spellResources.artifactCharges.max = 0;

		const grantedResources = {
			slots: [] as Item.OfType<'class'>[],
			additionalSlots: [] as Item.OfType<'class'>[],
			points: [] as Item.OfType<'class'>[],
			inventions: [] as Item.OfType<'class'>[],
			artifactCharges: [] as Item.OfType<'class'>[],
		};

		Object.values(classes ?? {}).forEach((cls) => {
			const { progressionType, resource } = cls?.casting ?? {};
			if (!progressionType) return;

			if (progressionType === 'multiplier') grantedResources.slots.push(cls);
			else if (resource === 'artifactCharges') grantedResources.artifactCharges.push(cls);
			else if (resource === 'inventions') grantedResources.inventions.push(cls);
			else if (resource === 'points') grantedResources.points.push(cls);
			else if (resource === 'slots') grantedResources.additionalSlots.push(cls);
		});

		// Handle single typed classes
		if (grantedResources.slots.length === 1) {
			const cls = grantedResources.slots[0];
			const { slots: classSlots } = cls.casting!;

			Object.entries(classSlots ?? {}).forEach(([level, slotCount]) => {
				const { max, override } = actorData.spellResources.slots[level];
				actorData.spellResources.slots[level].max = override || (max || 0) + (slotCount || 0);
			});
		}

		if (grantedResources.points.length === 1) {
			const cls = grantedResources.points[0];
			const { points } = cls.casting!;
			const { max, override } = actorData.spellResources.points;

			actorData.spellResources.points.max = override || (max || 0) + (points || 0);
		}

		if (grantedResources.inventions.length === 1) {
			const cls = grantedResources.inventions[0];
			const { inventions } = cls.casting!;
			// @ts-expect-error
			const { max, override } = actorData.spellResources.inventions;

			// @ts-expect-error
			actorData.spellResources.inventions.max = override || (max || 0) + (inventions || 0);
		}

		if (grantedResources.artifactCharges.length === 1) {
			const cls = grantedResources.artifactCharges[0];
			const { charges } = cls.casting!;
			// @ts-expect-error
			const { max, override } = actorData.spellResources.artifactCharges;
			// @ts-expect-error
			actorData.spellResources.artifactCharges.max = override || (max || 0) + (charges || 0);
		}

		// Handle multi classed spellcasting for slots
		if (grantedResources.slots.length > 1) {
			const total = grantedResources.slots.reduce((acc, cls) => {
				const { classLevels } = cls;

				const progressionConfig = CONFIG.A5E.casterProgression[cls.casting!.casterType];
				if (!progressionConfig) return acc;

				let roundFunc = Math.floor;
				if (progressionConfig.roundUp && progressionConfig.roundUpMulti) roundFunc = Math.ceil;
				return acc + roundFunc(classLevels * progressionConfig.multiplier);
			}, 0);

			CONFIG.A5E.SPELL_SLOT_TABLE[total].forEach((slotCount, idx) => {
				const { max, override } = actorData.spellResources.slots[idx + 1];
				actorData.spellResources.slots[idx + 1].max = override || (max || 0) + (slotCount || 0);
			});
		}

		// Handle multi classed spellcasting for points
		if (grantedResources.points.length > 1) {
			// TODO: Class Documents - Based on Base reference table

			// Add mode handling
			grantedResources.points.forEach((cls) => {
				// TODO: Class Documents - Update to remove warlockA5E in the future
				const { points, multiclassMode } = cls.casting!;
				if (multiclassMode !== 'ADD') return;

				const { max, override } = actorData.spellResources.points;
				actorData.spellResources.points.max = override || (max || 0) + (points || 0);
			});
		}

		// Add additional spell slots
		grantedResources.additionalSlots.forEach((cls) => {
			const { slots } = cls.casting!;

			Object.entries(slots ?? {}).forEach(([level, slotCount]) => {
				const { max, override } = actorData.spellResources.slots[level];
				actorData.spellResources.slots[level].max = override || (max || 0) + (slotCount || 0);
			});
		});

		// Apply overrides even when no class grants the resource
		Object.values(actorData.spellResources.slots).forEach((slot: any) => {
			slot.max = slot.override || slot.max || 0;
		});

		const { points, inventions, artifactCharges } = actorData.spellResources as any;

		[points, inventions, artifactCharges].forEach((resource) => {
			resource.max = resource.override || resource.max || 0;
		});

		// @ts-expect-error
		actorData.spellResources.maxSpellLevel = Object.values(classes).reduce((acc, cls) => {
			const { maxLevel } = cls?.casting ?? {};
			if (!maxLevel) return acc;

			acc[cls.slug] = maxLevel;
			return acc;
		}, {});
	}

	/** Prepare Resources for a char */
	prepareResources(this: Actor.OfType<'character'>) {
		const grants = this.grants?.byType('resource') ?? [];

		const PRIORITY = {
			class: 0,
			archetype: 1,
			feature: 2,
		};

		// Sort these based on priority
		grants.sort((a, b) => {
			return (PRIORITY[a.item?.type] ?? 0) - (PRIORITY[b.item?.type] ?? 0);
		});

		const resources = this._source.system.resources;

		grants.forEach((grant) => {
			const slug = grant.config.slug || grant.name.slugify({ strict: true });

			const item = grant.item!;
			let levelType = 'class';
			if (item.type === 'feature') levelType = 'character';
			else levelType = 'class';

			const level =
				levelType === 'character' ? this.levels.character : (this.levels.classes[item.slug] ?? 1);

			let config: Record<string, any> = {};

			if (grant.config.type === 'dice') {
				const reference = grant.config.reference
					.filter((l) => l.level <= level)
					.sort((a, b) => a.level - b.level)
					.at(-1);

				config = {
					defaultDie: {
						size: reference?.size ?? 1,
						denom: reference?.denom ?? 4,
					},
					max: reference?.max ?? '',
					per: reference?.per ?? 'longRest',
					consumeType: grant.config.consumeType || 'none',
					useType: grant.config.useType ?? 'decrement',
				};

				if (grant.config.consumeType === 'none') {
					config.size = reference?.size ?? 1;
					config.denom = reference?.denom ?? 4;
				}
			} else if (grant.config.type === 'uses') {
				const reference = grant.config.reference
					.filter((l) => l.level <= level)
					.sort((a, b) => a.level - b.level)
					.at(-1);

				config = {
					per: reference?.per ?? 'longRest',
					max: reference?.max ?? '',
				};
			}

			const resource = foundry.utils.mergeObject(resources[slug] ?? {}, {
				name: grant.name,
				slug,
				type: grant.config.type,
				...config,
			});

			this.system.resources[slug] = new RESOURCE_DATA_TYPES[resource.type](resource, {
				parent: this,
			});

			this.system.resources[slug].grantedBy = grant.item?.uuid;
		});
	}

	/** Prepares data for roll mode and expertise dice that are not skills */
	prepareRollOverrides(this: Character) {
		const rollGrants = this.grants.byType('rollOverride');
		const expertiseGrants = this.grants.byType('expertiseDice');

		const resolveRollMode = (rollMode: number, counts: RollModeData) => {
			const { override, advantages, disadvantages } = counts ?? {};

			if (override.value !== null) return override.value;

			const advCount = advantages.suppressed
				? 0
				: Math.max(0, advantages.count + Number(rollMode === 1));

			const disCount = disadvantages.suppressed
				? 0
				: Math.max(0, disadvantages.count + Number(rollMode === -1));

			return Math.sign(advCount) - Math.sign(disCount);
		};

		if (!rollGrants.length && !expertiseGrants.length) return;

		// Abilities
		Object.entries(this.system.abilities ?? {}).forEach(([ablKey, abl]) => {
			// Checks
			rollGrants
				.filter((g) => g.applied.overrideType === 'abilityCheck')
				.forEach((g) => {
					const counts = abl.check.rollModeCounts;
					const rollMode = g.applied.rollMode;

					if (rollMode === 1) {
						counts.advantages.count += 1;
						counts.advantages.sources.push(g.item?.name || g.name);
					} else if (rollMode === -1) {
						counts.disadvantages.count += 1;
						counts.disadvantages.sources.push(g.item?.name || g.name);
					}
				});

			abl.check.rollMode = resolveRollMode(abl.check.rollMode || 0, abl.check.rollModeCounts);

			abl.check.expertiseDice = expertiseGrants.reduce((acc, g) => {
				if (g.applied?.expertiseType !== 'abilityCheck') return acc;
				const { expertiseCount, selected } = g.applied;
				if (!selected.includes(ablKey)) return acc;

				// Update Expertise Source
				const source = g.item?.name || g.name;
				abl.check.expertiseDieSources?.sources.push(source);

				return Math.clamp(acc + Number(expertiseCount), 0, 5);
			}, abl.check.expertiseDice || 0);

			// Saves
			rollGrants
				.filter((g) => g.applied.overrideType === 'abilitySave')
				.forEach((g) => {
					const counts = abl.save.rollModeCounts;
					const rollMode = g.applied.rollMode;

					if (rollMode === 1) {
						counts.advantages.count += 1;
						counts.advantages.sources.push(g.item?.name || g.name);
					} else if (rollMode === -1) {
						counts.disadvantages.count += 1;
						counts.disadvantages.sources.push(g.item?.name || g.name);
					}
				});

			abl.save.rollMode = resolveRollMode(abl.save.rollMode || 0, abl.save.rollModeCounts);

			abl.save.expertiseDice = expertiseGrants.reduce((acc, g) => {
				if (g.applied?.expertiseType !== 'abilitySave') return acc;
				const { expertiseCount, selected } = g.applied;
				if (!selected.includes(ablKey)) return acc;

				// Update Expertise Source
				const source = g.item?.name || g.name;
				abl.save.expertiseDieSources?.sources.push(source);

				return Math.clamp(acc + Number(expertiseCount), 0, 5);
			}, abl.save.expertiseDice || 0);
		});

		// Roll Mode Override for skills
		Object.values(this.system.skills ?? {}).forEach((skill) => {
			rollGrants
				.filter((g) => g.applied.overrideType === 'skill')
				.forEach((g) => {
					const counts = skill.rollModeCounts;
					const rollMode = g.applied.rollMode;

					if (rollMode === 1) {
						counts.advantages.count += 1;
						counts.advantages.sources.push(g.item?.name || g.name);
					} else if (rollMode === -1) {
						counts.disadvantages.count += 1;
						counts.disadvantages.sources.push(g.item?.name || g.name);
					}
				});

			skill.rollMode = resolveRollMode(skill.rollMode || 0, skill.rollModeCounts);
		});

		// Attack Rolls
		Object.entries(this.system.rolls?.attack ?? {}).forEach(([type, attack]) => {
			// Roll Mode
			rollGrants
				.filter((g) => g.applied.overrideType === 'attack')
				.forEach((g) => {
					const counts = attack.outgoing.rollModeCounts;
					const rollMode = g.applied.rollMode;

					if (rollMode === 1) {
						counts.advantages.count += 1;
						counts.advantages.sources.push(g.item?.name || g.name);
					} else if (rollMode === -1) {
						counts.disadvantages.count += 1;
						counts.disadvantages.sources.push(g.item?.name || g.name);
					}
				});

			attack.outgoing.rollMode = resolveRollMode(
				attack.outgoing.rollMode || 0,
				attack.outgoing.rollModeCounts,
			);

			// Expertise Dice
			attack.outgoing.expertiseDice = expertiseGrants.reduce((acc, g) => {
				if (g.applied?.expertiseType !== 'attack') return acc;
				const { expertiseCount, selected } = g.applied;
				if (!selected.includes(type)) return acc;

				// Update Expertise Source
				const source = g.item?.name || g.name;
				attack.outgoing.expertiseDieSources?.sources.push(source);

				return Math.clamp(acc + Number(expertiseCount), 0, 5);
			}, attack.outgoing.expertiseDice || 0);
		});

		// Concentration
		const concentration = this.system.attributes.concentration;

		// Roll Mode
		rollGrants
			.filter((g) => g.applied.overrideType === 'concentration')
			.forEach((g) => {
				const counts = concentration.rollModeCounts;
				const rollMode = g.applied.rollMode;

				if (rollMode === 1) {
					counts.advantages.count += 1;
					counts.advantages.sources.push(g.item?.name || g.name);
				} else if (rollMode === -1) {
					counts.disadvantages.count += 1;
					counts.disadvantages.sources.push(g.item?.name || g.name);
				}
			});

		concentration.rollMode = resolveRollMode(
			concentration.rollMode || 0,
			concentration.rollModeCounts,
		);

		// Expertise Dice
		concentration.expertiseDice = expertiseGrants.reduce((acc, g) => {
			if (g.applied?.expertiseType !== 'concentration') return acc;
			const { expertiseCount } = g.applied;

			// Update Expertise Source
			const source = g.item?.name || g.name;
			concentration.expertiseDieSources?.sources.push(source);

			return Math.clamp(acc + Number(expertiseCount), 0, 5);
		}, concentration.expertiseDice || 0);

		// Death
		const death = this.system.rolls.death;

		// Roll Mode
		rollGrants
			.filter((g) => g.applied.overrideType === 'death')
			.forEach((g) => {
				const counts = death.rollModeCounts;
				const rollMode = g.applied.rollMode;

				if (rollMode === 1) {
					counts.advantages.count += 1;
					counts.advantages.sources.push(g.item?.name || g.name);
				} else if (rollMode === -1) {
					counts.disadvantages.count += 1;
					counts.disadvantages.sources.push(g.item?.name || g.name);
				}
			});

		death.rollMode = resolveRollMode(death.rollMode || 0, death.rollModeCounts);

		// Expertise Dice
		death.expertiseDice = expertiseGrants.reduce((acc, g) => {
			if (g.applied?.expertiseType !== 'death') return acc;
			const { expertiseCount } = g.applied;

			// Update Expertise Source
			const source = g.item?.name || g.name;
			death.expertiseDieSources?.sources.push(source);

			return Math.clamp(acc + Number(expertiseCount), 0, 5);
		}, death.expertiseDice || 0);
	}

	/** ---------------------------------- */
	//  Derived Data Prep (NPC)
	/** ---------------------------------- */

	/** ---------------------------------- */
	//  Derived Data Prep (Party)
	/** ---------------------------------- */

	/** ================================================================= */
	// Apply Active Effects
	/** ================================================================= */

	/** Apply activeEffects to the actor with the phase 'applyAEs'. */
	override applyActiveEffects(phase: ActiveEffect.ChangePhase) {
		const ActiveEffect = foundry.documents.ActiveEffect.implementation;

		this._completedActiveEffectPhases.add(phase);

		const changes: any[] = [];
		const tokenChanges: any[] = [];

		const effectOptions =
			this.type === 'character'
				? game.a5e.activeEffects.options.character.allOptions
				: this.type === 'npc'
					? game.a5e.activeEffects.options.npc.allOptions
					: game.a5e.activeEffects.options.all.allOptions;

		const rollData = this.getRollData() ?? {};
		const dataByEffect = new Map<unknown, Record<string, unknown>>();

		for (const effect of this.allApplicableEffects()) {
			if (!effect.active) continue;
			dataByEffect.set(effect, effect.system.getReplacementData(rollData));

			for (const change of effect.system.getChanges()) {
				if (change.key === '') continue;
				// Phase check
				const effectConfig = effectOptions[change.key];
				let registeredPhase = change.phase;
				if (effectConfig) {
					registeredPhase = CONFIG.A5E.ACTIVE_EFFECT_PHASES[effectConfig.phase] ?? change.phase;
				}

				if (registeredPhase !== phase) continue;

				const copy = foundry.utils.deepClone(change);
				// @ts-expect-error
				copy.effect = effect;
				// Level changes are not prepared by the effect, so they may lack a priority.
				copy.priority ??= ActiveEffect.CHANGE_TYPES[copy.type]?.defaultPriority ?? 0;

				// Keep Token changes separate for later application
				if (copy.key?.startsWith('@token.')) {
					copy.key = copy.key.slice(7);
					tokenChanges.push(copy);
				} else {
					changes.push(copy);
				}
			}

			if (phase === 'initial') {
				for (const statusId of effect.statuses) this.statuses.add(statusId);
			}
		}

		generateExpandedChanges(changes);
		changes.sort((a, b) => a.priority - b.priority);
		this.tokenActiveEffectChanges[phase] = tokenChanges;

		// Apply all changes
		const overrides = {};

		// TODO: Figure out why this fails on token npc
		// this.overrides ??= {};

		for (const change of changes) {
			// TODO: Adds support for `@original`
			const result = ActiveEffect.applyChange(this, change, {
				replacementData: dataByEffect.get(change.effect) ?? rollData,
			});
			if (foundry.utils.isPlainObject(result)) Object.assign(overrides, result);
		}

		foundry.utils.mergeObject(this.overrides, foundry.utils.expandObject(overrides));
	}

	/** ================================================================= */
	// Data Update Helpers
	/** ================================================================= */

	/** Apply Multiple damages at ones */
	async applyBulkDamage(this: Creature, damageRolls) {
		const updates = {};
		const { value, temp } = this.system.attributes.hp;

		const totalDamage = damageRolls.reduce(
			(cumulativeDamage, [damage]) => cumulativeDamage + Math.floor(damage),
			0,
		);

		if (temp) {
			updates['system.attributes.hp'] = {
				temp: Math.clamp(temp - totalDamage, 0, temp),
				value: Math.clamp(value + temp - totalDamage, 0, value),
			};
		} else {
			updates['system.attributes.hp.value'] = Math.clamp(value - totalDamage, 0, value);
		}

		if (game.settings.get('a5e', 'enableCascadingDamageAndHealing')) {
			const delayDelta = game.settings.get('a5e', 'cascadingDamageAndHealingDelay') as number;
			let delay = 0;

			damageRolls.forEach(([damage, damageType]) => {
				setTimeout(async () => {
					await displayCascadingNumbers(this, 'damage', `-${damage}`, damageType);
				}, delay);

				delay += delayDelta;
			});
		}

		// @ts-expect-error
		Hooks.callAll('a5e.actorDamaged', this, {
			prevHp: { value, temp },
			damageRolls,
		});

		const result = await this.update(updates);

		if (totalDamage > 0) {
			await EffectTriggerManager.dispatchActorEvent('damageTaken', this, { damage: totalDamage });
		}

		return result;
	}

	/**
	 * Apply a certain amount of damage to the health pool for Actor, prioritizing temporary hp.
	 * Negative damage values will have no effect.
	 */
	async applyDamage(this: Creature, damage: number, damageType: string | null = null) {
		const updates: Record<string, any> = {};
		const { value, temp } = this.system.attributes.hp;
		damage = Math.floor(damage);

		if (temp) {
			updates['system.attributes.hp'] = {
				temp: Math.clamp(temp - damage, 0, temp),
				value: Math.clamp(value + temp - damage, 0, value),
			};
		} else {
			updates['system.attributes.hp.value'] = Math.clamp(value - damage, 0, value);
		}

		if (game.settings.get('a5e', 'enableCascadingDamageAndHealing')) {
			displayCascadingNumbers(this, 'damage', `-${damage}`, damageType);
		}

		// @ts-expect-error
		Hooks.callAll('a5e.actorDamaged', this, {
			prevHp: { value, temp },
			damage,
			damageType,
		});

		const result = await this.update(updates);

		if (damage > 0) {
			await EffectTriggerManager.dispatchActorEvent('damageTaken', this, { damage, damageType });
		}

		return result;
	}

	/** Apply Multiple healing at ones */
	async applyBulkHealing(this: Creature, healingRolls) {
		const updates: Record<string, any> = {};
		const { value, max, temp } = this.system.attributes.hp;
		let showCascadingTemp = true;

		const { healing: healingTotal, temp: tempTotal } = healingRolls.reduce(
			(totalHealing, [healing, healingType]) => {
				if (healingType === 'temporaryHealing') totalHealing.temp += healing;
				else totalHealing.healing += healing;

				return totalHealing;
			},
			{ healing: 0, temp: 0 },
		);

		if (tempTotal && tempTotal <= temp) {
			ui.notifications.warn('A5E.ActionWarningTempHpNotOverwritten', {
				localize: true,
			});
			showCascadingTemp = false;
		} else {
			updates['system.attributes.hp.temp'] = tempTotal;
		}

		updates['system.attributes.hp.value'] = Math.clamp(value + healingTotal, value, max);

		if (game.settings.get('a5e', 'enableCascadingDamageAndHealing')) {
			const delayDelta = game.settings.get('a5e', 'cascadingDamageAndHealingDelay');
			let delay = 0;

			healingRolls.forEach(([healing, healingType]) => {
				if (!showCascadingTemp && healingType === 'temporaryHealing') return;

				setTimeout(async () => {
					await displayCascadingNumbers(this, 'healing', `+${healing}`, healingType);
				}, delay);

				delay += delayDelta;
			});
		}

		// @ts-expect-error
		Hooks.callAll('a5e.actorHealed', this, {
			prevHp: { value, temp },
			healingRolls,
		});
		return this.update(updates);
	}

	/**
	 * Apply a certain amount of healing to the health pool for Actor. Temporary healing can be set
	 * using a flag in the options object.
	 *
	 * When dealing with temporary hp, providing a value below the current temp hp of the target will
	 * trigger a warning and abort the update of the actor.
	 *
	 * Negative healing value are ignored.
	 */
	async applyHealing(this: Creature, healing: number, healingType?: string) {
		const updates = {};
		const { value, max, temp } = this.system.attributes.hp;
		// eslint-disable-next-line no-param-reassign
		healing = Math.floor(healing);

		if (healingType === 'temporaryHealing') {
			if (healing <= temp) {
				ui.notifications.warn('A5E.ActionWarningTempHpNotOverwritten', {
					localize: true,
				});
				return this;
			}

			updates['system.attributes.hp.temp'] = healing;
		} else {
			updates['system.attributes.hp.value'] = Math.clamp(value + healing, value, max);
		}

		if (game.settings.get('a5e', 'enableCascadingDamageAndHealing')) {
			displayCascadingNumbers(this, 'healing', `+${healing}`, healingType);
		}

		// @ts-expect-error
		Hooks.callAll('a5e.actorHealed', this, {
			prevHp: { value, temp },
			healing,
			healingType,
		});
		return this.update(updates);
	}

	/** ================================================================= */
	// Roll Data
	/** ================================================================= */

	/** @inheritdoc */
	override getRollData(item: Item.Implementation | null = null) {
		const data = { ...super.getRollData() };

		// Call Sub Modules
		if (this.isCreature()) this.getCreatureRollData(data, item);
		if (this.isVehicle()) this.getVehicleRollData(data);

		return data;
	}

	/** ---------------------------------- */
	//  Roll Data (Creature)
	/** ---------------------------------- */

	/** Get Creature Roll Data */
	getCreatureRollData(
		this: Creature,
		data: Record<string, any>,
		item: Item.Implementation | null = null,
	) {
		const { abilities, skills } = this.system;

		data.prof = this.system.attributes.prof || 0;

		// Add a shortcut for abilities.<ability>.check.mod, abilities.<ability>.mod, and <ability>.mod
		Object.entries(abilities).reduce((acc, [key, ability]) => {
			acc.abilities ??= {};
			acc.abilities[key] = { ...ability, mod: ability.check.mod };
			acc[key] = { ...ability, mod: ability.check.mod };

			return acc;
		}, data);

		// Add similar shortcuts for skills
		Object.entries(skills).reduce((acc, [key, skill]) => {
			acc.skills ??= {};
			acc.skills[key] = skill;
			acc[key] = skill;

			return acc;
		}, data);

		data.finesse = {
			mod: Math.max(data.dex.mod, data.str.mod),
		};

		if (this.type === 'character') data.level = this.system.details.level;

		data.maneuverDC = this.system.attributes.maneuverDC;

		// Add item rollData
		if (item) {
			data.item = item.getRollData();
		}

		if (item?.type === 'spell') {
			const spellBook = this.spellBooks?.get(item.system.spellBook!);
			if (spellBook) {
				data.spell = { mod: spellBook.stats.mod };
				data.spellcasting = { mod: spellBook.stats.mod };
				data.spellDC = spellBook.stats.dc;
			}
		}

		if (!data.spell || !data.spellDC) {
			data.spell = { mod: this._calculateSpellcastingMod() };
			data.spellcasting = { mod: data.spell.mod };
			// @ts-expect-error
			data.spellDC = this.system.attributes.spellDC;
		}

		// Inject Resources
		Object.entries(this.system.resources ?? {}).forEach(([slug, resource]) => {
			data.resource ??= {};
			data.resource[slug] = resource?.getRollData?.() ?? '0';
		});

		// Call Sub Modules Here because target needs to go last
		if (this.type === 'character') this.getCharRollData(data, item);

		// Inject target data
		const targets = [...game.user.targets];
		if (targets.length !== 1) return data;

		const target = targets[0]?.actor;
		if (target && target.uuid !== this.uuid) data.target = target.getRollData();

		return data;
	}

	/** Get Spellcasting modifier for char */
	_calculateSpellcastingMod(this: Creature) {
		const { abilities, attributes } = this.system;
		const spellcastingAbility = attributes.spellcasting || 'int';

		return abilities[spellcastingAbility].check.mod;
	}

	/** ---------------------------------- */
	//  Roll Data (Char)
	/** ---------------------------------- */

	/** Get Char Roll Data */
	getCharRollData(
		this: Actor.OfType<'character'>,
		data: Record<string, any>,
		_item: Item.Implementation | null = null,
	) {
		data.level = this.levels?.character ?? data.level ?? this.system.details.level;

		data.classes = Object.entries(this.classes ?? {}).reduce((acc, [slug, cls]) => {
			const classData = cls.getRollData()?.actorTransfer ?? {};
			acc[slug] = classData;

			return acc;
		}, {});

		return data;
	}

	/** ---------------------------------- */
	//  Roll Data (NPC)
	/** ---------------------------------- */

	/** ---------------------------------- */
	//  Roll Data (Party)
	/** ---------------------------------- */

	/** ---------------------------------- */
	//  Roll Data (Vehicle)
	/** ---------------------------------- */

	/** Gets roll data for vehicles */
	getVehicleRollData(this: Actor.OfType<'vehicle'>, data: Record<string, any>) {
		data.prof = 0;

		Object.entries(this.system.abilities).reduce((acc, [key, ability]) => {
			acc.abilities ??= {};
			acc.abilities[key] = { ...ability, mod: ability.check.mod };
			acc[key] = { ...ability, mod: ability.check.mod };

			return acc;
		}, data);

		return data;
	}

	/** ================================================================= */
	// Resources Reset Handlers
	/** ================================================================= */

	/** ---------------------------------- */
	// Resources Reset Handlers (Creature)
	/** ---------------------------------- */

	/** Trigger Rest for Creatures */
	async triggerRest(this: Creature, restOptions = {} as RestManager.Data) {
		let restData = restOptions;

		if (foundry.utils.isEmpty(restOptions)) {
			const title = _loc('A5E.rest.configurationPrompt', {
				name: this.name,
			});
			const dialog = new GenericConfigDialog(this, title, RestDialog);
			await dialog.render(true);
			restData = await dialog?.promise;
		}

		if (!restData) return;
		const restManger = new RestManager(this, restData);

		await restManger.rest();
	}

	/** Update Death Saving Data for Creatures */
	async updateDeathSavingThrowFigures(this: Creature, roll: D20Roll) {
		const { death } = this.system.attributes;
		const { success, failure } = death;
		const d20Result = roll.dice[0].total!;

		const updates: Record<string, any> = {
			'system.attributes.death': { success, failure },
		};

		if (d20Result === 1) {
			if (game.settings.get('a5e', '5eStyleDeathSaves')) {
				updates['system.attributes.death'].failure += 2;
			} else {
				updates['system.attributes.death'].failure += 1;
				updates['system.attributes.fatigue'] = this.getConditionLevel('fatigue') + 1;
				updates['system.attributes.strife'] = this.getConditionLevel('strife') + 1;
			}
		} else if (d20Result === 20) updates['system.attributes.hp.value'] = 1;
		else if (d20Result < (this.getFlag('a5e', 'deathSaveThreshold') ?? 10))
			updates['system.attributes.death'].failure += 1;
		else updates['system.attributes.death'].success += 1;

		await this.update(updates);
	}

	// TODO: Types - Narrow resource type
	/** Recharge a generic resource given it's id */
	async rechargeGenericResource(this: Creature, resource: string) {
		if (!this.system.resources[resource]) return;

		const max = getDeterministicBonus(this.system.resources[resource].max, this.getRollData()) ?? 0;
		const current = this.system.resources[resource].value;
		const formula = this.system.resources[resource]?.recharge?.formula || '1d6';
		const threshold = this.system.resources[resource]?.recharge?.threshold || 6;
		const rechargeType = this.system.resources[resource]?.recharge?.rechargeType || 'custom';
		const rechargeAmount = this.system.resources[resource]?.recharge?.rechargeAmount || '1';
		const updatePath = `system.resources.${resource}.value`;

		// Recharge Roll
		const rechargeRoll = await new Roll(formula, this.getRollData()).evaluate();

		// TODO: Chat cards - Make the message prettier
		rechargeRoll.toMessage();

		if (rechargeRoll.total < threshold) return;

		if (rechargeType === 'min') await this.update({ [updatePath]: 0 });
		else if (rechargeType === 'max') await this.update({ [updatePath]: max });
		else {
			const rechargeAmountRoll = await new Roll(rechargeAmount, this.getRollData()).evaluate();

			// TODO: Add the roll back in when the custom recharge amount config is added.
			// rechargeAmountRoll.toMessage();

			await this.update({
				[updatePath]: Math.min(max, current + rechargeAmountRoll.total),
			});
		}
	}

	/** ---------------------------------- */
	// Resources Reset Handlers (Char)
	/** ---------------------------------- */

	/** Recover exertion for chars using hitDice */
	async recoverExertionUsingHitDice(this: Actor.OfType<'character'>) {
		const { current, max } = this.system.attributes.exertion;

		const dieData = Object.entries(this.system.attributes.hitDice ?? {}).find(
			// @ts-expect-error
			([, { current: c, total: t }]) => c > 0 && t > 0,
		);

		if (!dieData) {
			ui.notifications.warn(`${this.name} has no hit dice remaining.`);
			return;
		}

		const [lowestAvailableHitDie] = dieData;

		// Apply hit dice bonuses that target exertion recovery
		const bonusesManager = this.BonusesManager;
		const override = bonusesManager?.getHitDiceOverrideFormula('exertion');
		const modifiers = bonusesManager?.getHitDiceModifiers('exertion') ?? '';
		const bonus = bonusesManager?.getHitDiceBonusFormula('exertion', 1) ?? '';
		const formula = [override ? `(${override})` : `1d4${modifiers}`, bonus]
			.filter(Boolean)
			.join(' + ');

		const size = Number.parseInt(lowestAvailableHitDie.slice(1), 10);
		const roll = await new Roll(formula, { ...this.getRollData(), size }).evaluate();

		// TODO: Chat Cards - Make the message prettier
		await roll.toMessage({ speaker: ChatMessage.getSpeaker({ actor: this }) });
		const newExertion = Math.min((current ?? 0) + (roll.total ?? 0), max);

		await this.HitDiceManager.consumeHitDice({ [lowestAvailableHitDie]: 1 });
		await this.update({
			// @ts-expect-error
			'system.attributes.exertion.current': newExertion,
		});
	}

	/** Recover psionic points for chars using hitDice */
	async recoverPsionicPointsUsingHitDice(this: Actor.OfType<'character'>) {
		const { current, max } = this.system.spellResources.points;

		const dieData = Object.entries(this.system.attributes.hitDice ?? {}).find(
			// @ts-expect-error
			([, { current: c, total: t }]) => c > 0 && t > 0,
		);

		if (!dieData) {
			ui.notifications.warn(`${this.name} has no hit dice remaining.`);
			return;
		}

		const [die] = dieData;
		const roll = new Roll(`1${die}`);

		// TODO: Chat Cards - Make the message prettier
		await roll.toMessage();

		//@ts-expect-error
		const newPsionicPoints = Math.min((current ?? 0) + (roll.total ?? 0), max);
		this.HitDiceManager.consumeHitDice({ [die]: 1 });

		this.update({
			// @ts-expect-error
			'system.spellResources.points.current': newPsionicPoints,
		});
	}

	/** ---------------------------------- */
	// Resources Reset Handlers (NPC)
	/** ---------------------------------- */

	/** ---------------------------------- */
	// Resources Reset Handlers (Party)
	/** ---------------------------------- */
	async triggerLongRest(this: Actor.OfType<'party'>, restOptions = {} as RestManager.Data) {
		if (!this.isParty()) return;

		let restData = restOptions;
		if (foundry.utils.isEmpty(restOptions)) {
			const title = _loc('A5E.rest.configurationPrompt', {
				name: this.name,
			});
			const dialog = new GenericConfigDialog(this, title, RestDialog);
			await dialog.render(true);
			restData = await dialog?.promise;
		}

		const members = this.members;
		await Promise.all(
			members.map(async (a) => {
				a.triggerRest(restData);
			}),
		);
	}

	/** ================================================================= */
	// Helpers
	/** ================================================================= */

	/** Modify based on actor type. */
	override canUserModify<Action extends foundry.abstract.Document.Database.OperationAction>(
		user: User.Implementation,
		action: Action,
		data?: foundry.abstract.Document.CanUserModifyData<'Actor', Action>,
	): boolean {
		const result = super.canUserModify(user, action, data);

		if (this.isParty()) {
			return (
				result || (action === 'update' && this.members.some((m) => m.canUserModify(user, action)))
			);
		}

		return result;
	}

	/** Can a user loot this actor? Same as update modification permission but overridable by subclasses */
	isLootableBy(user: User): boolean {
		return this.canUserModify(user, 'update');
	}

	/**
	 * Moves an item to another actor's inventory
	 */
	async transferItemToActor(
		targetActor: Actor.Implementation,
		sourceItem: Item.Implementation,
		quantity: number,
		containerId: string | undefined = undefined,
		newStack = false,
		isPurchase: boolean = false,
	) {
		if (!sourceItem.isType('object')) {
			ui.notifications.error('Only object type items can be transferred between actors.');
			return;
		}

		const item = sourceItem as Item.OfType<'object'>;

		// Sheets name a container by its uuid, as contents do.
		const container =
			targetActor.items.get(containerId ?? '') ??
			targetActor.items.find((i: Item.Implementation) => i.uuid === containerId);
		if (container && !(container.isType('object') && container.system.objectType === 'container')) {
			ui.notifications.error('Selected Container Id is referring to a non-container Item.');
			return;
		}

		// Limit quantity to available quantity
		quantity = Math.min(quantity, item.system.quantity);

		const gmMustTransfer = (
			source: Actor.Implementation,
			target: Actor.Implementation,
		): boolean => {
			const bothAreOwned = source.isOwner && target.isOwner;
			const sourceIsOwned = source.isLootableBy(game.user);
			const targetIsOwned = target.isLootableBy(game.user);

			return !bothAreOwned && sourceIsOwned && targetIsOwned;
		};

		if (gmMustTransfer(this, targetActor)) {
			const source = { tokenId: this.token?.id, actorId: this.id, itemId: item.id };
			const target = { tokenId: targetActor.token?.id, actorId: targetActor.id };
			const mode = isPurchase ? 'purchase' : 'move';
			await new ItemTransfer({
				source,
				target,
				quantity,
				containerId: container?.uuid,
				mode,
			}).request();
			return null;
		}

		if (!this.canUserModify(game.user, 'update')) {
			ui.notifications.error('Source actor cannot be modified by user.');
			return null;
		}

		if (!targetActor.canUserModify(game.user, 'update')) {
			ui.notifications.error('Target actor cannot be modified by user.');
			return null;
		}

		// Update source actor item quantity
		const newQuantity = item.system.quantity - quantity;
		const removeFromSource = newQuantity < 1;

		const update = this.createGroupUpdate();

		if (removeFromSource) update.itemDeletes.push(item.id!);
		else update.itemUpdates.push({ _id: item.id!, 'system.quantity': newQuantity });

		const newItemData = item.toObject();
		newItemData._id = foundry.utils.randomID();
		newItemData.system.quantity = quantity;
		newItemData.system.equippedState = CONFIG.A5E.EQUIPPED_STATES.CARRIED;
		newItemData.system.containerId = container?.uuid ?? '';

		const itemTransfer = [newItemData];

		await this.applyGroupUpdate(update);

		// @ts-expect-error
		const results = await targetActor.inventory.add(itemTransfer, {
			container,
			stack: itemTransfer.length < 2 && !newStack,
			keepId: true,
		});

		return results[0];
	}

	/** ================================================================= */
	// Sheet Toggles
	/** ================================================================= */

	/** ---------------------------------- */
	// Sheet Toggles (Char)
	/** ---------------------------------- */

	/** Toggle Inspiration for a char */
	toggleInspiration(this: Actor.OfType<'character'>) {
		const currentState = this.system.attributes.inspiration;
		// @ts-expect-error
		this.update({ 'system.attributes.inspiration': !currentState });

		if (currentState) {
			// @ts-expect-error
			Hooks.callAll('a5e.inspirationUsed', this);
		} else {
			// @ts-expect-error
			Hooks.callAll('a5e.inspirationGained', this);
		}
	}

	/** ---------------------------------- */
	// Sheet Toggles (NPC)
	/** ---------------------------------- */

	/** Toggle Elite for a char */
	toggleElite() {
		// @ts-expect-error
		this.update({ 'system.details.elite': !this.system.details.elite });
	}

	/** ---------------------------------- */
	// Sheet Toggles (Party)
	/** ---------------------------------- */

	/** ================================================================= */
	// Roll Handlers
	/** ================================================================= */

	/** ---------------------------------- */
	// Roll Handlers (Creature)
	/** ---------------------------------- */

	/**
	 * Rolls an ability check for a given skill. A dialog is presented to the user so that they can
	 * perform choose the size of the expertise die to use for the check.
	 */
	async rollAbilityCheck(
		this: Creature,
		abilityKey: string,
		options: AbilityCheckRollOptions = {},
	) {
		let dialogData: any;

		if (options.skipRollDialog) dialogData = this.getDefaultAbilityCheckData(abilityKey, options);
		else dialogData = await this.#showAbilityCheckPrompt(abilityKey, options);

		if (!dialogData) return null;

		const { expertiseDie, rollFormula, rollMode, visibilityMode } = dialogData;

		const rollPreparationManager = new RollPreparationManager({
			actor: this,
			rolls: [
				{
					ability: abilityKey,
					// @ts-expect-error
					expertiseDie,
					rollFormula,
					rollMode,
					type: 'abilityCheck',
				},
			],
		});

		const rolls = await rollPreparationManager.prepareRolls();

		const chatData = {
			author: game.user?.id,
			// @ts-expect-error
			speaker: ChatMessage.getSpeaker({ actor: this }),
			sound: CONFIG.sounds.dice,
			// @ts-expect-error
			rolls: rolls.map(({ roll }) => roll),
			rollMode: visibilityMode ?? game.settings.get('core', 'messageMode'),
			system: {
				actorId: this.uuid,
				actorName: this.name,
				img: this.token?.texture.src ?? this.img,
				// @ts-expect-error
				rollData: rolls.map(({ roll, ...rollData }) => rollData),
				rollType: 'abilityCheck',
			},
			type: 'roll',
		};

		const hookData = {
			abilityKey,
			expertiseDie,
			rollFormula,
			rollMode,
		};

		// @ts-expect-error
		Hooks.callAll('a5e.rollAbilityCheck', this, hookData, rolls);

		const finalRollMode = visibilityMode ?? game.settings.get('core', 'messageMode');
		if (finalRollMode === 'gm') {
			const gmUsers = game.users.filter((u) => u.isGM).map((u) => u.id);
			// @ts-expect-error
			chatData.whisper = [...gmUsers, game.user.id];
		}

		// @ts-expect-error
		ChatMessage.applyMode(chatData, finalRollMode);
		// @ts-expect-error
		const chatCard = await ChatMessage.create(chatData);
		return chatCard;
	}

	getDefaultAbilityCheckData(
		this: Creature,
		abilityKey: string,
		options: AbilityCheckRollOptions = {},
	) {
		const defaultRollMode = options?.rollMode ?? CONFIG.A5E.ROLL_MODE.NORMAL;

		const ability = this.system.abilities[abilityKey].check;
		const expertiseDie = RollOverrideManager.resolveExpertiseDie(ability, {
			expertiseDice: options.expertiseDice,
		}).value;

		const rollMode = RollOverrideManager.resolveRollMode(ability, defaultRollMode).value;

		const rollFormula = getRollFormula(this, {
			ability: abilityKey,
			expertiseDie,
			rollMode,
			situationalMods: options.situationalMods,
			selectedAbilityBonuses: this.BonusesManager?.getDefaultSelections('abilities', {
				abilityKey,
				abilityType: 'check',
			}),
			type: 'abilityCheck',
		});

		return {
			expertiseDie,
			rollFormula,
			rollMode,
			visibilityMode: options.visibilityMode ?? null,
		};
	}

	async #showAbilityCheckPrompt(
		this: Creature,
		abilityKey: string,
		rollOptions: AbilityCheckRollOptions = {},
		dialogOptions = {},
	) {
		const title = _loc('A5E.abilities.headings.checkPromptTitle', {
			name: this.name,
			ability: _loc(CONFIG.A5E.abilities[abilityKey]),
		});

		const dialog = new GenericConfigDialog(
			this,
			title,
			AbilityCheckRollDialog,
			{ abilityKey, options: rollOptions },
			dialogOptions,
		);

		await dialog.render(true);
		const dialogData = await dialog.promise;

		return dialogData;
	}

	/**
	 * Removes the combatants this roll added but left unrolled, as a closed dialog does.
	 */
	override async rollInitiative(options: Actor.RollInitiativeOptions = {}) {
		const existing = new Set(game.combat?.combatants.map((c) => c.id));
		const combat = await super.rollInitiative(options);
		if (!combat) return combat;

		const unrolled = combat.combatants.filter(
			(c) =>
				!existing.has(c.id) &&
				c.initiative === null &&
				(this.isToken ? c.token === this.token : c.actor === this),
		);

		if (unrolled.length) {
			await combat.deleteEmbeddedDocuments(
				'Combatant',
				unrolled.map((c) => c.id!),
			);
		}

		return combat;
	}

	async rollDeathSavingThrow(this: Creature, options: SavingThrowRollOptions = {}) {
		options.saveType = 'death';
		options.expertiseDice ??= 0;
		options.visibilityMode ??= 'gm';

		if (game.settings.get('a5e', 'blindDeathSaves')) {
			options.visibilityMode = 'blind';
		}

		this.rollSavingThrow(undefined, options);
	}

	async rollHitDice(
		this: Creature,
		dieSize: string | null = null,
		quantity = 1,
		heal = true,
		hitDiceType = heal ? 'healing' : 'other',
	) {
		const chatCard = await this.HitDiceManager?.rollHitDice(dieSize, quantity, heal, hitDiceType);
		return chatCard;
	}

	async rollSavingThrow(this: Creature, abilityKey?: string, options: SavingThrowRollOptions = {}) {
		let dialogData: any;

		if (options.skipRollDialog) dialogData = this.getDefaultSavingThrowData(abilityKey, options);
		else dialogData = await this.#showSavingThrowPrompt(abilityKey, options);

		if (dialogData === null) return null;

		const { expertiseDie, rollFormula, rollMode, saveType, visibilityMode } = dialogData;

		const rollPreparationManager = new RollPreparationManager({
			actor: this,
			rolls: [
				{
					// @ts-expect-error
					ability: abilityKey,
					expertiseDie,
					rollFormula,
					rollMode,
					saveType,
					type: 'savingThrow',
				},
			],
		});

		const rolls = await rollPreparationManager.prepareRolls();

		const chatData = {
			author: game.user?.id,
			// @ts-expect-error
			speaker: ChatMessage.getSpeaker({ actor: this }),
			sound: CONFIG.sounds.dice,
			// @ts-expect-error
			rolls: rolls.map(({ roll }) => roll),
			rollMode: visibilityMode ?? game.settings.get('core', 'messageMode'),
			system: {
				actorId: this.uuid,
				actorName: this.name,
				img: this.token?.texture.src ?? this.img,
				// @ts-expect-error
				rollData: rolls.map(({ roll, ...rollData }) => rollData),
				rollType: 'savingThrow',
			},
			type: 'roll',
		};

		const hookData = {
			abilityKey,
			expertiseDie,
			rollFormula,
			rollMode,
		};

		if (options?.saveType === 'death') {
			// @ts-expect-error
			Hooks.callAll('a5e.rollDeathSavingThrow', this, hookData, rolls);
			// @ts-expect-error
			this.updateDeathSavingThrowFigures(rolls.map(({ roll }) => roll)[0]);
		} else {
			// @ts-expect-error
			Hooks.callAll('a5e.rollSavingThrow', this, hookData, rolls);
		}

		const finalRollMode = visibilityMode ?? game.settings.get('core', 'messageMode');
		if (finalRollMode === 'gm') {
			const gmUsers = game.users.filter((u) => u.isGM).map((u) => u.id);
			// @ts-expect-error
			chatData.whisper = [...gmUsers, game.user.id];
		}

		// @ts-expect-error
		ChatMessage.applyMode(chatData, visibilityMode ?? game.settings.get('core', 'messageMode'));
		// @ts-expect-error
		const chatCard = await ChatMessage.create(chatData);
		return chatCard;
	}

	getDefaultSavingThrowData(
		this: Creature,
		abilityKey: string | undefined,
		options: SavingThrowRollOptions = {},
	) {
		const defaultRollMode = options?.rollMode ?? CONFIG.A5E.ROLL_MODE.NORMAL;

		const { saveType } = options;

		let src: any = this.system.rolls.death;
		if (abilityKey && saveType === 'concentration') src = this.system.attributes.concentration;
		else if (abilityKey) src = this.system.abilities[abilityKey].save;

		const rollMode = RollOverrideManager.resolveRollMode(src, defaultRollMode).value;
		const expertiseDie = RollOverrideManager.resolveExpertiseDie(src, {
			expertiseDice: options.expertiseDice,
		}).value;

		const rollFormula = getRollFormula(this, {
			ability: abilityKey,
			expertiseDie,
			rollMode,
			saveType,
			situationalMods: options.situationalMods,
			selectedAbilityBonuses: this.BonusesManager?.getDefaultSelections('abilities', {
				abilityKey,
				abilityType: 'save',
			}),
			type: 'savingThrow',
		});

		return {
			expertiseDie,
			rollMode,
			rollFormula,
			saveType,
			visibilityMode: options.visibilityMode ?? null,
		};
	}

	async #showSavingThrowPrompt(
		this: Creature,
		abilityKey: string | undefined,
		rollOptions: SavingThrowRollOptions = {},
		dialogOptions: Record<string, any> = {},
	) {
		let title: string;

		if (rollOptions.saveType === 'death') {
			title = _loc('A5E.deathSavingThrow.promptTitle', { name: this.name });
		} else {
			title = _loc('A5E.rollLabels.prompts.savingThrowPromptTitle', {
				name: this.name,
				ability: _loc(CONFIG.A5E.abilities[abilityKey!]),
			});
		}

		const dialog = new GenericConfigDialog(
			this,
			title,
			SavingThrowRollDialog,
			{ abilityKey, options: rollOptions },
			dialogOptions,
		);

		await dialog.render(true);
		const dialogData = await dialog.promise;

		return dialogData;
	}

	/**
	 * Rolls a skill check for a given skill. A dialog is presented to the user so that they can
	 * perform additional configuration, such as choosing an ability score for the check.
	 */
	async rollSkillCheck(this: Creature, skillKey: string, options: SkillCheckRollOptions = {}) {
		let dialogData: any;

		options.expertiseDice ??= 0;

		if (options.skipRollDialog) dialogData = this.getDefaultSkillCheckData(skillKey, options);
		else dialogData = await this.#showSkillCheckPrompt(skillKey, options);

		if (!dialogData) return null;

		const { abilityKey, expertiseDie, rollFormula, rollMode, visibilityMode } = dialogData;

		const rollPreparationManager = new RollPreparationManager({
			actor: this,
			rolls: [
				{
					ability: abilityKey,
					// @ts-expect-error
					expertiseDie,
					rollFormula,
					rollMode,
					skill: skillKey,
					type: 'skillCheck',
				},
			],
		});

		const rolls = await rollPreparationManager.prepareRolls();

		const chatData = {
			author: game.user?.id,
			// @ts-expect-error
			speaker: ChatMessage.getSpeaker({ actor: this }),
			sound: CONFIG.sounds.dice,
			// @ts-expect-error
			rolls: rolls.map(({ roll }) => roll),
			rollMode: visibilityMode ?? game.settings.get('core', 'messageMode'),
			system: {
				actorId: this.uuid,
				actorName: this.name,
				img: this.token?.texture.src ?? this.img,
				// @ts-expect-error
				rollData: rolls.map(({ roll, ...rollData }) => rollData),
				rollType: 'skillCheck',
			},
			type: 'roll',
		};

		const hookData = {
			abilityKey,
			expertiseDie,
			rollFormula,
			rollMode,
			skillKey,
		};

		// @ts-expect-error
		Hooks.callAll('a5e.rollSkillCheck', this, hookData, rolls);

		const finalRollMode = visibilityMode ?? game.settings.get('core', 'messageMode');
		if (finalRollMode === 'gm') {
			const gmUsers = game.users.filter((u) => u.isGM).map((u) => u.id);
			// @ts-expect-error
			chatData.whisper = [...gmUsers, game.user.id];
		}

		// @ts-expect-error
		ChatMessage.applyMode(chatData, visibilityMode ?? game.settings.get('core', 'messageMode'));
		// @ts-expect-error
		const chatCard = await ChatMessage.create(chatData);
		return chatCard;
	}

	getDefaultSkillCheckData(this: Creature, skillKey: string, options: SkillCheckRollOptions = {}) {
		const skill = this.system.skills[skillKey];
		const abilityKey = options?.abilityKey ?? skill.ability;
		const ability = this.system.abilities[abilityKey]?.check;
		const defaultRollMode = options?.rollMode ?? CONFIG.A5E.ROLL_MODE.NORMAL;

		const others = [] as any[];
		if (ability) others.push({ type: 'ability', src: ability });
		if (options.expertiseDice && options.speciality) {
			others.push({
				type: 'speciality',
				src: {
					expertiseDieSources: { override: null, sources: [options.speciality] },
				},
			});
		}

		const expertiseDie = RollOverrideManager.resolveExpertiseDie(skill, {
			expertiseDice: options.expertiseDice,
			others,
		}).value;

		const rollMode = RollOverrideManager.resolveRollMode(skill, defaultRollMode, {
			others: [{ type: 'ability', src: ability }],
		}).value;

		const rollFormula = getRollFormula(this, {
			ability: abilityKey,
			expertiseDie,
			minRoll: options.minRoll ?? skill.minRoll,
			// @ts-expect-error
			proficient: skill.proficient,
			type: 'skillCheck',
			rollMode,
			skill: skillKey,
			selectedAbilityBonuses: this.BonusesManager?.getDefaultSelections('abilities', {
				abilityKey,
				abilityType: 'check',
			}),
			selectedSkillBonuses: this.BonusesManager?.getDefaultSelections('skills', {
				skillKey,
				abilityKey,
			}),
			situationalMods: options.situationalMods,
		});

		return {
			abilityKey,
			rollMode,
			expertiseDie,
			rollFormula,
			visibilityMode: options.visibilityMode ?? null,
		};
	}

	async #showSkillCheckPrompt(
		this: Creature,
		skillKey: string,
		rollOptions: SkillCheckRollOptions = {},
		dialogOptions = {},
	) {
		const title = _loc('A5E.skillLabels.checks.promptTitle', {
			name: this.name,
			skill: _loc(CONFIG.A5E.skills[skillKey]),
		});

		const dialog = new GenericConfigDialog(
			this,
			title,
			SkillCheckRollDialog,
			{ skillKey, options: rollOptions },
			dialogOptions,
		);

		await dialog.render(true);
		const dialogData = await dialog.promise;

		return dialogData;
	}

	async createConcentrationCheckCard(this: Creature, damage: number) {
		const dc = Math.clamp(Math.floor(damage / 2), 10, 30);

		let content = `${this.name} has taken ${damage} damage. `;
		content += 'Please roll a concentration saving throw. <br />';
		content += `@Save[concentration|dc:${dc}|showDC:all]`;

		const chatData = {
			author: game.user?.id,
			flavor: this.name,
			// @ts-expect-error
			speaker: ChatMessage.getSpeaker({ actor: this }),
			style: CONST.CHAT_MESSAGE_STYLES.OTHER,
			sound: CONFIG.sounds.notification,
			content,
		};

		await ChatMessage.create(chatData);
	}

	/** ================================================================= */
	// Config Handlers
	/** ================================================================= */
	/** Adds a blank Bonus of a type and returns its id. */
	async addBonus(this: Creature, type = 'damage') {
		const bonuses = foundry.utils.duplicate(this._source.system.bonuses[type] ?? {});

		if (!Object.keys(CONFIG.A5E.bonusTypes)?.includes(type)) return;

		const id = foundry.utils.randomID();
		await this.update({ [`system.bonuses.${type}`]: { ...bonuses, [id]: {} } });
		return id;
	}

	#configure(this: Creature, key, title, data, options) {
		if (!this.isOwner) return;

		const component = this.#configDialogMap[key];
		let dialog: GenericConfigDialog;

		if (key === 'ability') dialog = this.dialogs.abilities[data.abilityKey];
		else if (key === 'skill') dialog = this.dialogs.skills[data.skillKey];
		else if (Object.values(CONFIG.A5E.bonusDialogKeys).includes(key)) {
			dialog = this.dialogs.bonuses[data.bonusID];
		} else dialog = this.dialogs[key];

		if (!dialog) {
			dialog = new GenericConfigDialog(this, title, component, data, options);

			if (key === 'ability') this.dialogs.abilities[data.abilityKey] = dialog;
			else if (key === 'skill') this.dialogs.skills[data.skillKey] = dialog;
			else if (Object.values(CONFIG.A5E.bonusDialogKeys).includes(key)) {
				this.dialogs.bonuses[data.bonusID] = dialog;
			} else this.dialogs[key] = dialog;
		}

		dialog?.render(true);
	}

	configureAbilityScore(this: Creature, data: Record<string, any> = {}, options = {}) {
		const title = _loc('A5E.abilities.headings.checkPromptTitle', {
			name: this.name,
			ability: _loc(CONFIG.A5E.abilities[data.abilityKey]),
		});

		this.#configure('ability', title, data, options);
	}

	configureAlignment(this: Creature, data: Record<string, any> = {}, options = {}) {
		const title = _loc('A5E.traits.headings.configurationPrompt', {
			name: this.name,
		});

		data.heading ??= 'A5E.traits.headings.alignments';
		data.propertyKey ??= 'system.traits.alignment';
		data.configObject ??= CONFIG.A5E.alignments;
		data.type ??= 'alignment';

		this.#configure('alignment', title, data, options);
	}

	configureArmorClass(this: Creature, data: Record<string, any> = {}, options = {}) {
		const title = _loc('A5E.armorClass.headings.acConfigurationPrompt', {
			name: this.name,
		});
		this.#configure('armorClass', title, data, options);
	}

	configureArmorProficiencies(this: Creature, data: Record<string, any> = {}, options = {}) {
		const title = _loc('A5E.armorClass.headings.proficienciesConfigurationPrompt', {
			name: this.name,
		});

		data.heading ??= 'A5E.armorClass.headings.proficiencies';
		data.propertyKey ??= 'system.proficiencies.armor';
		data.configObject ??= CONFIG.A5E.armor;
		data.type ??= 'armorTypes';

		this.#configure('armor', title, data, options);
	}

	configureConditionImmunities(this: Creature, data: Record<string, any> = {}, options = {}) {
		const title = _loc('A5E.conditions.immunitiesConfigurationPrompt', {
			name: this.name,
		});

		data.heading ??= 'A5E.traits.headings.conditions.immunities';
		data.configObject ??= CONFIG.A5E.conditions;
		data.propertyKey ??= 'system.traits.conditionImmunities';
		data.type ??= 'conditionImmunities';

		this.#configure('conditionImmunities', title, data, options);
	}

	configureConditionResistances(this: Creature, data: Record<string, any> = {}, options = {}) {
		const title = _loc('A5E.traits.headings.conditions.resistancesConfigurationPrompt', {
			name: this.name,
		});

		data.propertyKey ??= 'system.traits.conditionResistances';

		this.#configure('conditionResistances', title, data, { width: 520, ...options });
	}

	configureCreatureTypes(this: Creature, data: Record<string, any> = {}, options = {}) {
		const title = _loc('A5E.details.creature.headings.typesConfigurationPrompt', {
			name: this.name,
		});

		data.heading ??= 'A5E.details.creature.labels.types';
		data.configObject ??= CONFIG.A5E.creatureTypes;
		data.propertyKey ??= 'system.details.creatureTypes';
		data.type ??= 'creatureTypes';

		this.#configure('types', title, data, options);
	}

	configureBonus(this: Creature, bonusID: string, type = 'damage') {
		const dialogKey = CONFIG.A5E.bonusDialogKeys[type];
		if (!dialogKey) return;

		const dialogName = `${this.name} ${_loc(CONFIG.A5E.bonusLabels[type]?.dialogName ?? type)}`;
		this.#configure(dialogKey, dialogName, { bonusID }, {});
	}

	configureCreatureTerrains(this: Creature, data: Record<string, any> = {}, options = {}) {
		data.heading ??= 'A5E.CreatureTerrainsLabel';
		data.configObject ??= CONFIG.A5E.terrainTypes;
		data.propertyKey ??= 'system.details.terrain';
		data.type ??= 'creatureTerrains';

		this.#configure('terrain', `${this.name}: Configure Creature Terrains`, data, options);
	}

	configureDamageImmunities(this: Creature, data: Record<string, any> = {}, options = {}) {
		const title = _loc('A5E.traits.headings.damage.immunitiesConfigurationPrompt', {
			name: this.name,
		});

		data.heading ??= 'A5E.damage.headings.typePlural';
		data.configObject ??= CONFIG.A5E.damageTypes;
		data.propertyKey ??= 'system.traits.damageImmunities';
		data.type ??= 'damageImmunities';

		this.#configure('damageImmunities', title, data, options);
	}

	configureDamageResistances(this: Creature, data: Record<string, any> = {}, options = {}) {
		const title = _loc('A5E.traits.headings.damage.resistancesConfigurationPrompt', {
			name: this.name,
		});

		data.heading ??= 'A5E.damage.headings.typePlural';
		data.configObject ??= CONFIG.A5E.damageTypes;
		data.propertyKey ??= 'system.traits.damageResistances';
		data.type ??= 'damageResistances';

		this.#configure('damageResistances', title, data, options);
	}

	configureDamageVulnerabilities(this: Creature, data: Record<string, any> = {}, options = {}) {
		const title = _loc('A5E.traits.headings.damage.vulnerabilitiesConfigurationPrompt', {
			name: this.name,
		});

		data.heading ??= 'A5E.damage.headings.typePlural';
		data.configObject ??= CONFIG.A5E.damageTypes;
		data.propertyKey ??= 'system.traits.damageVulnerabilities';
		data.type ??= 'damageVulnerabilities';

		this.#configure('damageVulnerabilities', title, data, options);
	}

	configureHealth(
		this: Creature,
		data: Record<string, any> = {},
		options: Record<string, any> = {},
	) {
		const title = _loc('A5E.hitPoints.configurationPrompt', {
			name: this.name,
		});
		options.width ??= 400;
		this.#configure('health', title, data, options);
	}

	configureInitiative(
		this: Creature,
		data: Record<string, any> = {},
		options: Record<string, any> = {},
	) {
		const title = _loc('A5E.initiative.configurationPrompt', {
			name: this.name,
		});
		this.#configure('initiative', title, data, {
			...options,
			width: options.width ?? 432,
		});
	}

	configureLanguages(this: Creature, data: Record<string, any> = {}, options = {}) {
		const title = _loc('A5E.details.languagesConfigurationPrompt', {
			name: this.name,
		});

		data.heading ??= 'A5E.details.languages';
		data.configObject ??= CONFIG.A5E.languages;
		data.propertyKey ??= 'system.proficiencies.languages';
		data.type ??= 'languages';

		this.#configure('languages', title, data, options);
	}

	configureMovement(this: Creature, data: Record<string, any> = {}, options = {}) {
		const title = _loc('A5E.details.movement.configurationPrompt', {
			name: this.name,
		});
		this.#configure('movement', title, data, options);
	}

	configureManeuverTraditions(this: Creature, data: Record<string, any> = {}, options = {}) {
		const title = _loc('A5E.maneuvers.headings.configurationPrompt', {
			name: this.name,
		});

		data.heading ??= 'A5E.maneuvers.headings.traditionPlural';
		data.configObject ??= CONFIG.A5E.maneuverTraditions;
		data.propertyKey ??= 'system.proficiencies.traditions';
		data.type ??= 'maneuverTraditions';

		this.#configure('maneuverTraditions', title, data, options);
	}

	configureSenses(this: Creature, data: Record<string, any> = {}, options = {}) {
		const title = _loc('A5E.senses.configurationPrompt', {
			name: this.name,
		});
		this.#configure('senses', title, data, options);
	}

	configureSizeCategory(this: Creature, data: Record<string, any> = {}, options = {}) {
		const title = _loc('A5E.traits.size.categoryConfigurationPrompt', {
			name: this.name,
		});

		data.heading ??= 'A5E.traits.size.category';
		data.configObject ??= CONFIG.A5E.actorSizes;
		data.propertyKey ??= 'system.traits.size';
		data.type ??= 'size';

		this.#configure('size', title, data, options);
	}

	configureCollision(this: Creature, data: Record<string, any> = {}, options = {}) {
		const title = _loc('A5E.vehicle.collision.configurePrompt', { name: this.name });
		this.#configure('vehicleCollision', title, data, options);
	}

	configureVehicleProperties(this: Creature, data: Record<string, any> = {}, options = {}) {
		const title = _loc('A5E.vehicle.propertiesConfigurationPrompt', { name: this.name });

		data.heading ??= 'A5E.vehicle.specialProperties';
		data.propertyKey ??= 'system.details.specialProperties';
		data.configObject ??= CONFIG.A5E.vehicleProperties;
		data.type ??= 'vehicleProperties';

		this.#configure('vehicleProperties', title, data, options);
	}

	configureSkill(this: Creature, data: Record<string, any> = {}, options = { width: 440 }) {
		const title = _loc('A5E.bonuses.labels.skillConfigurationPrompt', {
			name: this.name,
			skill: _loc(CONFIG.A5E.skills[data.skillKey]),
		});

		this.#configure('skill', title, data, options);
	}

	configureToolProficiencies(this: Creature, data: Record<string, any> = {}, options = {}) {
		const title = _loc('A5E.tools.proficienciesConfigurationPrompt', {
			name: this.name,
		});

		data.heading ??= 'A5E.ToolProficiencies';
		data.configObject ??= CONFIG.A5E.tools;
		data.propertyKey ??= 'system.proficiencies.tools';
		data.type ??= 'tools';

		this.#configure('tools', title, data, options);
	}

	configureWeaponProficiencies(this: Creature, data: Record<string, any> = {}, options = {}) {
		const title = _loc('A5E.weapons.proficienciesConfigurationPrompt', {
			name: this.name,
		});

		data.heading ??= 'A5E.WeaponPlural';
		data.configObject ??= CONFIG.A5E.weapons;
		data.propertyKey ??= 'system.proficiencies.weapons';
		data.type ??= 'weapons';

		this.#configure('weapons', title, data, options);
	}

	async deleteBonus(this: Creature, id: string, type = 'damage') {
		// Close dialog
		const dialog = this.dialogs.bonuses[id];
		await dialog?.close();
		delete this.dialogs.bonuses[id];

		await this.update({
			[`system.bonuses.${type}`]: {
				[`${id}`]: _del,
			},
		});
	}

	duplicateBonus(this: Creature, id: string, type = 'damage') {
		let defaultLabel: string;
		const bonuses = foundry.utils.duplicate(this._source.system.bonuses[type] ?? {});

		const source = this.system.bonuses[type]?.[id];
		if (!source) return;

		const newBonus = foundry.utils.duplicate(source);

		if (type === 'damage') defaultLabel = _loc('A5E.NewDamageBonus');
		else if (type === 'healing') defaultLabel = _loc('A5E.NewHealingBonus');
		else defaultLabel = 'New Bonus';

		newBonus.label = `${newBonus.label || defaultLabel} (Copy)`;

		this.update({
			[`system.bonuses.${type}`]: {
				...bonuses,
				[foundry.utils.randomID()]: newBonus,
			},
		});
	}

	/** ================================================================= */
	// Token Handlers
	/** ================================================================= */
	override async modifyTokenAttribute(
		attribute: string,
		value: number,
		isDelta: boolean,
		isBar: boolean,
	): Promise<this | undefined> {
		if (attribute === 'attributes.hp') {
			const hp = foundry.utils.getProperty(this.system, attribute);
			// @ts-expect-error
			const hpPool = hp.value + hp.temp;
			const delta = hpPool - value;

			if (isDelta) {
				// @ts-expect-error
				return value <= 0 ? this.applyDamage(-1 * value) : this.applyHealing(value);
			}

			// @ts-expect-error
			return delta <= 0 ? this.applyHealing(-1 * delta) : this.applyDamage(delta);
		}

		return super.modifyTokenAttribute(attribute, value, isDelta, isBar);
	}

	/** ================================================================= */
	// Misc Handlers
	/** ================================================================= */

	/** ---------------------------------- */
	// Misc Handlers (Char)
	/** ---------------------------------- */

	/** Fix nested uuids in a grant */
	async _fixNestedUuids(this: Actor.OfType<'character'>) {
		const actorData = this.toObject();
		let modified = false;

		function fixNestedUuids(obj) {
			if (typeof obj !== 'object' || obj === null) return;

			for (const key in obj) {
				const value = obj[key];

				// Check if this is the problematic structure: {uuid: {uuid: "...", ...}, ...}
				if (key === 'uuid' && typeof value === 'object' && value !== null) {
					if (value.uuid && typeof value.uuid === 'string') {
						const innerUuid = value.uuid;
						const limitedReselection = value.limitedReselection;
						const selectionLimit = value.selectionLimit;

						obj.uuid = innerUuid;

						if (obj.limitedReselection === undefined && limitedReselection !== undefined) {
							obj.limitedReselection = limitedReselection;
						}
						if (obj.selectionLimit === undefined && selectionLimit !== undefined) {
							obj.selectionLimit = selectionLimit;
						}

						modified = true;
					}
				} else if (typeof value === 'object') {
					// Recursively check nested objects
					fixNestedUuids(value);
				}
			}
		}

		fixNestedUuids(actorData);

		if (modified) {
			await this.update(actorData);
			console.log(`A5e | Fixed nested UUIDs for actor: ${this.name}`);
		}
	}

	/** ---------------------------------- */
	// Misc Handlers (Party)
	/** ---------------------------------- */

	/** Distribute coins on a party */
	async distributeCoins(this: Actor.OfType<'party'>) {
		if (!this.isParty()) return;

		const config = CONFIG.A5E.currencyToCopper;
		const coins = this.system.currency;
		const members = this.members;
		const count = members.length;
		const totalCopper = Object.entries(coins ?? {}).reduce((acc, [curr, value]) => {
			if (curr === 'cr') return acc;
			return acc + (config[curr]?.(value ?? 0) ?? 0);
		}, 0);

		const share: Record<string, number> = {
			cr: coins.cr ? Math.trunc(coins.cr / count) : 0,
		};

		let remaining = Math.floor(totalCopper / count);

		if (remaining === 0 && share.cr === 0) {
			ui.notifications.warn('Nothing to Share');
			return;
		}

		const remainder = totalCopper % count;

		Object.keys(CONFIG.A5E.currencyDenominations ?? {})
			.reverse()
			.forEach((denom) => {
				// Don't share credits and electrum
				if (['cr', 'ep'].includes(denom)) return;

				const amount = Math.floor(remaining / config[denom](1));
				remaining %= config[denom](1);

				share[denom] = amount;
			});

		remaining += remainder;

		// Update actors
		const partyUpdates = Object.entries(this.system.currency ?? {}).reduce(
			(acc, [denom, _val]) => {
				if (denom === 'cp') {
					acc[denom] = remaining;
					return acc;
				}

				acc[denom] = 0;
				return acc;
			},
			{} as Record<string, number>,
		);

		await Promise.all([
			// @ts-expect-error
			this.update({ 'system.currency': partyUpdates }),
			...members.map(async (a) => {
				const owns = a.system.currency;
				Object.entries(share ?? {}).forEach(([denom, val]) => {
					if (!val) return;
					owns[denom] ??= 0;
					owns[denom] += val;
				});

				// @ts-expect-error
				return a.update({ 'system.currency': owns });
			}),
		]);

		// Create Chat Message
		const distributedTo = members
			.map((a) => a.name)
			.join(', ')
			.trim();

		const coinString = Object.entries(share)
			.reduce((acc, [denom, val]) => {
				if (!val) return acc;
				acc.push(`${val.toLocaleString()}${denom}`);
				return acc;
			}, [] as string[])
			.join(', ')
			.trim();

		let message = '<strong>Distributed Coins:</strong> <br />';
		message += `<strong>Amount:</strong> ${coinString} <br />`;
		message += `<strong>To:</strong> ${distributedTo} <br />`;

		ChatMessage.create({
			author: game.user.id,
			style: CONST.CHAT_MESSAGE_STYLES.OTHER,
			content: message,
		});
	}

	async distributeXP(this: Actor.OfType<'party'>, xp: number) {
		if (!this.isParty()) return;

		const members = this.members.filter((m) => !m.isFollower());
		const count = members.length;
		if (count === 0) return;

		const awarded = Math.floor(xp / count);

		await Promise.all(
			members.map(async (a) => {
				// @ts-expect-error
				return a.update({ 'system.details.xp': awarded + a.system.details.xp });
			}),
		);

		const distributedTo = members
			.map((a) => a.name)
			.join(', ')
			.trim();

		let message = '<strong>Distributed XP:</strong> <br />';
		message += `<strong>Amount:</strong> ${awarded} <br />`;
		message += `<strong>To:</strong> ${distributedTo} <br />`;

		ChatMessage.create({
			author: game.user.id,
			style: CONST.CHAT_MESSAGE_STYLES.OTHER,
			content: message,
		});
	}

	/** Remove a member from the party */
	async removeMember(this: Actor.OfType<'party'>, uuid: string) {
		if (!this.isParty()) return;

		const members = this.system.details.members;
		members.delete(uuid);

		// @ts-expect-error
		await this.update({ 'system.details.members': [...members] });
	}

	/** ================================================================= */
	// Conditions
	/** ================================================================= */

	/** Returns a condition's own level, without bonuses from other effects. */
	getConditionLevel(this: Creature, statusId: string): number {
		const condition = game.a5e.ConditionManager.conditions.get(statusId);

		// Without a definition the stored attribute is the level
		if (!condition) return (this._source.system as any).attributes[statusId] ?? 0;

		const effect = this.effects.get(condition._id);
		return effect?.type === 'condition' ? (effect.system as any).level.value : 0;
	}

	/** Sets a condition to a level, creating the effect at 1 and deleting it at 0. */
	async setConditionLevel(
		statusId: string,
		level: number,
		options: { updates?: Record<string, unknown> } = {},
	): Promise<ActiveEffect.Implementation | false | undefined> {
		return this.#conditionQueue.add(() =>
			this.#applyConditionLevel(statusId, level, options),
		) as any;
	}

	async #applyConditionLevel(
		statusId: string,
		level: number,
		{ updates = {} }: { updates?: Record<string, unknown> } = {},
	): Promise<ActiveEffect.Implementation | false | undefined> {
		const manager = game.a5e.ConditionManager;
		const condition = manager.conditions.get(statusId);

		if (!condition) {
			throw new Error(`Invalid condition ID "${statusId}" provided to Actor#setConditionLevel`);
		}

		const next = Math.min(Math.floor(level), manager.getMaxLevel(statusId) ?? Infinity);
		const find = () => this.effects.get(condition._id) as ActiveEffect.Implementation | undefined;

		if (next <= 0) {
			await find()?.delete();
			return false;
		}

		const existing = find();
		if (existing) return (existing.system as any).setLevel(next, updates);

		const effect = await ActiveEffect.implementation.fromStatusEffect(statusId);
		effect.updateSource({ 'system.level.value': next, ...updates } as any);

		return ActiveEffect.implementation.create(effect, { parent: this, keepId: true }) as any;
	}

	/** Raises or lowers a condition level by a delta, staying within 0 and its max. */
	async changeConditionLevel(
		statusId: string,
		delta: number,
		options: { updates?: Record<string, unknown> } = {},
	) {
		const manager = game.a5e.ConditionManager;
		const condition = manager.conditions.get(statusId);

		if (!condition) {
			throw new Error(`Invalid condition ID "${statusId}" provided to Actor#changeConditionLevel`);
		}

		// Reads inside the queue so concurrent changes add up
		return this.#conditionQueue.add(async () => {
			const current = (this as Creature).getConditionLevel(statusId);
			const max = manager.getMaxLevel(statusId) ?? Infinity;

			if (delta > 0 && current >= max) return undefined;
			if (delta < 0 && current <= 0) return undefined;

			return this.#applyConditionLevel(statusId, current + delta, options);
		});
	}

	/** ================================================================= */
	// Functionality Patches
	/** ================================================================= */
	// @ts-expect-error
	async toggleStatusEffect(
		statusId: string,
		options: { active?: boolean; overlay?: boolean; updates?: any } = {
			active: true,
			overlay: false,
			updates: {},
		},
	) {
		const { active, overlay = false } = options;

		const status = CONFIG.statusEffects.find((e) => e.id === statusId);
		if (!status)
			throw new Error(`Invalid status ID "${statusId}" provided to Actor#toggleStatusEffect`);

		// Leveled conditions step up or down instead of toggling
		if (game.a5e.ConditionManager.isLeveled(statusId)) {
			return this.changeConditionLevel(statusId, active === false ? -1 : 1, {
				updates: options.updates,
			});
		}

		const existing: string[] = [];
		const existingEffects: ActiveEffect[] = [];

		// Find the effect with the static _id of the status effect
		if (status._id) {
			const effect = this.effects.get(status._id as string);
			if (effect?.id) {
				existing.push(effect.id);
				// @ts-expect-error
				existingEffects.push(effect);
			}
		}

		// If no static _id, find all single-status effects that have this status
		else {
			for (const effect of this.effects) {
				const { statuses } = effect;
				if (statuses.size === 1 && statuses.has(status.id) && effect.id) {
					// @ts-expect-error
					existingEffects.push(effect);
					existing.push(effect.id);
				}
			}
		}

		// Remove the existing effects unless the status effect is forced active
		if (existing.length) {
			if (active) return true;
			await this.deleteEmbeddedDocuments('ActiveEffect', existing);
			return false;
		}

		// Create a new effect unless the status effect is forced inactive
		if (!active && active !== undefined) return undefined;
		const effect = await ActiveEffect.implementation.fromStatusEffect(statusId);
		if (options.updates) effect.updateSource(options.updates);
		// @ts-expect-error
		if (overlay) effect.updateSource({ 'flags.core.overlay': true });
		return ActiveEffect.implementation.create(effect, {
			parent: this,
			keepId: true,
		});
	}

	/** ================================================================= */
	// Document Update Helpers
	/** ================================================================= */

	/** Creates an empty actor group update */
	createGroupUpdate(): ActorGroupUpdate {
		return {
			actorUpdates: {},
			itemCreates: [],
			itemUpdates: [],
			itemDeletes: [],
		};
	}

	/** Applies multiple batched updates to the actor, delaying rendering till the end */
	async applyGroupUpdate(
		data: Partial<ActorGroupUpdate>,
		{ render = true, keepId }: { render?: boolean; keepId?: boolean } = {},
	) {
		const { isEmpty } = foundry.utils;
		const actorUpdates =
			data.actorUpdates && !isEmpty(data.actorUpdates) ? data.actorUpdates : null;
		const itemCreates = data.itemCreates ?? [];
		const itemUpdates = data.itemUpdates ?? [];
		const itemDeletes = data.itemDeletes ?? [];

		const lastRender = !render
			? null
			: itemDeletes.length
				? 'delete'
				: itemUpdates.length
					? 'update'
					: itemCreates.length
						? 'create'
						: 'actorUpdate';

		const operations = [] as any[];

		if (actorUpdates) {
			operations.push({
				action: 'create',
				documentName: 'Actor',
				updates: [{ ...actorUpdates, _id: this.id }],
				parent: this.parent,
				render: lastRender === 'actorUpdate',
			});
		}

		if (itemCreates.length > 0) {
			operations.push({
				action: 'create',
				data: itemCreates,
				documentName: 'Item',
				keepId,
				parent: this,
				render: lastRender === 'create',
			});
		}

		if (itemUpdates.length > 0) {
			operations.push({
				action: 'update',
				documentName: 'Item',
				updates: itemUpdates,
				parent: this,
				render: lastRender === 'update',
			});
		}

		if (itemDeletes.length > 0) {
			operations.push({
				action: 'delete',
				documentName: 'Item',
				ids: itemDeletes,
				parent: this,
				render: lastRender === 'delete',
			});
		}

		await foundry.documents.modifyBatch(operations);
	}

	/** ================================================================= */
	// Document Update Hooks
	/** ================================================================= */

	/** ---------------------------------- */
	// Pre Create
	/** ---------------------------------- */

	/** @inheritdoc */
	override async _preCreate(...[data, options, user]: Parameters<Actor['_preCreate']>) {
		await super._preCreate(data, options, user);

		// Add schema version
		const version: number = MigrationRunnerBase.LATEST_MIGRATION_VERSION;
		const docVersion = this.system.migrationData?.version;

		if (!docVersion) {
			this.updateSource({
				// @ts-expect-error
				'system.migrationData': {
					version,
					type: 'Actor',
				},
			});
		} else if (docVersion < version) {
			// Handle document migration
			await handleDocumentImportMigration(this);
		}

		// Call Sub Methods
		if (this.isCreature()) this._preCreateCreature(data, options, user);
		if (this.isParty()) this._preCreateParty(data, options, user);
		if (this.isVehicle()) this._preCreateVehicle(data, options, user);
	}

	/** ---------------------------------- */
	// Pre Create (Vehicle)
	/** ---------------------------------- */
	async _preCreateVehicle(
		this: Actor.OfType<'vehicle'>,
		...[data, _options, _user]: Parameters<Actor['_preCreate']>
	) {
		const size = (data as any)?.system?.traits?.size ?? 'lg';
		const dimension = CONFIG.A5E.tokenDimensions[size] ?? 1;

		const traits = (data as any)?.system?.traits ?? {};

		const sizeDefaults = ActorA5E.getVehicleSizeDefaults(size);
		const sizeUpdates = Object.fromEntries(
			Object.entries(ActorA5E.VEHICLE_SIZE_DEFAULT_PATHS)
				.filter(([path]) => !foundry.utils.hasProperty(data as object, path))
				.map(([path, key]) => [path, sizeDefaults[key]]),
		);

		(this as any).updateSource({
			...sizeUpdates,
			'system.traits.size': size,
			prototypeToken: { actorLink: true, width: dimension, height: dimension },
			...(traits.damageImmunities
				? {}
				: { 'system.traits.damageImmunities': ['poison', 'psychic'] }),
			...(traits.conditionImmunities
				? {}
				: {
						'system.traits.conditionImmunities': [
							'blinded',
							'charmed',
							'confused',
							'deafened',
							'fatigue',
							'frightened',
							'incapacitated',
							'paralyzed',
							'petrified',
							'poisoned',
							'prone',
							'slowed',
							'strife',
							'stunned',
							'unconscious',
						],
					}),
		});
	}

	/** ---------------------------------- */
	// Pre Create (Creature)
	/** ---------------------------------- */
	async _preCreateCreature(
		this: Creature,
		...[data, options, user]: Parameters<Actor['_preCreate']>
	) {
		if (!['character', 'npc'].includes(this.type)) return;

		// Call Sub Methods
		if (this.isChar()) this._preCreateChar(data, options, user);
		if (this.isNPC()) this._preCreateNPC(data, options, user);
	}

	/** ---------------------------------- */
	// Pre Create (Char)
	/** ---------------------------------- */
	async _preCreateChar(
		this: Actor.OfType<'character'>,
		...[_data, _options, _user]: Parameters<Actor['_preCreate']>
	) {
		const prototypeToken = { vision: true, actorLink: true, disposition: 1 };
		// @ts-expect-error
		this.updateSource({ prototypeToken });
	}

	/** ---------------------------------- */
	// Pre Create (NPC)
	/** ---------------------------------- */
	async _preCreateNPC(
		this: Actor.OfType<'npc'>,
		...[_data, _options, _user]: Parameters<Actor['_preCreate']>
	) {}

	/** ---------------------------------- */
	// Pre Create (Party)
	/** ---------------------------------- */
	async _preCreateParty(
		this: Actor.OfType<'party'>,
		...[_data, _options, _user]: Parameters<Actor['_preCreate']>
	) {
		// Update prototype token
		const prototypeToken = { actorLink: true, disposition: 1 };
		// @ts-expect-error
		this.updateSource({ prototypeToken });

		// Update ownership
		// @ts-expect-error
		this.updateSource({ 'ownership.default': 2 });
	}

	/** ---------------------------------- */
	// Pre Update
	/** ---------------------------------- */

	/** @inheritdoc */
	override async _preUpdate(...[changed, options, user]: Parameters<Actor['_preUpdate']>) {
		const levels = this.isCreature() ? this.#extractConditionLevels(changed, options, user) : {};

		await super._preUpdate(changed, options, user);

		// Call Sub Modules
		if (this.isCreature()) this._preUpdateCreature(changed, options, user);
		if (this.isParty()) this._preUpdateParty(changed, options, user);
		if (this.isVehicle()) this._preUpdateVehicle(changed, options, user);

		for (const [id, level] of Object.entries(levels)) this.setConditionLevel(id, level);
	}

	/** Removes condition attribute writes from an update and returns them as levels. */
	#extractConditionLevels(
		changed: Record<string, any>,
		options: Record<string, any>,
		user: User.Implementation,
	) {
		const attributes = changed.system?.attributes;
		const levels: Record<string, number> = {};
		if (!attributes || options.fromCondition) return levels;

		for (const id of CONFIG.A5E.conditionLevelAttributes) {
			if (!(id in attributes)) continue;
			if (!game.a5e.ConditionManager.conditions.has(id)) continue;
			if (game.user.id === user.id) levels[id] = Number(attributes[id]) || 0;
			delete attributes[id];
		}

		return levels;
	}

	/** ---------------------------------- */
	// Pre Update (Vehicle)
	/** ---------------------------------- */
	_preUpdateVehicle(
		this: Actor.OfType<'vehicle'>,
		...[changed, _options, _user]: Parameters<Actor['_preUpdate']>
	) {
		if ((foundry.utils.getProperty(changed, 'system.attributes.hp.value') as number) < 0) {
			foundry.utils.setProperty(changed, 'system.attributes.hp.value', 0);
		}

		const newSize = foundry.utils.getProperty(changed, 'system.traits.size') as string | undefined;
		const automateTokenSize =
			this.flags?.a5e?.automatePrototypeTokenSize ??
			game.settings.get('a5e', 'automatePrototypeTokenSize') ??
			true;

		if (newSize && automateTokenSize) {
			const dimension = CONFIG.A5E.tokenDimensions[newSize];
			foundry.utils.setProperty(changed, 'prototypeToken.height', dimension);
			foundry.utils.setProperty(changed, 'prototypeToken.width', dimension);
		}

		if (newSize) {
			const oldDefaults = ActorA5E.getVehicleSizeDefaults(this._source.system.traits.size);
			const newDefaults = ActorA5E.getVehicleSizeDefaults(newSize);

			for (const [path, key] of Object.entries(ActorA5E.VEHICLE_SIZE_DEFAULT_PATHS)) {
				if (foundry.utils.hasProperty(changed, path)) continue;
				if (foundry.utils.getProperty(this._source, path) !== oldDefaults[key]) continue;

				foundry.utils.setProperty(changed, path, newDefaults[key]);
			}
		}
	}

	/** ---------------------------------- */
	// Pre Create (Creature)
	/** ---------------------------------- */
	async _preUpdateCreature(
		this: Creature,
		...[changed, _options, _user]: Parameters<Actor['_preUpdate']>
	) {
		// If hp drops below 0, set the value to 0.
		if ((foundry.utils.getProperty(changed, 'system.attributes.hp.value') as number) < 0) {
			foundry.utils.setProperty(changed, 'system.attributes.hp.value', 0);
		}

		// If temp hp drops to or below 0, set the value to 0.
		if ((foundry.utils.getProperty(changed, 'system.attributes.hp.temp') as number) <= 0) {
			foundry.utils.setProperty(changed, 'system.attributes.hp.temp', 0);
		}

		// Reset death save counters
		const isUnconscious = this.system.attributes.hp.value === 0;
		const willRegainConsciousness =
			(foundry.utils.getProperty(changed, 'system.attributes.hp.value') as number) > 0;

		if (isUnconscious && willRegainConsciousness) {
			foundry.utils.setProperty(changed, 'system.attributes.death.success', 0);
			foundry.utils.setProperty(changed, 'system.attributes.death.failure', 0);
		}

		// Update prototype token sizes to reflect the actor's token size
		const automateTokenSize =
			this.flags?.a5e?.automatePrototypeTokenSize ??
			game.settings.get('a5e', 'automatePrototypeTokenSize') ??
			true;

		if (automateTokenSize) {
			if (foundry.utils.getProperty(changed, 'system.traits.size')) {
				// @ts-expect-error
				const newSize = changed?.system?.traits?.size;

				// If titanic token is already larger than 5, don't change it
				if (newSize !== 'titan' || (this.prototypeToken.width ?? 1) < 5) {
					foundry.utils.setProperty(
						changed,
						'prototypeToken.height',
						CONFIG.A5E.tokenDimensions[newSize],
					);
					foundry.utils.setProperty(
						changed,
						'prototypeToken.width',
						CONFIG.A5E.tokenDimensions[newSize],
					);
				}
			}
		}

		// Concentration Check Automation
		const isConcentrating = this.statuses.has('concentration');
		const hp = foundry.utils.getProperty(changed, 'system.attributes.hp.value') as number;
		// TODO: Respect Limit
		if (isConcentrating && this.system.attributes.hp.value > hp) {
			this.createConcentrationCheckCard(this.system.attributes.hp.value - hp);
		}
	}

	/** ---------------------------------- */
	// Pre Create (Char)
	/** ---------------------------------- */
	async _preUpdateChar(
		this: Actor.OfType<'character'>,
		...[_changed, _options, _user]: Parameters<Actor['_preUpdate']>
	) {}

	/** ---------------------------------- */
	// Pre Create (NPC)
	/** ---------------------------------- */
	async _preUpdateNPC(
		this: Actor.OfType<'npc'>,
		...[_changed, _options, _user]: Parameters<Actor['_preUpdate']>
	) {}

	/** ---------------------------------- */
	// Pre Create (Party)
	/** ---------------------------------- */
	async _preUpdateParty(
		this: Actor.OfType<'party'>,
		...[_changed, _options, _user]: Parameters<Actor['_preUpdate']>
	) {}

	/** ---------------------------------- */
	// On Create
	/** ---------------------------------- */
	override _onCreate(...[data, options, userId]: Parameters<Actor['_onCreate']>) {
		super._onCreate(data, options, userId);

		// Call Sub Methods
		if (this.isCreature()) this._onCreateCreature(data, options, userId);
		if (this.isParty()) this._onCreateParty(data, options, userId);
	}

	/** ---------------------------------- */
	// On Create (Creature)
	/** ---------------------------------- */
	_onCreateCreature(this: Creature, ...[data, options, userId]: Parameters<Actor['_onCreate']>) {
		if (!['character', 'npc'].includes(this.type)) return;

		// Call Sub Methods
		if (this.isChar()) this._onCreateChar(data, options, userId);
		if (this.isNPC()) this._onCreateNPC(data, options, userId);
	}

	/** ---------------------------------- */
	// On Create (Char)
	/** ---------------------------------- */
	_onCreateChar(
		this: Actor.OfType<'character'>,
		...[_data, _options, userId]: Parameters<Actor['_onCreate']>
	) {
		if (game.user.id !== userId) return;
		this._fixNestedUuids();
	}

	/** ---------------------------------- */
	// On Create (NPC)
	/** ---------------------------------- */
	_onCreateNPC(
		this: Actor.OfType<'npc'>,
		...[_data, _options, _userId]: Parameters<Actor['_onCreate']>
	) {}

	/** ---------------------------------- */
	// On Create (Party)
	/** ---------------------------------- */
	_onCreateParty(
		this: Actor.OfType<'party'>,
		...[_data, _options, _userId]: Parameters<Actor['_onCreate']>
	) {}

	/** ---------------------------------- */
	// On Update
	/** ---------------------------------- */
	/** @inheritdoc */
	override _onUpdate(...[changed, options, userId]: Parameters<Actor['_onUpdate']>) {
		super._onUpdate(changed, options, userId);

		// Call Sub Modules
		if (this.isCreature()) this._onUpdateCreature(changed, options, userId);
		if (this.isParty()) this._onUpdateParty(changed, options, userId);
		if (this.isVehicle()) this._onUpdateVehicle(changed, options, userId);

		if (this.isCreature() && foundry.utils.hasProperty(changed, 'system.abilities')) {
			this._refreshDrivenVehicles();
		}
	}

	/** ---------------------------------- */
	// On Update (Vehicle)
	/** ---------------------------------- */
	_onUpdateVehicle(
		this: Actor.OfType<'vehicle'>,
		...[changed, _options, userId]: Parameters<Actor['_onUpdate']>
	) {
		const applyBloodied = game.settings.get('a5e', 'automateBloodiedApplication') ?? true;
		if (applyBloodied) automateHpConditions(this, changed, userId, 'bloodied');
	}

	_refreshDrivenVehicles() {
		for (const actor of game.actors ?? []) {
			if (!(actor instanceof ActorA5E) || !actor.isVehicle()) continue;
			if ((actor as any).system.driver !== this.uuid) continue;

			actor.reset();

			(Hooks as any).callAll('updateActor', actor, {}, { diff: true }, game.user?.id);
		}
	}

	/** ---------------------------------- */
	// On Update (Creature)
	/** ---------------------------------- */
	_onUpdateCreature(this: Creature, ...[changed, options, userId]: Parameters<Actor['_onUpdate']>) {
		const applyBloodied = game.settings.get('a5e', 'automateBloodiedApplication') ?? true;
		const applyUnconscious = game.settings.get('a5e', 'automateUnconsciousApplication') ?? true;
		if (applyBloodied) automateHpConditions(this, changed, userId, 'bloodied');
		if (applyUnconscious) automateHpConditions(this, changed, userId, 'unconscious');

		// Call Sub Methods
		if (this.isChar()) this._onUpdateChar(changed, options, userId);
		if (this.isNPC()) this._onUpdateNPC(changed, options, userId);
	}

	/** ---------------------------------- */
	// On Update (Char)
	/** ---------------------------------- */
	_onUpdateChar(
		this: Actor.OfType<'character'>,
		...[changed, _options, userId]: Parameters<Actor['_onUpdate']>
	) {
		void endStanceAtZeroHp(this, changed, userId);
	}

	/** ---------------------------------- */
	// On Update (NPC)
	/** ---------------------------------- */
	_onUpdateNPC(
		this: Actor.OfType<'npc'>,
		...[_changed, _options, _userId]: Parameters<Actor['_onUpdate']>
	) {}

	/** ---------------------------------- */
	// On Update (Party)
	/** ---------------------------------- */
	_onUpdateParty(
		this: Actor.OfType<'party'>,
		...[_changed, _options, _userId]: Parameters<Actor['_onUpdate']>
	) {}
}

export type A5EChar = ActorA5E<'character'>;
export type A5ENPC = ActorA5E<'npc'>;
export type A5EParty = ActorA5E<'party'>;

export type ActorGroupUpdate = {
	actorUpdates: Record<string, unknown>;
	itemCreates: ({ _id: string } & Record<string, unknown>)[];
	itemUpdates: ({ _id: string } & Record<string, unknown>)[];
	itemDeletes: string[];
};

export { ActorA5E };
