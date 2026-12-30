import registerModuleIncompatibilities from './config/premiumContent/moduleIncompatibilities.ts';
import registerProductLineConfig from './config/premiumContent/productLines.ts';
import registerPremiumContentConfig from './config/premiumContent/products.ts';
import registerPublisherConfig from './config/premiumContent/publishers.ts';
import registerActionsConfig from './config/registerActionsConfig.ts';
import registerActiveEffectConfig from './config/registerActiveEffectConfig.ts';
import registerBonusesConfig from './config/registerBonusesConfig.ts';
import registerCharacterClassesConfig from './config/registerCharacterClassesConfig.ts';
import registerClassesConfig from './config/registerClassesConfig.ts';
import registerConditionsConfig from './config/registerConditionsConfig.ts';
import registerContextsConfig from './config/registerContextsConfig.ts';
import registerDefaultItemsConfig from './config/registerDefaultItemsConfig.ts';
import registerEffectGroupConfig from './config/registerEffectGroupConfig.ts';
import registerEffectLocalizationConfig from './config/registerEffectLocalizationConfig.ts';
import registerEncounterElements from './config/registerEncounterElements.ts';
import registerFilterConfig from './config/registerFilterConfig.ts';
import registerGrantsConfig from './config/registerGrantsConfig.ts';
import PRELOCALIZED_KEYS from './config/registerPreLocalizationProperties.ts';
import registerReducerConfig from './config/registerReducerConfig.ts';
import { registerResourcesConfig } from './config/registerResourcesConfig.ts';
import registerSettingsConfig from './config/registerSettingsConfig.ts';

/* ------------------------------------------------- */
/*                    Constants                      */
/* ------------------------------------------------- */

const ARMOR_MODES = {
	ADD: 1,
	OVERRIDE: 2,
};

/**
 * XP required to achieve each character level.
 */
const CHARACTER_EXP_LEVELS = [
	0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000,
	195000, 225000, 265000, 305000, 355000,
] as const;

/**
 * XP granted for each challenge rating.
 * @enum {number}
 */
const CR_EXP_LEVELS = {
	0: 10,
	'1/8': 25,
	'1/4': 50,
	'1/2': 100,
	1: 200,
	2: 450,
	3: 700,
	4: 1100,
	5: 1800,
	6: 2300,
	7: 2900,
	8: 3900,
	9: 5000,
	10: 5900,
	11: 7200,
	12: 8400,
	13: 10000,
	14: 11500,
	15: 13000,
	16: 15000,
	17: 18000,
	18: 20000,
	19: 22000,
	20: 25000,
	21: 33000,
	22: 41000,
	23: 50000,
	24: 62000,
	25: 75000,
	26: 90000,
	27: 105000,
	28: 120000,
	29: 135000,
	30: 155000,
};

/**
 * Condition states for shields.
 */
const DAMAGED_STATES = {
	INTACT: 0,
	DAMAGED: 1,
	BROKEN: 2,
};

/**
 * Supported dice roll modes
 */
const DICE_ROLL_MODES = {
	blind: 'A5E.diceRollModes.blind',
	gm: 'A5E.diceRollModes.gm',
	public: 'A5E.diceRollModes.public',
	self: 'A5E.diceRollModes.self',
	ic: 'In Character',
};

const DICE_SIDES = [0, 4, 6, 8, 10, 12, 20, 100] as const;

const DICE_SIDES_MAP = {
	0: 0,
	1: 4,
	2: 6,
	3: 8,
	4: 10,
	5: 12,
	6: 20,
	7: 100,
} as const;

/**
 * Enum for object equipped state
 */
const EQUIPPED_STATES = {
	NOT_CARRIED: 0,
	CARRIED: 1,
	EQUIPPED: 2,
};

const FOLLOWER_EXPERIENCE_RANKS = ['inexperienced', 'seasoned', 'expert'] as const;
const FEATURES_LIST = ['background', 'class', 'culture', 'destiny', 'heritage'] as const;
const MONSTER_FEATURE_LIST = ['legendaryAction', 'monster', 'naturalWeapon'] as const;

/**
 * Enum for object prepared state
 */
const PREPARED_STATES = {
	UNPREPARED: 0,
	PREPARED: 1,
	ALWAYS_PREPARED: 2,
};

/**
 * Enum for supported d20 roll modes.
 */
const ROLL_MODE = {
	NORMAL: 0,
	ADVANTAGE: 1,
	DISADVANTAGE: -1,
};

/* ------------------------------------------------- */
/*                    Config
/* ------------------------------------------------- */

/**
 * The set of ability scores used within the system.
 * @enum {string}
 */
const abilities = {
	str: 'A5E.abilities.strength',
	dex: 'A5E.abilities.dexterity',
	con: 'A5E.abilities.constitution',
	int: 'A5E.abilities.intelligence',
	wis: 'A5E.abilities.wisdom',
	cha: 'A5E.abilities.charisma',
};

/**
 * Localized abbreviations for ability scores.
 * @enum {string}
 */
const abilityAbbreviations = {
	str: 'A5E.abilities.abbreviations.strength',
	dex: 'A5E.abilities.abbreviations.dexterity',
	con: 'A5E.abilities.abbreviations.constitution',
	int: 'A5E.abilities.abbreviations.intelligence',
	wis: 'A5E.abilities.abbreviations.wisdom',
	cha: 'A5E.abilities.abbreviations.charisma',
};

/**
 * Localized abbreviations for activation costs.
 * @enum {string}
 */
const abilityActivationTypes = {
	action: 'A5E.actions.headings.activation.action',
	bonusAction: 'A5E.actions.headings.activation.bonusAction',
	day: 'A5E.durations.day',
	hour: 'A5E.durations.hour',
	lairAction: 'A5E.actions.headings.activation.lairAction',
	legendaryAction: 'A5E.actions.headings.activation.legendaryAction',
	minute: 'A5E.durations.minute',
	none: 'A5E.None',
	objectInteraction: 'A5E.actions.headings.activation.objectInteraction',
	reaction: 'A5E.actions.headings.activation.reaction',
	special: 'A5E.actions.headings.activation.special',
	week: 'A5E.durations.week',
};

/**
 * Localized abbreviations for plural activation costs.
 * @enum {string}
 */
const abilityActivationTypesPlural = {
	action: 'A5E.actions.headings.activation.actionPlural',
	bonusAction: 'A5E.actions.headings.activation.bonusActionPlural',
	day: 'A5E.durations.dayPlural',
	hour: 'A5E.durations.hourPlural',
	lairAction: 'A5E.actions.headings.activation.lairActionPlural',
	legendaryAction: 'A5E.actions.headings.activation.legendaryActionPlural',
	minute: 'A5E.durations.minutePlural',
	none: 'A5E.None',
	objectInteraction: 'A5E.actions.headings.activation.objectInteractionPlural',
	reaction: 'A5E.actions.headings.activation.reaction',
	special: 'A5E.actions.headings.activation.special',
	week: 'A5E.durations.weekPlural',
};

const actionOptions = {
	abilityCheck: 'A5E.actions.headings.options.abilityCheck',
	attack: 'A5E.actions.headings.options.attack',
	damage: 'A5E.actions.headings.options.damage',
	healing: 'A5E.actions.headings.options.healing',
	savingThrow: 'A5E.actions.headings.options.savingThrow',
};

/**
 * The set of possible creature sizes in the system.
 * @enum {string}
 */
const actorSizes = {
	tiny: 'A5E.traits.size.categories.tiny',
	sm: 'A5E.traits.size.categories.small',
	med: 'A5E.traits.size.categories.medium',
	lg: 'A5E.traits.size.categories.large',
	huge: 'A5E.traits.size.categories.huge',
	grg: 'A5E.traits.size.categories.gargantuan',
	titan: 'A5E.traits.size.categories.titanic',
};

const originItemTypes = [
	'archetype',
	'background',
	'class',
	'culture',
	'destiny',
	'heritage',
] as const;

const alignments = {
	chaotic: 'Chaotic',
	evil: 'Evil',
	good: 'Good',
	lawful: 'Lawful',
	neutral: 'Neutral',
};

const ammunitionDamageModes = {
	bonus: 'A5E.ammunition.damageModes.bonus',
	override: 'A5E.ammunition.damageModes.override',
};

const ammunitionProperties = {
	explosive: 'A5E.ammunition.properties.explosive',
	flaming: 'A5E.ammunition.properties.flaming',
	punching: 'A5E.ammunition.properties.punching',
};

const appliedArmorTypes = {
	armor: 'A5E.armorClass.appliedArmorTypes.armor',
	underarmor: 'A5E.armorClass.appliedArmorTypes.underarmor',
};

const areaIcons = {
	none: '<i class="fa-solid fa-times-circle"></i>',
	circle: '<i class="fa-regular fa-circle"></i>',
	cone: '<i class="fa-solid fa-wifi"></i>',
	cube: '<i class="fa-solid fa-cube"></i>',
	cylinder: '<i class="fa-solid fa-circle"></i>',
	emanation: '<i class="fa-regular fa-circle-dot"></i>',
	line: '<i class="fa-solid fa-grip-lines"></i>',
	sphere: '<i class="fa-solid fa-meteor"></i>',
	square: '<i class="fa-regular fa-square-full"></i>',
	wall: '<i class="fa-solid fa-road-spikes"></i>',
};

const areaTypes = {
	circle: 'A5E.area.circle',
	cone: 'A5E.area.cone',
	cube: 'A5E.area.cube',
	cylinder: 'A5E.area.cylinder',
	emanation: 'A5E.area.emanation',
	line: 'A5E.area.line',
	sphere: 'A5E.area.sphere',
	square: 'A5E.area.square',
	wall: 'A5E.area.wall',
};

/**
 * Maps the area types to template shapes
 */
const areaTemplates = {
	circle: 'circle',
	cone: 'cone',
	cube: 'rect',
	cylinder: 'circle',
	line: 'ray',
	sphere: 'circle',
	square: 'rect',
};

/**
 * The set of core armor types in the system.
 * @enum {string}
 */
const armor = {
	light: 'A5E.armorClass.types.light',
	medium: 'A5E.armorClass.types.medium',
	heavy: 'A5E.armorClass.types.heavy',
	shield: 'A5E.armorClass.types.shield',
};

const armorModes = {
	1: 'A5E.armorClass.modes.add',
	2: 'A5E.armorClass.modes.override',
};

const armorMods = {
	biosensors: 'A5E.armorClass.mods.biosensors',
	dronePort: 'A5E.armorClass.mods.dronePort',
	environmentalRecycling: 'A5E.armorClass.mods.environmentalRecycling',
	floodlights: 'A5E.armorClass.mods.floodlights',
	gliderWings: 'A5E.armorClass.mods.gliderWings',
	grapplingHook: 'A5E.armorClass.mods.grapplingHook',
	groundAnchors: 'A5E.armorClass.mods.groundAnchors',
	hazmatSealing: 'A5E.armorClass.mods.hazmatSealing',
	improvedColdShielding: 'A5E.armorClass.mods.improvedColdShielding',
	improvedHeatShielding: 'A5E.armorClass.mods.improvedHeatShielding',
	improvedWeaponHatch: 'A5E.armorClass.mods.improvedWeaponHatch',
	integratedFirstAid: 'A5E.armorClass.mods.integratedFirstAid',
	integratedJetpack: 'A5E.armorClass.mods.integratedJetpack',
	integratedTool: 'A5E.armorClass.mods.integratedTool',
	kineticAssistance: 'A5E.armorClass.mods.kineticAssistance',
	massJammer: 'A5E.armorClass.mods.massJammer',
	mindshielding: 'A5E.armorClass.mods.mindshielding',
	nightvisionGoggles: 'A5E.armorClass.mods.nightvisionGoggles',
	personalJammer: 'A5E.armorClass.mods.personalJammer',
	pocket: 'A5E.armorClass.mods.pocket',
	powerClaw: 'A5E.armorClass.mods.powerClaw',
	rechargePort: 'A5E.armorClass.mods.rechargePort',
	reconApparatus: 'A5E.armorClass.mods.reconApparatus',
	repairKit: 'A5E.armorClass.mods.repairKit',
	secondaryArmorPlating: 'A5E.armorClass.mods.secondaryArmorPlating',
	weaponHatch: 'A5E.armorClass.mods.weaponHatch',
};

/**
 * The set of core armor properties in the system.
 * @enum {string}
 */
const armorProperties = {
	camouflaged: 'A5E.armorClass.properties.camouflaged',
	cloaking: 'A5E.armorClass.properties.cloaking',
	coldShielding: 'A5E.armorClass.properties.coldShielding',
	greased: 'A5E.armorClass.properties.greased',
	heatShielding: 'A5E.armorClass.properties.heatShielding',
	mirrored: 'A5E.armorClass.properties.mirrored',
	shearThickening: 'A5E.armorClass.properties.shearThickening',
	spiked: 'A5E.armorClass.properties.spiked',
	stealthy: 'A5E.objects.properties.stealthy',
	storage: 'A5E.objects.properties.storage',
};

/**
 * The set of core armor types in the system in plural form.
 * @enum {string}
 */
const armorPlural = {
	light: 'A5E.armorClass.types.light',
	medium: 'A5E.armorClass.types.medium',
	heavy: 'A5E.armorClass.types.heavy',
	shield: 'A5E.armorClass.types.shieldPlural',
};

const attackTypes = {
	meleeWeaponAttack: 'A5E.attacks.types.meleeWeapon',
	rangedWeaponAttack: 'A5E.attacks.types.rangedWeapon',
	meleeSpellAttack: 'A5E.attacks.types.meleeSpell',
	rangedSpellAttack: 'A5E.attacks.types.rangedSpell',
};

const biomes = {
	astralPlane: 'A5E.biomes.astralPlane',
	caves: 'A5E.biomes.caves',
	celestialInfluence: 'A5E.biomes.celestialInfluence',
	coastal: 'A5E.biomes.coastal',
	dragons: 'A5E.biomes.dragons',
	elementalPlaneOfFire: 'A5E.biomes.elementalPlaneOfFire',
	elementalPlaneOfWater: 'A5E.biomes.elementalPlaneOfWater',
	everywhere: 'A5E.biomes.everywhere',
	flowerFields: 'A5E.biomes.flowerFields',
	graveyard: 'A5E.biomes.graveyard',
	heavyAberrationInfluence: 'A5E.biomes.heavyAberrationInfluence',
	hells: 'A5E.biomes.hells',
	holySites: 'A5E.biomes.holySites',
	iceFields: 'A5E.biomes.iceFields',
	jungles: 'A5E.biomes.jungles',
	lakeCountry: 'A5E.biomes.lakeCountry',
	mountainPasses: 'A5E.biomes.mountainPasses',
	openOcean: 'A5E.biomes.openOcean',
	riverBanks: 'A5E.biomes.riverBanks',
	shadowPlane: 'A5E.biomes.shadowPlane',
	shallowSeas: 'A5E.biomes.shallowSeas',
	tropics: 'A5E.biomes.tropics',
	treasureHoards: 'A5E.biomes.treasureHoards',
	tundra: 'A5E.biomes.tundra',
	underground: 'A5E.biomes.underground',
	upperPlanes: 'A5E.biomes.upperPlanes',
	urban: 'A5E.biomes.urban',
	varies: 'A5E.biomes.varies',
	vegetation: 'A5E.biomes.vegetation',
	volcanic: 'A5E.biomes.volcanic',
	wizardsLaboratory: 'A5E.biomes.wizardsLaboratory',
	woodlands: 'A5E.biomes.woodlands',
};

const carryCapacityMultiplier = {
	tiny: 0.5,
	sm: 1,
	med: 1,
	lg: 2,
	huge: 4,
	grg: 8,
	titan: 16,
};

const capacityTypes = {
	bulk: 'A5E.capacity.type.bulk',
	count: 'A5E.capacity.type.count',
	weight: 'A5E.capacity.type.weight',
};

/**
 *
 */
const chatCardTypes = [
	'abilityCheck',
	'hitDice',
	'item',
	'rollTableOutput',
	'savingThrow',
	'skillCheck',
] as const;

const containerSortDirections = {
	ascending: 'A5E.objects.containers.sortDirection.ascending',
	descending: 'A5E.objects.containers.sortDirection.descending',
};

const containerSortMethods = {
	none: 'A5E.None',
	alphabetical: 'A5E.objects.containers.sortMethod.alphabetical',
	quantity: 'A5E.objects.containers.sortMethod.quantity',
	weight: 'A5E.objects.containers.sortMethod.weight',
};

/**
 * The default creature types.
 * @enum {string}
 */
const creatureTypes = {
	aberration: 'A5E.details.creature.types.aberration',
	beast: 'A5E.details.creature.types.beast',
	celestial: 'A5E.details.creature.types.celestial',
	construct: 'A5E.details.creature.types.construct',
	dragon: 'A5E.details.creature.types.dragon',
	elemental: 'A5E.details.creature.types.elemental',
	fey: 'A5E.details.creature.types.fey',
	fiend: 'A5E.details.creature.types.fiend',
	giant: 'A5E.details.creature.types.giant',
	humanoid: 'A5E.details.creature.types.humanoid',
	monstrosity: 'A5E.details.creature.types.monstrosity',
	ooze: 'A5E.details.creature.types.ooze',
	plant: 'A5E.details.creature.types.plant',
	undead: 'A5E.details.creature.types.undead',
};

const currencyDenominations = {
	cp: 'A5E.currency.copper',
	sp: 'A5E.currency.silver',
	ep: 'A5E.currency.electrum',
	gp: 'A5E.currency.gold',
	pp: 'A5E.currency.platinum',
	cr: 'A5E.currency.credits',
} as const;

const denominationRates = {
	cp: 1,
	sp: 10,
	ep: 50,
	gp: 100,
	pp: 1000,
	cr: 100,
} as const;

const currencyToCopper = {
	cp: (v: number) => v,
	sp: (v: number) => v * 10,
	ep: (v: number) => v * 50,
	gp: (v: number) => v * 100,
	pp: (v: number) => v * 1000,
	cr: (v: number) => v * 100,
};

/** @deprecated */
const currencyToGold = {
	cp: (v: number) => v * 0.01,
	sp: (v: number) => v * 0.1,
	ep: (v: number) => v * 0.2,
	gp: (v: number) => v,
	pp: (v: number) => v * 10,
	cr: (v: number) => v,
};

const damagedStates = {
	0: 'A5E.damagedState.intact',
	1: 'A5E.damagedState.damaged',
	2: 'A5E.damagedState.broken',
};

const scalingModes = {
	cantrip: 'A5E.scaling.modes.cantrip',
	spellLevel: 'A5E.scaling.modes.spellLevel',
	spellPoints: 'A5E.scaling.modes.spellPoints',
	artifactCharges: 'A5E.scaling.modes.artifactCharges',
	actionUses: 'A5E.scaling.modes.actionUses',
	itemUses: 'A5E.scaling.modes.itemUses',
	resourceUses: 'A5E.scaling.modes.resourceUses',
};

const baseScalingModes = {
	cantrip: 'A5E.scaling.modes.cantrip',
	spellLevel: 'A5E.scaling.modes.spellLevel',
	spellPoints: 'A5E.scaling.modes.spellPoints',
	artifactCharges: 'A5E.scaling.modes.artifactCharges',
	actionUses: 'A5E.scaling.modes.actionUses',
	itemUses: 'A5E.scaling.modes.itemUses',
};

const targetScalingModes = {
	cantrip: 'A5E.scaling.modes.cantrip',
	spellLevel: 'A5E.scaling.modes.spellLevel',
	spellPoints: 'A5E.scaling.modes.spellPoints',
	artifactCharges: 'A5E.scaling.modes.artifactCharges',
	actionUses: 'A5E.scaling.modes.actionUses',
	itemUses: 'A5E.scaling.modes.itemUses',
};

/**
 * The set of core damage types in the system.
 * @enum {string}
 */
const damageTypes = {
	acid: 'A5E.damageTypes.acid',
	bludgeoning: 'A5E.damageTypes.bludgeoning',
	cold: 'A5E.damageTypes.cold',
	fire: 'A5E.damageTypes.fire',
	force: 'A5E.damageTypes.force',
	lightning: 'A5E.damageTypes.lightning',
	necrotic: 'A5E.damageTypes.necrotic',
	piercing: 'A5E.damageTypes.piercing',
	poison: 'A5E.damageTypes.poison',
	psychic: 'A5E.damageTypes.psychic',
	radiant: 'A5E.damageTypes.radiant',
	slashing: 'A5E.damageTypes.slashing',
	thunder: 'A5E.damageTypes.thunder',
};

const damageColors = {
	acid: '#a9b920',
	bludgeoning: '#b9a137',
	cold: '#99d9d9',
	fire: '#f18131',
	force: '#6f599a',
	lightning: '#f9d130',
	necrotic: '#7a7e88',
	piercing: '#c13129',
	poison: '#a140a1',
	psychic: '#f95889',
	radiant: '#dfa6df',
	slashing: '#b8b8d0',
	thunder: '#e2c269',
};

const dieModifiers = {
	cf: 'Count Failures',
	cs: 'Count Success',
	d: 'Drop',
	df: 'Deduct Failures',
	dh: 'Drop Highest',
	dl: 'Drop Lowest',
	even: 'Count Even',
	k: 'Keep',
	kh: 'Keep Highest',
	kl: 'Keep Lowest',
	max: 'Maximum',
	min: 'Minimum',
	ms: 'Margin Success',
	odd: 'Count Odd',
	r: 'Reroll',
	rr: 'Reroll Recursive',
	sf: 'Subtract Failures',
	x: 'Explode',
	xo: 'Explode Once',
};

const defaultActorImportCompendia = {
	inventory: 'a5e.a5e-adventuring-gear',
	maneuvers: 'a5e.a5e-maneuvers',
	spells: 'a5e.a5e-spells',
};

const endemicProperties = {
	boon: 'A5E.objects.endemicLife.properties.boon',
	hazard: 'A5E.objects.endemicLife.properties.hazard',
	magical: 'A5E.objects.endemicLife.properties.magical',
	material: 'A5E.objects.endemicLife.properties.material',
	mundane: 'A5E.objects.endemicLife.properties.mundane',
};

const endemicTypes = {
	creature: 'A5E.objects.endemicLife.types.creature',
	fungus: 'A5E.objects.endemicLife.types.fungus',
	plant: 'A5E.objects.endemicLife.types.plant',
};

const equippedStates = {
	0: 'A5E.equippedState.notCarried',
	1: 'A5E.equippedState.carried',
	2: 'A5E.equippedState.equipped',
};

const expertiseDiceSidesMap = {
	0: 0,
	1: 4,
	2: 6,
	3: 8,
	4: 10,
	5: 12,
	6: 20,
};

const expertiseDiceSidesMapInverted = {
	0: 0,
	4: 1,
	6: 2,
	8: 3,
	10: 4,
	12: 5,
	20: 6,
};

const featTypes = {
	basic: 'A5E.features.featTypes.basic',
	first: 'A5E.features.featTypes.first',
	second: 'A5E.features.featTypes.second',
	third: 'A5E.features.featTypes.third',
	fourth: 'A5E.features.featTypes.fourth',
};

const featureTypes = {
	background: 'A5E.features.types.background',
	boon: 'A5E.features.types.boon',
	class: 'A5E.features.types.class',
	culture: 'A5E.features.types.culture',
	destiny: 'A5E.features.types.destiny',
	driverFeature: 'A5E.features.types.driverFeature',
	feat: 'A5E.features.types.feat',
	followerFeature: 'A5E.features.types.followerFeature',
	heritage: 'A5E.features.types.heritage',
	knack: 'A5E.features.types.knack',
	legendaryAction: 'A5E.features.types.legendaryAction',
	monster: 'A5E.features.types.monster',
	naturalWeapon: 'A5E.features.types.naturalWeapon',
	paragon: 'A5E.features.types.paragon',
	other: 'A5E.features.types.other',
};

const vehicleSizeDefaults = {
	sm: { str: 10, con: 10, passengers: 1 },
	med: { str: 12, con: 12, passengers: 2 },
	lg: { str: 14, con: 14, passengers: 3 },
	huge: { str: 18, con: 18, passengers: 6 },
	grg: { str: 22, con: 22, passengers: 0 },
	titan: { str: 26, con: 26, passengers: 0 },
};

const vehicleTypes = {
	land: 'A5E.vehicles.singular.land',
	water: 'A5E.vehicles.singular.water',
	air: 'A5E.vehicles.singular.air',
	space: 'A5E.vehicles.singular.space',
};

const vehicleCapacity = {
	sm: { supply: 10, bulky: 2, carry: 300 },
	med: { supply: 15, bulky: 5, carry: 500 },
	lg: { supply: 40, bulky: 10, carry: 2000 },
	huge: { supply: 80, bulky: 20, carry: 4000 },
	grg: { supply: 800, bulky: 200, carry: 40000 },
	titan: { supply: 4000, bulky: 1000, carry: 200000 },
};

const vehicleProperties = {
	armed: 'A5E.vehicle.properties.armed',
	drawn: 'A5E.vehicle.properties.drawn',
	personal: 'A5E.vehicle.properties.personal',
	threeDimensional: 'A5E.vehicle.properties.threeDimensional',
	transport: 'A5E.vehicle.properties.transport',
};

const followerTypes = {
	apothecary: 'A5E.follower.types.apothecary',
	bodyguard: 'A5E.follower.types.bodyguard',
	caretaker: 'A5E.follower.types.caretaker',
	cleaner: 'A5E.follower.types.cleaner',
	cook: 'A5E.follower.types.cook',
	cryptographer: 'A5E.follower.types.cryptographer',
	digger: 'A5E.follower.types.digger',
	diviner: 'A5E.follower.types.diviner',
	footpad: 'A5E.follower.types.footpad',
	gunneryMaster: 'A5E.follower.types.gunneryMaster',
	healer: 'A5E.follower.types.healer',
	interpreter: 'A5E.follower.types.interpreter',
	inventor: 'A5E.follower.types.inventor',
	minstrel: 'A5E.follower.types.minstrel',
	operative: 'A5E.follower.types.operative',
	porter: 'A5E.follower.types.porter',
	sage: 'A5E.follower.types.sage',
	smith: 'A5E.follower.types.smith',
	squire: 'A5E.follower.types.squire',
	teamster: 'A5E.follower.types.teamster',
	torchbearer: 'A5E.follower.types.torchbearer',
};

const followerExperienceTypes = {
	inexperienced: 'A5E.follower.experienceTypes.inexperienced',
	seasoned: 'A5E.follower.experienceTypes.seasoned',
	expert: 'A5E.follower.experienceTypes.expert',
};

/**
 * The set of core healing types in the system.
 * @enum {string}
 */
const healingTypes = {
	healing: 'A5E.healing.title',
	temporaryHealing: 'A5E.healing.temporary',
};

const healingColors = {
	healing: '#eeee9b',
	temporaryHealing: '#2fa6b1',
};

const interactionTypes = {
	basicAction: 'A5E.interactions.types.basicAction',
	downtime: 'A5E.interactions.types.downtime',
	journey: 'A5E.interactions.types.journey',
	other: 'A5E.interactions.types.other',
};

/**
 * List of various item rarities.
 * @enum {string}
 */
const itemRarity = {
	mundane: 'A5E.itemRarities.mundane',
	common: 'A5E.itemRarities.common',
	uncommon: 'A5E.itemRarities.uncommon',
	rare: 'A5E.itemRarities.rare',
	veryRare: 'A5E.itemRarities.veryRare',
	legendary: 'A5E.itemRarities.legendary',
	artifact: 'A5E.itemRarities.artifact',
};

const itemTechLevels = {
	archaic: 'A5E.itemTechLevels.archaic',
	standard: 'A5E.itemTechLevels.standard',
	advanced: 'A5E.itemTechLevels.advanced',
};

/**
 * // List of various item types.
 * @enum {string}
 */
const itemTypes = {
	archetype: 'Types.Item.archetype',
	background: 'TYPES.Item.background',
	class: 'TYPES.Item.class',
	culture: 'TYPES.Item.culture',
	destiny: 'TYPES.Item.destiny',
	feature: 'TYPES.Item.feature',
	hacking: 'TYPES.Item.hacking',
	interaction: 'TYPES.Item.interaction',
	maneuver: 'TYPES.Item.maneuver',
	object: 'TYPES.Item.object',
	spell: 'TYPES.Item.spell',
};

/**
 * List of Inventory Filters
 * @enum {string}
 */
const inventoryFilters = {
	bulk: 'Bulk',
};

const knackTypes = {
	adept: 'Practiced Technique',
	artificer: 'Field Discovery',
	artificerrevised: 'Field Discovery',
	bard: 'Adventuring Trick',
	berserker: 'Developed Talent',
	bloodblade: 'Esoteric Arts',
	champion: "Warrior's Forte",
	cleric: 'Sign of Faith',
	druid: 'Secret of Nature',
	elementalist: 'Elemental Adaptation',
	fighter: 'Soldiering Knack',
	fireLord: 'Edict of Flame',
	herald: 'Divine Lesson',
	gunslinger: 'Trick of the Trail',
	marshal: 'Lesson of War',
	psion: 'Cognitive Discoveries',
	psyknight: 'Psychic Isometrics',
	ranger: 'Exploration Knack',
	rogue: 'Skill Trick',
	savant: 'Clever Scheme',
	scholar: 'Scholarly Discovery',
	scientist: 'Scientific Praxes',
	scout: 'Clever Trick',
	sentinel: 'Teamwork',
	sorcerer: 'Arcane Innovation',
	trooper: 'Drill',
	warcaster: 'Legerdemain',
	warlock: 'Secret of Arcana',
	wielder: 'Artifact Whisper',
	witch: 'Magical Mystery',
	wizard: 'Elective Study',
};

/**
 * Languages a character can learn.
 * @enum {string}
 */
const languages = {
	abyssal: 'A5E.languages.abyssal',
	aquan: 'A5E.languages.aquan',
	auran: 'A5E.languages.auran',
	boggard: 'A5E.languages.boggard',
	celestial: 'A5E.languages.celestial',
	common: 'A5E.languages.common',
	deep: 'A5E.languages.deepSpeech',
	draconic: 'A5E.languages.draconic',
	druidic: 'A5E.languages.druidic',
	dwarvish: 'A5E.languages.dwarvish',
	elvish: 'A5E.languages.elvish',
	giant: 'A5E.languages.giant',
	gnoll: 'A5E.languages.gnoll',
	gnomish: 'A5E.languages.gnomish',
	goblin: 'A5E.languages.goblin',
	grimlock: 'A5E.languages.grimlock',
	grippli: 'A5E.languages.grippli',
	halfling: 'A5E.languages.halfling',
	ignan: 'A5E.languages.ignan',
	infernal: 'A5E.languages.infernal',
	machine: 'A5E.languages.machine',
	minotaur: 'A5E.languages.minotaur',
	mycelial: 'A5E.languages.mycelial',
	orc: 'A5E.languages.orc',
	primordial: 'A5E.languages.primordial',
	sylvan: 'A5E.languages.sylvan',
	terran: 'A5E.languages.terran',
	cant: 'A5E.languages.thievesCant',
	undercommon: 'A5E.languages.undercommon',
};

const maneuverDegrees = {
	0: 'A5E.maneuvers.degrees.0',
	1: 'A5E.maneuvers.degrees.1',
	2: 'A5E.maneuvers.degrees.2',
	3: 'A5E.maneuvers.degrees.3',
	4: 'A5E.maneuvers.degrees.4',
	5: 'A5E.maneuvers.degrees.5',
};

/**
 * Combat Traditions a character can learn.
 * @enum {string}
 */
const maneuverTraditions = {
	aceStarfighter: 'A5E.maneuvers.traditions.aceStarfighter',
	adamantMountain: 'A5E.maneuvers.traditions.adamantMountain',
	arcaneArtillery: 'A5E.maneuvers.traditions.arcaneArtillery',
	arcaneKnight: 'A5E.maneuvers.traditions.arcaneKnight',
	arcaneKnightMartialArtistry: 'A5E.maneuvers.traditions.arcaneKnightMartialArtistry',
	awakenedMind: 'A5E.maneuvers.traditions.awakenedMind',
	beastUnity: 'A5E.maneuvers.traditions.beastUnity',
	bitingZephyr: 'A5E.maneuvers.traditions.bitingZephyr',
	blazingStarglaive: 'A5E.maneuvers.traditions.blazingStarglaive',
	comedicJabs: 'A5E.maneuvers.traditions.comedicJabs',
	cuttingOmen: 'A5E.maneuvers.traditions.cuttingOmen',
	duskwoodSniper: 'A5E.maneuvers.traditions.duskwoodSniper',
	eldritchBlackguard: 'A5E.maneuvers.traditions.eldritchBlackguard',
	eldritchBlackguardMartialArtistry: 'A5E.maneuvers.traditions.eldritchBlackguardMartialArtistry',
	fourNations: 'A5E.maneuvers.traditions.fourNations',
	gallantHeart: 'A5E.maneuvers.traditions.gallantHeart',
	grindingCog: 'A5E.maneuvers.traditions.grindingCog',
	inquisitorsBrand: 'A5E.maneuvers.traditions.inquisitorsBrand',
	mindfulBody: 'A5E.maneuvers.traditions.mindfulBody',
	mirrorsGlint: 'A5E.maneuvers.traditions.mirrorsGlint',
	mistAndShade: 'A5E.maneuvers.traditions.mistAndShade',
	rapidCurrent: 'A5E.maneuvers.traditions.rapidCurrent',
	razorsEdge: 'A5E.maneuvers.traditions.razorsEdge',
	sanctifiedSteel: 'A5E.maneuvers.traditions.sanctifiedSteel',
	sanguineKnot: 'A5E.maneuvers.traditions.sanguineKnot',
	selflessSentinel: 'A5E.maneuvers.traditions.selflessSentinel',
	serpentsGrip: 'A5E.maneuvers.traditions.serpentsGrip',
	spiritedSteed: 'A5E.maneuvers.traditions.spiritedSteed',
	surgeonsPrecision: 'A5E.maneuvers.traditions.surgeonsPrecision',
	temperedIron: 'A5E.maneuvers.traditions.temperedIron',
	thunderingBombard: 'A5E.maneuvers.traditions.thunderingBombard',
	toothAndClaw: 'A5E.maneuvers.traditions.toothAndClaw',
	trickshotChicanery: 'A5E.maneuvers.traditions.trickshotChicanery',
	unendingWheel: 'A5E.maneuvers.traditions.unendingWheel',
	viciousVein: 'A5E.maneuvers.traditions.viciousVein',
	vipersFangs: 'A5E.maneuvers.traditions.vipersFangs',
};

const materialProperties = {
	comfortable: 'A5E.objects.properties.comfortable',
	feybane: 'A5E.objects.properties.feybane',
	flaw: 'A5E.objects.properties.flaw',
	fortified: 'A5E.objects.properties.fortified',
	hackable: 'A5E.objects.properties.hackable',
	hardy: 'A5E.objects.properties.hardy',
	highQuality: 'A5E.objects.properties.highQuality',
	lightweight: 'A5E.objects.properties.lightweight',
	lowMaintenance: 'A5E.objects.properties.lowMaintenance',
	rust: 'A5E.objects.properties.rust',
	silvered: 'A5E.objects.properties.silvered',
	spacefaring: 'A5E.objects.properties.spacefaring',
	strength: 'A5E.objects.properties.strength',
	underarmor: 'A5E.objects.properties.underarmor',
	weighty: 'A5E.objects.properties.weighty',
	wild: 'A5E.objects.properties.wild',
};

const flaws = {
	bludgeoning: 'A5E.damageTypes.bludgeoning',
	piercing: 'A5E.damageTypes.piercing',
	slashing: 'A5E.damageTypes.slashing',
};

const modPorts = {
	0: 'Ignore',
	1: '1',
	2: '2',
	3: '3',
	4: '4',
	5: '5',
	6: '6',
	7: '7',
	8: '8',
};

/**
 * The set of core movement types in the system.
 * @enum {string}
 */
const movement = {
	walk: 'A5E.details.movement.types.walk',
	burrow: 'A5E.details.movement.types.burrow',
	climb: 'A5E.details.movement.types.climb',
	fly: 'A5E.details.movement.types.fly',
	swim: 'A5E.details.movement.types.swim',
};

/**
 * The set of core movement types in the system.
 * @enum {string}
 */
const movementAbbreviations = {
	walk: 'A5E.details.movement.typesAbbr.walk',
	burrow: 'A5E.details.movement.typesAbbr.burrow',
	climb: 'A5E.details.movement.typesAbbr.climb',
	fly: 'A5E.details.movement.typesAbbr.fly',
	swim: 'A5E.details.movement.typesAbbr.swim',
};

/**
 * @enum {string}
 */
const distanceUnits = {
	feet: 'A5E.distances.full.feet',
	miles: 'A5E.distances.full.miles',
	meters: 'A5E.distances.full.meters',
	kilometers: 'A5E.distances.full.kilometers',
};

const distanceAbbreviations = {
	feet: 'A5E.distances.abbr.feet',
	miles: 'A5E.distances.abbr.miles',
	meters: 'A5E.distances.abbr.meters',
	kilometers: 'A5E.distances.abbr.kilometers',
};

const visionUnits = {
	...distanceUnits,
	unlimited: 'A5E.ranges.unlimited',
};

/**
 * The set of object subtypes available within the system.
 * @enum {string}
 */
const objectTypes = {
	armor: 'A5E.objects.types.singular.armor',
	ammunition: 'A5E.objects.types.singular.ammunition',
	clothing: 'A5E.objects.types.singular.clothing',
	consumable: 'A5E.objects.types.singular.consumable',
	container: 'A5E.objects.types.singular.container',
	endemicLife: 'A5E.objects.types.singular.endemicLife',
	helm: 'A5E.objects.types.singular.helm',
	jewelry: 'A5E.objects.types.singular.jewelry',
	miscellaneous: 'A5E.objects.types.singular.miscellaneous',
	shield: 'A5E.objects.types.singular.shield',
	tool: 'A5E.objects.types.singular.tool',
	weapon: 'A5E.objects.types.singular.weapon',
};

/**
 * The set of object subtypes available within the system.
 * @enum {string}
 */
const objectTypesPlural = {
	armor: 'A5E.objects.types.plural.armor',
	ammunition: 'A5E.objects.types.singular.ammunition',
	clothing: 'A5E.objects.types.singular.clothing',
	consumable: 'A5E.objects.types.plural.consumable',
	container: 'A5E.objects.types.plural.container',
	endemicLife: 'A5E.objects.types.singular.endemicLife',
	helm: 'A5E.objects.types.plural.helm',
	jewelry: 'A5E.objects.types.singular.jewelry',
	miscellaneous: 'A5E.objects.types.singular.miscellaneous',
	shield: 'A5E.objects.types.plural.shield',
	tool: 'A5E.objects.types.plural.tool',
	weapon: 'A5E.objects.types.plural.weapon',
};

const preparedStates = {
	0: 'A5E.preparedState.unprepared',
	1: 'A5E.preparedState.prepared',
	2: 'A5E.preparedState.alwaysPrepared',
};

const psionicDisciplines = {
	general: 'A5E.psionicDisciplines.disciplines.general',
	clairsentient: 'A5E.psionicDisciplines.disciplines.clairsentient',
	dynakinetic: 'A5E.psionicDisciplines.disciplines.dynakinetic',
	kinesthetic: 'A5E.psionicDisciplines.disciplines.kinesthetic',
	telekinetic: 'A5E.psionicDisciplines.disciplines.telekinetic',
	telepathic: 'A5E.psionicDisciplines.disciplines.telepathic',
	translocation: 'A5E.psionicDisciplines.disciplines.translocation',
};

/**
 * The set of core range types in the system.
 * @enum {string}
 */
const rangeDescriptors = {
	self: 'A5E.ranges.self',
	touch: 'A5E.ranges.touch',
	fiveFeet: 'A5E.ranges.fiveFeet',
	short: 'A5E.ranges.short',
	medium: 'A5E.ranges.medium',
	long: 'A5E.ranges.long',
	other: 'A5E.ranges.other',
};

const rangeValues = {
	self: 'A5E.ranges.self',
	touch: 'A5E.ranges.touch',
	fiveFeet: 5,
	short: 30,
	medium: 60,
	long: 120,
};

const regions = {
	blastedBadlands: 'A5E.regions.blastedBadlands',
	countryShire: 'A5E.regions.countryShire',
	dungeon: 'A5E.regions.dungeon',
	feywood: 'A5E.regions.feywood',
	fieryHellscape: 'A5E.regions.fieryHellscape',
	flowingRiver: 'A5E.regions.flowingRiver',
	frozenWastes: 'A5E.regions.frozenWastes',
	hauntedLands: 'A5E.regions.hauntedLands',
	loftyMountains: 'A5E.regions.loftyMountains',
	openRoads: 'A5E.regions.openRoads',
	parchedSands: 'A5E.regions.parchedSands',
	restlessSea: 'A5E.regions.restlessSea',
	rollingGrasslands: 'A5E.regions.rollingGrasslands',
	tangledForest: 'A5E.regions.tangledForest',
	underlandRealm: 'A5E.regions.underlandRealm',
	unrelentingMarsh: 'A5E.regions.unrelentingMarsh',
	urbanTownship: 'A5E.regions.urbanTownship',
	wartornKingdom: 'A5E.regions.wartornKingdom',
};

/**
 * The set of core armor properties in the system.
 * @enum {string}
 */
const repairTools = {
	forge: 'A5E.repairTools.forge',
	engineersToolbox: 'A5E.repairTools.engineersToolbox',
	notRepairable: 'A5E.repairTools.notRepairable',
	sewingKit: 'A5E.repairTools.sewingKit',
	smithsTools: 'A5E.repairTools.smithsTools',
	tinkersTools: 'A5E.repairTools.tinkersTools',
};

const resourceRecoveryOptions = {
	shortRest: 'A5E.rest.short',
	longRest: 'A5E.rest.long',
	recharge: 'A5E.actions.headings.recharge.title',
	countdown: 'A5E.actions.headings.countdown.title',
	round: 'A5E.durations.round',
	turn: 'A5E.durations.turn',
	minute: 'A5E.durations.minute',
	hour: 'A5E.durations.hour',
	day: 'A5E.durations.day',
	week: 'A5E.durations.week',
	month: 'A5E.durations.month',
	year: 'A5E.durations.year',
} as const;

const resourceTypes = {
	counter: 'Counter',
	dice: 'Dice',
	item: 'Item',
	uses: 'Uses',
} as const;

const rollModes = {
	normal: 'A5E.rollLabels.modes.normal',
	advantage: 'A5E.rollLabels.modes.advantage',
	disadvantage: 'A5E.rollLabels.modes.disadvantage',
};

// TODO: Localization - Add localizations for these roll types.
const rollTypes = {
	abilityCheck: 'Ability Check',
	attack: 'Attack',
	damage: 'Damage',
	healing: 'Healing',
	generic: 'Generic',
	savingThrow: 'Saving Throw',
	skillCheck: 'Skill Check',
	toolCheck: 'ToolCheck',
};

const saveDCOptions = {
	spellcasting: 'A5E.spells.dc',
	maneuver: 'A5E.maneuvers.dc',
	...abilities,
	custom: 'A5E.Custom',
};

/**
 * The set of core special sense types in the system.
 * @enum {string}
 */
const senses = {
	blindsight: 'A5E.senses.types.blindsight',
	darkvision: 'A5E.senses.types.darkvision',
	tremorsense: 'A5E.senses.types.tremorsense',
	truesight: 'A5E.senses.types.truesight',
};

const scrollData = {
	0: {
		attackBonus: 5,
		cost: { value: 10, denomination: 'gp' },
		craftingComponent: 'Magical inks',
		saveDC: 13,
		rarity: 'common',
	},
	1: {
		attackBonus: 5,
		cost: { value: 25, denomination: 'gp' },
		craftingComponent: 'Magical inks',
		saveDC: 13,
		rarity: 'common',
	},
	2: {
		attackBonus: 5,
		cost: { value: 75, denomination: 'gp' },
		craftingComponent: 'Magical inks',
		saveDC: 13,
		rarity: 'common',
	},
	3: {
		attackBonus: 7,
		cost: { value: 175, denomination: 'gp' },
		craftingComponent: 'Dire wolf hide',
		saveDC: 15,
		rarity: 'uncommon',
	},
	4: {
		attackBonus: 7,
		cost: { value: 500, denomination: 'gp' },
		craftingComponent: 'Dire wolf hide',
		saveDC: 15,
		rarity: 'uncommon',
	},
	5: {
		attackBonus: 9,
		cost: { value: 1250, denomination: 'gp' },
		craftingComponent: 'Parchment infused with planar energy',
		saveDC: 17,
		rarity: 'rare',
	},
	6: {
		attackBonus: 9,
		cost: { value: 3000, denomination: 'gp' },
		craftingComponent: 'Parchment infused with planar energy',
		saveDC: 17,
		rarity: 'rare',
	},
	7: {
		attackBonus: 10,
		cost: { value: 8000, denomination: 'gp' },
		craftingComponent: "Blank pages from a lich's spellbook",
		saveDC: 18,
		rarity: 'veryRare',
	},
	8: {
		attackBonus: 10,
		cost: { value: 20000, denomination: 'gp' },
		craftingComponent: "Blank pages from a lich's spellbook",
		saveDC: 18,
		rarity: 'veryRare',
	},
	9: {
		attackBonus: 11,
		cost: { value: 55000, denomination: 'gp' },
		craftingComponent: "Parchment made from a dragon's hide",
		saveDC: 19,
		rarity: 'legendary',
	},
};

const shieldProperties = {
	handsFree: 'A5E.shieldProperties.handsFree',
	mirrored: 'A5E.shieldProperties.mirrored',
	spikes: 'A5E.shieldProperties.spikes',
};

/**
 * The set of core shield types in the system.
 * @enum {string}
 */
const shieldTypes = {
	light: 'A5E.objects.shields.types.light',
	medium: 'A5E.objects.shields.types.medium',
	heavy: 'A5E.objects.shields.types.heavy',
	tower: 'A5E.objects.shields.types.tower',
};

const shieldBaseACBonus = {
	light: 1,
	medium: 2,
	heavy: 2,
	tower: 2,
};

const spellBookTypes = {
	innate: 'A5E.spellBook.types.innate',
	prepared: 'A5E.spellBook.types.prepared',
	pact: 'A5E.spellBook.types.pact',
	points: 'A5E.spellBook.types.points',
	ritual: 'A5E.spellBook.types.ritual',
};

const spellComponents = {
	vocalized: 'A5E.spells.components.vocalized',
	seen: 'A5E.spells.components.seen',
	material: 'A5E.spells.components.material',
};

const spellComponentAbbreviations = {
	vocalized: 'A5E.spells.components.vocalizedAbbr',
	seen: 'A5E.spells.components.seenAbbr',
	material: 'A5E.spells.components.materialAbbr',
};

/**
 * Valid spell levels.
 * @enum {string}
 */
const spellLevels = {
	0: 'A5E.spells.levels.0',
	1: 'A5E.spells.levels.1',
	2: 'A5E.spells.levels.2',
	3: 'A5E.spells.levels.3',
	4: 'A5E.spells.levels.4',
	5: 'A5E.spells.levels.5',
	6: 'A5E.spells.levels.6',
	7: 'A5E.spells.levels.7',
	8: 'A5E.spells.levels.8',
	9: 'A5E.spells.levels.9',
} as const;

const spellLevelCost = {
	0: 0,
	1: 2,
	2: 3,
	3: 5,
	4: 6,
	5: 7,
	6: 9,
	7: 10,
	8: 11,
	9: 13,
};

const spellSchools = {
	primary: {
		abjuration: 'A5E.spells.primarySchools.abjuration',
		conjuration: 'A5E.spells.primarySchools.conjuration',
		divination: 'A5E.spells.primarySchools.divination',
		enchantment: 'A5E.spells.primarySchools.enchantment',
		evocation: 'A5E.spells.primarySchools.evocation',
		illusion: 'A5E.spells.primarySchools.illusion',
		necromancy: 'A5E.spells.primarySchools.necromancy',
		transmutation: 'A5E.spells.primarySchools.transmutation',
	},
	secondary: {
		acid: 'A5E.spells.secondarySchools.acid',
		affliction: 'A5E.spells.secondarySchools.affliction',
		air: 'A5E.spells.secondarySchools.air',
		arcane: 'A5E.spells.secondarySchools.arcane',
		architecture: 'A5E.spells.secondarySchools.architecture',
		attack: 'A5E.spells.secondarySchools.attack',
		beasts: 'A5E.spells.secondarySchools.beasts',
		chaos: 'A5E.spells.secondarySchools.chaos',
		cold: 'A5E.spells.secondarySchools.cold',
		communication: 'A5E.spells.secondarySchools.communication',
		compulsion: 'A5E.spells.secondarySchools.compulsion',
		control: 'A5E.spells.secondarySchools.control',
		displacement: 'A5E.spells.secondarySchools.displacement',
		divine: 'A5E.spells.secondarySchools.divine',
		dragon: 'A5E.spells.secondarySchools.dragon',
		earth: 'A5E.spells.secondarySchools.earth',
		enhancement: 'A5E.spells.secondarySchools.enhancement',
		evil: 'A5E.spells.secondarySchools.evil',
		fear: 'A5E.spells.secondarySchools.fear',
		fire: 'A5E.spells.secondarySchools.fire',
		force: 'A5E.spells.secondarySchools.force',
		good: 'A5E.spells.secondarySchools.good',
		healing: 'A5E.spells.secondarySchools.healing',
		hearth: 'A5E.spells.secondarySchools.hearth',
		knowledge: 'A5E.spells.secondarySchools.knowledge',
		law: 'A5E.spells.secondarySchools.law',
		lightning: 'A5E.spells.secondarySchools.lightning',
		movement: 'A5E.spells.secondarySchools.movement',
		multiclass: 'A5E.spells.secondarySchools.multiclass',
		nature: 'A5E.spells.secondarySchools.nature',
		necrotic: 'A5E.spells.secondarySchools.necrotic',
		negation: 'A5E.spells.secondarySchools.negation',
		object: 'A5E.spells.secondarySchools.object',
		obscurement: 'A5E.spells.secondarySchools.obscurement',
		planar: 'A5E.spells.secondarySchools.planar',
		plants: 'A5E.spells.secondarySchools.plants',
		poison: 'A5E.spells.secondarySchools.poison',
		prismatic: 'A5E.spells.secondarySchools.prismatic',
		protection: 'A5E.spells.secondarySchools.protection',
		psionic: 'A5E.spells.secondarySchools.psionic',
		psychic: 'A5E.spells.secondarySchools.psychic',
		radiant: 'A5E.spells.secondarySchools.radiant',
		ritual: 'A5E.spells.secondarySchools.ritual',
		scrying: 'A5E.spells.secondarySchools.scrying',
		senses: 'A5E.spells.secondarySchools.senses',
		shadow: 'A5E.spells.secondarySchools.shadow',
		shapechanging: 'A5E.spells.secondarySchools.shapechanging',
		sound: 'A5E.spells.secondarySchools.sound',
		storm: 'A5E.spells.secondarySchools.storm',
		summoning: 'A5E.spells.secondarySchools.summoning',
		technological: 'A5E.spells.secondarySchools.technological',
		telepathy: 'A5E.spells.secondarySchools.telepathy',
		teleportation: 'A5E.spells.secondarySchools.teleportation',
		terrain: 'A5E.spells.secondarySchools.terrain',
		thunder: 'A5E.spells.secondarySchools.thunder',
		time: 'A5E.spells.secondarySchools.time',
		transformation: 'A5E.spells.secondarySchools.transformation',
		unarmed: 'A5E.spells.secondarySchools.unarmed',
		undead: 'A5E.spells.secondarySchools.undead',
		utility: 'A5E.spells.secondarySchools.utility',
		water: 'A5E.spells.secondarySchools.water',
		weaponry: 'A5E.spells.secondarySchools.weaponry',
		weather: 'A5E.spells.secondarySchools.weather',
	},
};

/**
 * The set of core skills used in the system.
 * @enum {string}
 */
const skills = {
	acr: 'A5E.skills.acrobatics',
	ani: 'A5E.skills.animalHandling',
	arc: 'A5E.skills.arcana',
	ath: 'A5E.skills.athletics',
	cul: 'A5E.skills.culture',
	dec: 'A5E.skills.deception',
	eng: 'A5E.skills.engineering',
	his: 'A5E.skills.history',
	ins: 'A5E.skills.insight',
	itm: 'A5E.skills.intimidation',
	inv: 'A5E.skills.investigation',
	med: 'A5E.skills.medicine',
	nat: 'A5E.skills.nature',
	prc: 'A5E.skills.perception',
	prf: 'A5E.skills.performance',
	per: 'A5E.skills.persuasion',
	rel: 'A5E.skills.religion',
	sci: 'A5E.skills.science',
	slt: 'A5E.skills.sleightOfHand',
	ste: 'A5E.skills.stealth',
	sur: 'A5E.skills.survival',
};

const skillCriticalTables = {
	acr: 'Compendium.a5e.a5e-roll-tables.RollTable.8q8hhm2qxxpzqety',
	ani: 'Compendium.a5e.a5e-roll-tables.RollTable.vmf9w8gtsdi2h45n',
	arc: 'Compendium.a5e.a5e-roll-tables.RollTable.27u8uhi0v7x4dxwz',
	ath: 'Compendium.a5e.a5e-roll-tables.RollTable.8q8hhm2qxxpzqety',
	cul: 'Compendium.a5e.a5e-roll-tables.RollTable.27u8uhi0v7x4dxwz',
	dec: 'Compendium.a5e.a5e-roll-tables.RollTable.vmf9w8gtsdi2h45n',
	eng: 'Compendium.a5e.a5e-roll-tables.RollTable.27u8uhi0v7x4dxwz',
	his: 'Compendium.a5e.a5e-roll-tables.RollTable.27u8uhi0v7x4dxwz',
	ins: 'Compendium.a5e.a5e-roll-tables.RollTable.vmf9w8gtsdi2h45n',
	itm: 'Compendium.a5e.a5e-roll-tables.RollTable.vmf9w8gtsdi2h45n',
	inv: 'Compendium.a5e.a5e-roll-tables.RollTable.27u8uhi0v7x4dxwz',
	med: 'Compendium.a5e.a5e-roll-tables.RollTable.66wtmckaxsjl2cay',
	nat: 'Compendium.a5e.a5e-roll-tables.RollTable.27u8uhi0v7x4dxwz',
	prc: 'Compendium.a5e.a5e-roll-tables.RollTable.27u8uhi0v7x4dxwz',
	prf: 'Compendium.a5e.a5e-roll-tables.RollTable.vmf9w8gtsdi2h45n',
	per: 'Compendium.a5e.a5e-roll-tables.RollTable.vmf9w8gtsdi2h45n',
	rel: 'Compendium.a5e.a5e-roll-tables.RollTable.27u8uhi0v7x4dxwz',
	slt: 'Compendium.a5e.a5e-roll-tables.RollTable.8q8hhm2qxxpzqety',
	ste: 'Compendium.a5e.a5e-roll-tables.RollTable.8q8hhm2qxxpzqety',
	sur: 'Compendium.a5e.a5e-roll-tables.RollTable.27u8uhi0v7x4dxwz',
};

const skillFumbleTables = {
	acr: 'Compendium.a5e.a5e-roll-tables.RollTable.sckaut8fmaq8l120',
	ani: 'Compendium.a5e.a5e-roll-tables.RollTable.3m0vyh75nnlj42ja',
	arc: 'Compendium.a5e.a5e-roll-tables.RollTable.jbjp515vtjmolbng',
	ath: 'Compendium.a5e.a5e-roll-tables.RollTable.sckaut8fmaq8l120',
	cul: 'Compendium.a5e.a5e-roll-tables.RollTable.jbjp515vtjmolbng',
	dec: 'Compendium.a5e.a5e-roll-tables.RollTable.3m0vyh75nnlj42ja',
	eng: 'Compendium.a5e.a5e-roll-tables.RollTable.jbjp515vtjmolbng',
	his: 'Compendium.a5e.a5e-roll-tables.RollTable.jbjp515vtjmolbng',
	ins: 'Compendium.a5e.a5e-roll-tables.RollTable.3m0vyh75nnlj42ja',
	itm: 'Compendium.a5e.a5e-roll-tables.RollTable.3m0vyh75nnlj42ja',
	inv: 'Compendium.a5e.a5e-roll-tables.RollTable.jbjp515vtjmolbng',
	med: 'Compendium.a5e.a5e-roll-tables.RollTable.ihsspmdmmpj8cyk8',
	nat: 'Compendium.a5e.a5e-roll-tables.RollTable.jbjp515vtjmolbng',
	prc: 'Compendium.a5e.a5e-roll-tables.RollTable.jbjp515vtjmolbng',
	prf: 'Compendium.a5e.a5e-roll-tables.RollTable.3m0vyh75nnlj42ja',
	per: 'Compendium.a5e.a5e-roll-tables.RollTable.3m0vyh75nnlj42ja',
	rel: 'Compendium.a5e.a5e-roll-tables.RollTable.jbjp515vtjmolbng',
	slt: 'Compendium.a5e.a5e-roll-tables.RollTable.sckaut8fmaq8l120',
	ste: 'Compendium.a5e.a5e-roll-tables.RollTable.sckaut8fmaq8l120',
	sur: 'Compendium.a5e.a5e-roll-tables.RollTable.jbjp515vtjmolbng',
};

const skillDefaultAbilities = {
	acr: 'dex',
	ani: 'wis',
	arc: 'int',
	ath: 'str',
	cul: 'int',
	dec: 'cha',
	eng: 'int',
	his: 'int',
	ins: 'wis',
	itm: 'cha',
	inv: 'int',
	med: 'wis',
	nat: 'int',
	prc: 'wis',
	prf: 'cha',
	per: 'cha',
	rel: 'int',
	sci: 'int',
	slt: 'dex',
	ste: 'dex',
	sur: 'wis',
};

/**
 * The set of core skill specialties used in the system.
 */
const skillSpecialties = {
	acr: {
		balancing: 'A5E.skillSpecialties.balancing',
		escapeArtistry: 'A5E.skillSpecialties.escapeArtistry',
		swinging: 'A5E.skillSpecialties.swinging',
		tumbling: 'A5E.skillSpecialties.tumbling',
	},
	ani: {
		calming: 'A5E.skillSpecialties.calming',
		driving: 'A5E.skillSpecialties.driving',
		farming: 'A5E.skillSpecialties.farming',
		riding: 'A5E.skillSpecialties.riding',
		training: 'A5E.skillSpecialties.training',
	},
	arc: {
		aberrations: 'A5E.skillSpecialties.aberrations',
		artifacts: 'A5E.skillSpecialties.artifacts',
		constructs: 'A5E.skillSpecialties.constructs',
		detection: 'A5E.skillSpecialties.detection',
		dragons: 'A5E.skillSpecialties.dragons',
		elementals: 'A5E.skillSpecialties.elementals',
		fey: 'A5E.skillSpecialties.fey',
		forbiddenKnowledge: 'A5E.skillSpecialties.forbiddenKnowledge',
		monstrosities: 'A5E.skillSpecialties.monstrosities',
		oozes: 'A5E.skillSpecialties.oozes',
		thePlanes: 'A5E.skillSpecialties.thePlanes',
		psionics: 'A5E.skillSpecialties.psionics',
		psionicItems: 'A5E.skillSpecialties.psionicItems',
		psionicCreatures: 'A5E.skillSpecialties.psionicCreatures',
	},
	ath: {
		climbing: 'A5E.skillSpecialties.climbing',
		diving: 'A5E.skillSpecialties.diving',
		jumping: 'A5E.skillSpecialties.jumping',
		lifting: 'A5E.skillSpecialties.lifting',
		martialArts: 'A5E.skillSpecialties.martialArts',
		running: 'A5E.skillSpecialties.running',
		swimming: 'A5E.skillSpecialties.swimming',
		throwing: 'A5E.skillSpecialties.throwing',
		zeroG: 'A5E.skillSpecialties.zeroG',
	},
	cul: {
		courtlyManners: 'A5E.skillSpecialties.courtlyManners',
		cuisine: 'A5E.skillSpecialties.cuisine',
		etiquette: 'A5E.skillSpecialties.etiquette',
		fencingProtocol: 'A5E.skillSpecialties.fencingProtocol',
		laws: 'A5E.skillSpecialties.laws',
		linguistics: 'A5E.skillSpecialties.linguistics',
		regionalGoods: 'A5E.skillSpecialties.regionalGoods',
		streetwise: 'A5E.skillSpecialties.streetwise',
		trade: 'A5E.skillSpecialties.trade',
	},
	dec: {
		boasting: 'A5E.skillSpecialties.boasting',
		ciphers: 'A5E.skillSpecialties.ciphers',
		concealingEmotions: 'A5E.skillSpecialties.concealingEmotions',
		liesOfOmission: 'A5E.skillSpecialties.liesOfOmission',
		mimicry: 'A5E.skillSpecialties.mimicry',
		nonthreatening: 'A5E.skillSpecialties.nonthreatening',
		passingBlame: 'A5E.skillSpecialties.passingBlame',
	},
	eng: {
		architecture: 'A5E.skillSpecialties.architecture',
		chemistry: 'A5E.skillSpecialties.chemistry',
		explosives: 'A5E.skillSpecialties.explosives',
		gadgetry: 'A5E.skillSpecialties.gadgetry',
		mathematics: 'A5E.skillSpecialties.mathematics',
		mechanicalTraps: 'A5E.skillSpecialties.mechanicalTraps',
		plumbing: 'A5E.skillSpecialties.plumbing',
		robotics: 'A5E.skillSpecialties.robotics',
		siegecraft: 'A5E.skillSpecialties.siegecraft',
		starships: 'A5E.skillSpecialties.starships',
		starshipEngines: 'A5E.skillSpecialties.starshipEngines',
		starshipShields: 'A5E.skillSpecialties.starshipShields',
		weaponry: 'A5E.skillSpecialties.weaponry',
	},
	his: {
		arts: 'A5E.skillSpecialties.arts',
		empires: 'A5E.skillSpecialties.empires',
		genealogy: 'A5E.skillSpecialties.genealogy',
		legends: 'A5E.skillSpecialties.legends',
		militaryHistory: 'A5E.skillSpecialties.militaryHistory',
		wars: 'A5E.skillSpecialties.wars',
	},
	ins: {
		detectingLies: 'A5E.skillSpecialties.detectingLies',
		readingEmotions: 'A5E.skillSpecialties.readingEmotions',
		sensingMotives: 'A5E.skillSpecialties.sensingMotives',
	},
	itm: {
		authority: 'A5E.skillSpecialties.authority',
		ferocity: 'A5E.skillSpecialties.ferocity',
		interrogation: 'A5E.skillSpecialties.interrogation',
		subtleThreats: 'A5E.skillSpecialties.subtleThreats',
		weaponDisplays: 'A5E.skillSpecialties.weaponDisplays',
	},
	inv: {
		appraisal: 'A5E.skillSpecialties.appraisal',
		deciphering: 'A5E.skillSpecialties.deciphering',
		forensics: 'A5E.skillSpecialties.forensics',
		gatheringRumors: 'A5E.skillSpecialties.gatheringRumors',
		research: 'A5E.skillSpecialties.research',
		sensors: 'A5E.skillSpecialties.sensors',
		trapfinding: 'A5E.skillSpecialties.trapfinding',
	},
	med: {
		animals: 'A5E.skillSpecialties.animals',
		autopsy: 'A5E.skillSpecialties.autopsy',
		diseases: 'A5E.skillSpecialties.diseases',
		drugs: 'A5E.skillSpecialties.drugs',
		herbalism: 'A5E.skillSpecialties.herbalism',
		mentalHealth: 'A5E.skillSpecialties.mentalHealth',
		poisons: 'A5E.skillSpecialties.poisons',
		xenobiology: 'A5E.skillSpecialties.xenobiology',
	},
	nat: {
		astronomy: 'A5E.skillSpecialties.astronomy',
		beastLore: 'A5E.skillSpecialties.beastLore',
		farming: 'A5E.skillSpecialties.farming',
		fey: 'A5E.skillSpecialties.fey',
		plantLore: 'A5E.skillSpecialties.plantLore',
		weather: 'A5E.skillSpecialties.weather',
	},
	prc: {
		farsight: 'A5E.skillSpecialties.farsight',
		invisibleObjects: 'A5E.skillSpecialties.invisibleObjects',
		listening: 'A5E.skillSpecialties.listening',
		scent: 'A5E.skillSpecialties.scent',
	},
	prf: {
		acting: 'A5E.skillSpecialties.acting',
		composing: 'A5E.skillSpecialties.composing',
		dancing: 'A5E.skillSpecialties.dancing',
		fineArt: 'A5E.skillSpecialties.fineArt',
		singing: 'A5E.skillSpecialties.singing',
		speaking: 'A5E.skillSpecialties.speaking',
		writing: 'A5E.skillSpecialties.writing',
	},
	per: {
		bribery: 'A5E.skillSpecialties.bribery',
		flattery: 'A5E.skillSpecialties.flattery',
		leadership: 'A5E.skillSpecialties.leadership',
		negotiation: 'A5E.skillSpecialties.negotiation',
		peacemaking: 'A5E.skillSpecialties.peacemaking',
	},
	rel: {
		alignment: 'A5E.skillSpecialties.alignment',
		celestials: 'A5E.skillSpecialties.celestials',
		cults: 'A5E.skillSpecialties.cults',
		fiends: 'A5E.skillSpecialties.fiends',
		gods: 'A5E.skillSpecialties.gods',
		holySymbols: 'A5E.skillSpecialties.holySymbols',
		morality: 'A5E.skillSpecialties.morality',
		prophecy: 'A5E.skillSpecialties.prophecy',
		relics: 'A5E.skillSpecialties.relics',
		undead: 'A5E.skillSpecialties.undead',
	},
	sci: {
		astronomy: 'A5E.skillSpecialties.astronomy',
		chemistry: 'A5E.skillSpecialties.chemistry',
		earthScience: 'A5E.skillSpecialties.earthScience',
		mathematics: 'A5E.skillSpecialties.mathematics',
		physics: 'A5E.skillSpecialties.physics',
		technobabble: 'A5E.skillSpecialties.technobabble',
	},
	slt: {
		distraction: 'A5E.skillSpecialties.distraction',
		gunTricks: 'A5E.skillSpecialties.gunTricks',
		legerdemain: 'A5E.skillSpecialties.legerdemain',
		pickpocketing: 'A5E.skillSpecialties.pickpocketing',
	},
	ste: {
		anonymity: 'A5E.skillSpecialties.anonymity',
		camouflage: 'A5E.skillSpecialties.camouflage',
		casing: 'A5E.skillSpecialties.casing',
	},
	sur: {
		astrogation: 'A5E.skillSpecialties.astrogation',
		dungeoneering: 'A5E.skillSpecialties.dungeoneering',
		foraging: 'A5E.skillSpecialties.foraging',
		hunting: 'A5E.skillSpecialties.hunting',
		tracking: 'A5E.skillSpecialties.tracking',
		wayfinding: 'A5E.skillSpecialties.wayfinding',
	},
};

const targetTypes = {
	self: 'A5E.targets.self',
	creature: 'A5E.targets.creature',
	object: 'A5E.targets.object',
	creatureObject: 'A5E.targets.creatureObject',
	other: 'A5E.targets.other',
};

const targetTypesPlural = {
	self: 'A5E.targets.self',
	creature: 'A5E.targets.creaturePlural',
	object: 'A5E.targets.objectPlural',
	creatureObject: 'A5E.targets.creatureObjectPlural',
	other: 'A5E.targets.other',
};

const terrainTypes = {
	abyss: 'A5E.terrainTypes.abyss',
	astralPlane: 'A5E.terrainTypes.astralPlane',
	caverns: 'A5E.terrainTypes.caverns',
	desert: 'A5E.terrainTypes.desert',
	etherealPlane: 'A5E.terrainTypes.etherealPlane',
	forest: 'A5E.terrainTypes.forest',
	grassland: 'A5E.terrainTypes.grassland',
	hell: 'A5E.terrainTypes.hell',
	hills: 'A5E.terrainTypes.hills',
	jungle: 'A5E.terrainTypes.jungle',
	laboratory: 'A5E.terrainTypes.laboratory',
	mountains: 'A5E.terrainTypes.mountains',
	planeOfAir: 'A5E.terrainTypes.planeOfAir',
	planeOfEarth: 'A5E.terrainTypes.planeOfEarth',
	planeOfFire: 'A5E.terrainTypes.planeOfFire',
	planeOfWater: 'A5E.terrainTypes.planeOfWater',
	ruin: 'A5E.terrainTypes.ruin',
	settlement: 'A5E.terrainTypes.settlement',
	sewer: 'A5E.terrainTypes.sewer',
	swamp: 'A5E.terrainTypes.swamp',
	temple: 'A5E.terrainTypes.temple',
	theBleakGate: 'A5E.terrainTypes.theBleakGate',
	theDreaming: 'A5E.terrainTypes.theDreaming',
	tomb: 'A5E.terrainTypes.tomb',
	tundra: 'A5E.terrainTypes.tundra',
	underland: 'A5E.terrainTypes.underland',
	water: 'A5E.terrainTypes.water',
};

const timePeriods = {
	instantaneous: 'A5E.durations.instantaneous',
	round: 'A5E.durations.round',
	turn: 'A5E.durations.turn',
	second: 'A5E.durations.second',
	minute: 'A5E.durations.minute',
	hour: 'A5E.durations.hour',
	day: 'A5E.durations.day',
	week: 'A5E.durations.week',
	month: 'A5E.durations.month',
	year: 'A5E.durations.year',
	permanent: 'A5E.durations.permanent',
	special: 'A5E.durations.special',
};

const timePeriodsPlural = {
	instantaneous: 'A5E.durations.instantaneous',
	round: 'A5E.durations.roundPlural',
	turn: 'A5E.durations.turnPlural',
	second: 'A5E.durations.secondPlural',
	minute: 'A5E.durations.minutePlural',
	hour: 'A5E.durations.hourPlural',
	day: 'A5E.durations.dayPlural',
	week: 'A5E.durations.weekPlural',
	month: 'A5E.durations.monthPlural',
	year: 'A5E.durations.yearPlural',
	permanent: 'A5E.durations.permanent',
	special: 'A5E.durations.special',
};

const tokenDimensions = {
	tiny: 0.5,
	sm: 0.8,
	med: 1,
	lg: 2,
	huge: 3,
	grg: 4,
	titan: 5,
} as const;

/**
 * Colors used to visualize temporary and temporary maximum HP in token health bars.
 * @enum {number}
 */
const tokenHPColors = {
	damage: 0xff0000,
	healing: 0x00ff00,
	temp: 0x66ccff,
};

const toolCategories = {
	artisansTools: 'A5E.tools.categories.artisanTools',
	gamingSets: 'A5E.tools.categories.gamingSets',
	musicalInstruments: 'A5E.instruments.title',
	miscellaneous: 'A5E.tools.categories.miscellaneous',
	specialist: 'A5E.tools.categories.specialist',
	vehicles: 'A5E.tools.categories.vehicles',
	other: 'A5E.tools.categories.other',
};

const tools = {
	artisansTools: {
		alchemistsSupplies: 'A5E.tools.plural.alchemistsSupplies',
		bookbindersKit: 'A5E.tools.singular.bookbindersKit',
		brewersSupplies: 'A5E.tools.plural.brewersSupplies',
		calligraphersSupplies: 'A5E.tools.plural.calligraphersSupplies',
		carpentersTools: 'A5E.tools.plural.carpentersTools',
		cartographersTools: 'A5E.tools.plural.cartographersTools',
		cobblersTools: 'A5E.tools.plural.cobblersTools',
		cooksUtensils: 'A5E.tools.plural.cooksUtensils',
		glassblowersTools: 'A5E.tools.plural.glassblowersTools',
		jewelersTools: 'A5E.tools.plural.jewelersTools',
		leatherworkersTools: 'A5E.tools.plural.leatherworkersTools',
		masonsTools: 'A5E.tools.plural.masonsTools',
		paintersSupplies: 'A5E.tools.plural.paintersSupplies',
		pottersTools: 'A5E.tools.plural.pottersTools',
		tinkersTools: 'A5E.tools.plural.tinkersTools',
		weaversTools: 'A5E.tools.plural.weaversTools',
		woodcarversTools: 'A5E.tools.plural.woodcarversTools',
	},
	gamingSets: {
		diceSet: 'A5E.tools.singular.diceSet',
		boardGameSet: 'A5E.tools.singular.boardGameSet',
		playingCardSet: 'A5E.tools.singular.playingCardSet',
	},
	musicalInstruments: {
		acousticGuitar: 'A5E.instruments.singular.acousticGuitar',
		bagpipes: 'A5E.instruments.singular.bagpipes',
		casaba: 'A5E.instruments.singular.casaba',
		castanet: 'A5E.instruments.singular.castanet',
		drum: 'A5E.instruments.singular.drum',
		dulcimer: 'A5E.instruments.singular.dulcimer',
		electricGuitar: 'A5E.instruments.singular.electricGuitar',
		flute: 'A5E.instruments.singular.flute',
		harmonica: 'A5E.instruments.singular.harmonica',
		harp: 'A5E.instruments.singular.harp',
		horn: 'A5E.instruments.singular.horn',
		keytar: 'A5E.instruments.singular.keytar',
		lute: 'A5E.instruments.singular.lute',
		lyre: 'A5E.instruments.singular.lyre',
		maraca: 'A5E.instruments.singular.maraca',
		ocarina: 'A5E.instruments.singular.ocarina',
		panFlute: 'A5E.instruments.singular.panFlute',
		saxophone: 'A5E.instruments.singular.saxophone',
		shawm: 'A5E.instruments.singular.shawm',
		theremin: 'A5E.instruments.singular.theremin',
		trombone: 'A5E.instruments.singular.trombone',
		viol: 'A5E.instruments.singular.viol',
		violin: 'A5E.instruments.singular.violin',
	},
	miscellaneous: {
		disguiseKit: 'A5E.tools.singular.disguiseKit',
		forgeryKit: 'A5E.tools.singular.forgeryKit',
		herbalismKit: 'A5E.tools.singular.herbalismKit',
		navigatorsTools: 'A5E.tools.plural.navigatorsTools',
		poisonersKit: 'A5E.tools.singular.poisonersKit',
		sewingKit: 'A5E.tools.singular.sewingKit',
		smithsTools: 'A5E.tools.plural.smithsTools',
		surgicalTool: 'A5E.tools.singular.surgicalTool',
		teaMastersSet: 'A5E.tools.singular.teaMastersSet',
		thievesTools: 'A5E.tools.plural.thievesTools',
		computers: 'A5E.tools.plural.computers',
	},
	specialist: {
		computerTechnicianKit: 'A5E.tools.singular.computerTechnicianKit',
		cyberneticsKit: 'A5E.tools.singular.cyberneticsKit',
		engineersToolbox: 'A5E.tools.singular.engineersToolbox',
		fieldLaboratory: 'A5E.tools.singular.fieldLaboratory',
		hackingTool: 'A5E.tools.singular.hackingTool',
		medicalPouch: 'A5E.tools.singular.medicalPouch',
		multiScanner: 'A5E.tools.singular.multiScanner',
	},
	vehicles: {
		landVehicles: 'A5E.vehicles.singular.land',
		waterVehicles: 'A5E.vehicles.singular.water',
		airVehicles: 'A5E.vehicles.singular.air',
		spaceVehicles: 'A5E.vehicles.singular.space',
	},
};

const toolsPlural = {
	artisansTools: {
		alchemistsSupplies: 'A5E.tools.plural.alchemistsSupplies',
		bookbindersKit: 'A5E.tools.plural.bookbindersKit',
		brewersSupplies: 'A5E.tools.plural.brewersSupplies',
		calligraphersSupplies: 'A5E.tools.plural.calligraphersSupplies',
		carpentersTools: 'A5E.tools.plural.carpentersTools',
		cartographersTools: 'A5E.tools.plural.cartographersTools',
		cobblersTools: 'A5E.tools.plural.cobblersTools',
		cooksUtensils: 'A5E.tools.plural.cooksUtensils',
		glassblowersTools: 'A5E.tools.plural.glassblowersTools',
		jewelersTools: 'A5E.tools.plural.jewelersTools',
		leatherworkersTools: 'A5E.tools.plural.leatherworkersTools',
		masonsTools: 'A5E.tools.plural.masonsTools',
		paintersSupplies: 'A5E.tools.plural.paintersSupplies',
		pottersTools: 'A5E.tools.plural.pottersTools',
		tinkersTools: 'A5E.tools.plural.tinkersTools',
		weaversTools: 'A5E.tools.plural.weaversTools',
		woodcarversTools: 'A5E.tools.plural.woodcarversTools',
	},
	gamingSets: {
		diceSet: 'A5E.tools.plural.diceSet',
		boardGameSet: 'A5E.tools.plural.boardGameSet',
		playingCardSet: 'A5E.tools.plural.playingCardSet',
	},
	musicalInstruments: {
		acousticGuitar: 'A5E.instruments.plural.acousticGuitarPlural',
		bagpipes: 'A5E.instruments.plural.bagpipesPlural',
		casaba: 'A5E.instruments.plural.casabaPlural',
		castanet: 'A5E.instruments.plural.castanetPlural',
		drum: 'A5E.instruments.plural.drumPlural',
		dulcimer: 'A5E.instruments.plural.dulcimerPlural',
		electricGuitar: 'A5E.instruments.plural.electricGuitarPlural',
		flute: 'A5E.instruments.plural.flutePlural',
		harmonica: 'A5E.instruments.plural.harmonicaPlural',
		harp: 'A5E.instruments.plural.harpPlural',
		horn: 'A5E.instruments.plural.hornPlural',
		keytar: 'A5E.instruments.plural.keytarPlural',
		lute: 'A5E.instruments.plural.lutePlural',
		lyre: 'A5E.instruments.plural.lyrePlural',
		maraca: 'A5E.instruments.plural.maracaPlural',
		ocarina: 'A5E.instruments.plural.ocarinaPlural',
		panFlute: 'A5E.instruments.plural.panFlutePlural',
		saxophone: 'A5E.instruments.plural.saxophonePlural',
		shawm: 'A5E.instruments.plural.shawmPlural',
		theremin: 'A5E.instruments.plural.thereminPlural',
		trombone: 'A5E.instruments.plural.trombonePlural',
		viol: 'A5E.instruments.plural.violPlural',
		violin: 'A5E.instruments.plural.violinPlural',
	},
	miscellaneous: {
		disguiseKit: 'A5E.tools.plural.disguiseKit',
		forgeryKit: 'A5E.tools.plural.forgeryKit',
		herbalismKit: 'A5E.tools.plural.herbalismKit',
		navigatorsTools: 'A5E.tools.plural.navigatorsTools',
		poisonersKit: 'A5E.tools.plural.poisonersKit',
		sewingKit: 'A5E.tools.plural.sewingKit',
		smithsTools: 'A5E.tools.plural.smithsTools',
		surgicalTool: 'A5E.tools.plural.surgicalTool',
		teaMastersSet: 'A5E.tools.plural.teaMastersSet',
		thievesTools: 'A5E.tools.plural.thievesTools',
		computers: 'A5E.tools.plural.computers',
	},
	specialist: {
		computerTechnicianKit: 'A5E.tools.plural.computerTechnicianKit',
		cyberneticsKit: 'A5E.tools.plural.cyberneticsKit',
		engineersToolbox: 'A5E.tools.plural.engineersToolbox',
		fieldLaboratory: 'A5E.tools.plural.fieldLaboratory',
		hackingTool: 'A5E.tools.plural.hackingTool',
		medicalPouch: 'A5E.tools.plural.medicalPouch',
		multiScanner: 'A5E.tools.plural.multiScanner',
	},
	vehicles: {
		landVehicles: 'A5E.vehicles.plural.land',
		waterVehicles: 'A5E.vehicles.plural.water',
		airVehicles: 'A5E.vehicles.plural.air',
		spaceVehicles: 'A5E.vehicles.plural.space',
	},
} as const;

const toolsFlattened: Record<string, string> = Object.assign({}, ...Object.values(tools));

const usesRecoveryTypeOptions = {
	recoverAll: 'A5E.uses.recoveryTypes.recoverAll',
	formula: 'A5E.uses.recoveryTypes.formula',
	loseAll: 'A5E.uses.recoveryTypes.loseAll',
};

const weaponCategories = {
	simple: 'A5E.weapons.categories.simple',
	martial: 'A5E.weapons.categories.martial',
	rare: 'A5E.weapons.categories.rare',
	exotic: 'A5E.weapons.categories.exotic',
	firearms: 'A5E.weapons.categories.firearms',
	miscellaneous: 'A5E.weapons.categories.miscellaneous',
	other: 'A5E.weapons.categories.other',
};

/**
 * The set of core weapons used in the system.
 */
const weapons = {
	simple: {
		blaster: 'A5E.weapons.singular.blaster',
		blowgun: 'A5E.weapons.singular.blowgun',
		club: 'A5E.weapons.singular.club',
		dagger: 'A5E.weapons.singular.dagger',
		handaxe: 'A5E.weapons.singular.handaxe',
		heavyCrossbow: 'A5E.weapons.singular.heavyCrossbow',
		joltPistol: 'A5E.weapons.singular.joltPistol',
		greatclub: 'A5E.weapons.singular.greatclub',
		laserPistol: 'A5E.weapons.singular.laserPistol',
		lightCrossbow: 'A5E.weapons.singular.lightCrossbow',
		mace: 'A5E.weapons.singular.mace',
		quarterstaff: 'A5E.weapons.singular.quarterstaff',
		shockMace: 'A5E.weapons.singular.shockMace',
		sickle: 'A5E.weapons.singular.sickle',
		sling: 'A5E.weapons.singular.sling',
		slugger: 'A5E.weapons.singular.slugger',
		sonicMaul: 'A5E.weapons.singular.sonicMaul',
		spear: 'A5E.weapons.singular.spear',
		stunStick: 'A5E.weapons.singular.stunStick',
		tacticalBaton: 'A5E.weapons.singular.tacticalBaton',
	},
	martial: {
		bastardSword: 'A5E.weapons.singular.bastardSword',
		battleaxe: 'A5E.weapons.singular.battleaxe',
		battleGauntlet: 'A5E.weapons.singular.battleGauntlet',
		bioChakram: 'A5E.weapons.singular.bioChakram',
		brassKnuckles: 'A5E.weapons.plural.brassKnuckles',
		combatChainsaw: 'A5E.weapons.singular.combatChainsaw',
		combatKnife: 'A5E.weapons.singular.combatKnife',
		compositeBow: 'A5E.weapons.singular.compositeBow',
		dart: 'A5E.weapons.singular.dart',
		duelingDagger: 'A5E.weapons.singular.duelingDagger',
		duelingSword: 'A5E.weapons.singular.duelingSword',
		electroHalberd: 'A5E.weapons.singular.electroHalberd',
		energyCrossbow: 'A5E.weapons.singular.energyCrossbow',
		flail: 'A5E.weapons.singular.flail',
		flameBracer: 'A5E.weapons.singular.flameBracer',
		flamethrower: 'A5E.weapons.singular.flamethrower',
		garotte: 'A5E.weapons.singular.garotte',
		glaive: 'A5E.weapons.singular.glaive',
		greataxe: 'A5E.weapons.singular.greataxe',
		greatsword: 'A5E.weapons.singular.greatsword',
		grenadeLauncher: 'A5E.weapons.singular.grenadeLauncher',
		halberd: 'A5E.weapons.singular.halberd',
		handCrossbow: 'A5E.weapons.singular.handCrossbow',
		hypodermicPistol: 'A5E.weapons.singular.hypodermicPistol',
		ionCannon: 'A5E.weapons.singular.ionCannon',
		javelin: 'A5E.weapons.singular.javelin',
		lance: 'A5E.weapons.singular.lance',
		lightHammer: 'A5E.weapons.singular.lightHammer',
		longbow: 'A5E.weapons.singular.longbow',
		longspear: 'A5E.weapons.singular.longspear',
		longsword: 'A5E.weapons.singular.longsword',
		maul: 'A5E.weapons.singular.maul',
		monoWhip: 'A5E.weapons.singular.monoWhip',
		morningstar: 'A5E.weapons.singular.morningstar',
		net: 'A5E.weapons.singular.net',
		netcaster: 'A5E.weapons.singular.netcaster',
		pike: 'A5E.weapons.singular.pike',
		plasmaSword: 'A5E.weapons.singular.plasmaSword',
		polaronGatlingGun: 'A5E.weapons.singular.polaronGatlingGun',
		pulseRifle: 'A5E.weapons.singular.pulseRifle',
		punchingDagger: 'A5E.weapons.singular.punchingDagger',
		rapier: 'A5E.weapons.singular.rapier',
		saber: 'A5E.weapons.singular.saber',
		scimitar: 'A5E.weapons.singular.scimitar',
		scythe: 'A5E.weapons.singular.scythe',
		shortbow: 'A5E.weapons.singular.shortbow',
		shortsword: 'A5E.weapons.singular.shortsword',
		shotgun: 'A5E.weapons.singular.shotgun',
		slugRifle: 'A5E.weapons.singular.slugRifle',
		sniperRifle: 'A5E.weapons.singular.sniperRifle',
		spearThrower: 'A5E.weapons.singular.spearThrower',
		throwingDagger: 'A5E.weapons.singular.throwingDagger',
		tkGauntlet: 'A5E.weapons.singular.tkGauntlet',
		trident: 'A5E.weapons.singular.trident',
		vibroknife: 'A5E.weapons.singular.vibroknife',
		viperRetainer: 'A5E.weapons.singular.viperRetainer',
		warhammer: 'A5E.weapons.singular.warhammer',
		warPick: 'A5E.weapons.singular.warPick',
		whip: 'A5E.weapons.singular.whip',
	},
	rare: {
		assassinsGauntlet: 'A5E.weapons.singular.assassinsGauntlet',
		battleBook: 'A5E.weapons.singular.battleBook',
		bootDagger: 'A5E.weapons.singular.bootDagger',
		carbine: 'A5E.weapons.singular.carbine',
		doubleWeapon: 'A5E.weapons.singular.doubleWeapon',
		gearedSlingshot: 'A5E.weapons.singular.gearedSlingshot',
		mercurialMaul: 'A5E.weapons.singular.mercurialMaul',
		musket: 'A5E.weapons.singular.musket',
		pistol: 'A5E.weapons.singular.pistol',
		ratchetingCrossbow: 'A5E.weapons.singular.ratchetingCrossbow',
		revolver: 'A5E.weapons.singular.revolver',
		ringBlade: 'A5E.weapons.singular.ringBlade',
		shotgunRare: 'A5E.weapons.singular.shotgun',
		spikedChain: 'A5E.weapons.singular.spikedChain',
		swordPistol: 'A5E.weapons.singular.swordPistol',
	},
	exotic: {
		battleCenser: 'A5E.weapons.singular.battleCenser',
		battleSyringe: 'A5E.weapons.singular.battleSyringe',
		butchersBlade: 'A5E.weapons.singular.butchersBlade',
		direBow: 'A5E.weapons.singular.direBow',
		flagellantsScourge: 'A5E.weapons.singular.flagellantsScourge',
		flashingSkewer: 'A5E.weapons.singular.flashingSkewer',
		flattener: 'A5E.weapons.singular.flattener',
		helmCleaver: 'A5E.weapons.singular.helmCleaver',
		lotusBladeStaff: 'A5E.weapons.singular.lotusBladeStaff',
		rampartShield: 'A5E.weapons.singular.rampartShield',
		shatterblade: 'A5E.weapons.singular.shatterblade',
		siegeArbalest: 'A5E.weapons.singular.siegeArbalest',
		skullCrusher: 'A5E.weapons.singular.skullCrusher',
		slaughterAxe: 'A5E.weapons.singular.slaughterAxe',
		torchMace: 'A5E.weapons.singular.torchMace',
	},
	firearms: {
		lightFirearm: 'A5E.weapons.singular.lightFirearm',
		heavyFirearm: 'A5E.weapons.singular.heavyFirearm',
	},
	miscellaneous: {
		improvised: 'A5E.weapons.singular.improvised',
		siegeWeapon: 'A5E.weapons.singular.siegeWeapon',
		starship: 'A5E.weapons.singular.starship',
	},
};

/**
 * The set of core weapons used in the system in their plural form.
 */
const weaponsPlural = {
	simple: {
		blaster: 'A5E.weapons.plural.blaster',
		blowgun: 'A5E.weapons.plural.blowgun',
		club: 'A5E.weapons.plural.club',
		dagger: 'A5E.weapons.plural.dagger',
		handaxe: 'A5E.weapons.plural.handaxe',
		heavyCrossbow: 'A5E.weapons.plural.heavyCrossbow',
		joltPistol: 'A5E.weapons.plural.joltPistol',
		greatclub: 'A5E.weapons.plural.greatclub',
		laserPistol: 'A5E.weapons.plural.laserPistol',
		lightCrossbow: 'A5E.weapons.plural.lightCrossbow',
		mace: 'A5E.weapons.plural.mace',
		quarterstaff: 'A5E.weapons.plural.quarterstaff',
		shockMace: 'A5E.weapons.plural.shockMace',
		sickle: 'A5E.weapons.plural.sickle',
		sling: 'A5E.weapons.plural.sling',
		slugger: 'A5E.weapons.plural.slugger',
		sonicMaul: 'A5E.weapons.plural.sonicMaul',
		spear: 'A5E.weapons.plural.spear',
		stunStick: 'A5E.weapons.plural.stunStick',
		tacticalBaton: 'A5E.weapons.plural.tacticalBaton',
	},
	martial: {
		bastardSword: 'A5E.weapons.plural.bastardSword',
		battleaxe: 'A5E.weapons.plural.battleaxe',
		battleGauntlet: 'A5E.weapons.plural.battleGauntlet',
		bioChakram: 'A5E.weapons.plural.bioChakram',
		brassKnuckles: 'A5E.weapons.plural.brassKnuckles',
		combatChainsaw: 'A5E.weapons.plural.combatChainsaw',
		combatKnife: 'A5E.weapons.plural.combatKnife',
		compositeBow: 'A5E.weapons.plural.compositeBow',
		dart: 'A5E.weapons.plural.dart',
		duelingDagger: 'A5E.weapons.plural.duelingDagger',
		duelingSword: 'A5E.weapons.plural.duelingSword',
		electroHalberd: 'A5E.weapons.plural.electroHalberd',
		energyCrossbow: 'A5E.weapons.plural.energyCrossbow',
		flail: 'A5E.weapons.plural.flail',
		flameBracer: 'A5E.weapons.plural.flameBracer',
		flamethrower: 'A5E.weapons.plural.flamethrower',
		garotte: 'A5E.weapons.plural.garotte',
		glaive: 'A5E.weapons.plural.glaive',
		greataxe: 'A5E.weapons.plural.greataxe',
		greatsword: 'A5E.weapons.plural.greatsword',
		grenadeLauncher: 'A5E.weapons.plural.grenadeLauncher',
		halberd: 'A5E.weapons.plural.halberd',
		handCrossbow: 'A5E.weapons.plural.handCrossbow',
		hypodermicPistol: 'A5E.weapons.plural.hypodermicPistol',
		ionCannon: 'A5E.weapons.plural.ionCannon',
		javelin: 'A5E.weapons.plural.javelin',
		lance: 'A5E.weapons.plural.lance',
		lightHammer: 'A5E.weapons.plural.lightHammer',
		longbow: 'A5E.weapons.plural.longbow',
		longspear: 'A5E.weapons.plural.longspear',
		longsword: 'A5E.weapons.plural.longsword',
		maul: 'A5E.weapons.plural.maul',
		monoWhip: 'A5E.weapons.plural.monoWhip',
		morningstar: 'A5E.weapons.plural.morningstar',
		net: 'A5E.weapons.plural.net',
		netcaster: 'A5E.weapons.plural.netcaster',
		pike: 'A5E.weapons.plural.pike',
		plasmaSword: 'A5E.weapons.plural.plasmaSword',
		polaronGatlingGun: 'A5E.weapons.plural.polaronGatlingGun',
		pulseRifle: 'A5E.weapons.plural.pulseRifle',
		punchingDagger: 'A5E.weapons.plural.punchingDagger',
		rapier: 'A5E.weapons.plural.rapier',
		saber: 'A5E.weapons.plural.saber',
		scimitar: 'A5E.weapons.plural.scimitar',
		scythe: 'A5E.weapons.plural.scythe',
		shortbow: 'A5E.weapons.plural.shortbow',
		shortsword: 'A5E.weapons.plural.shortsword',
		shotgun: 'A5E.weapons.plural.shotgun',
		slugRifle: 'A5E.weapons.plural.slugRifle',
		sniperRifle: 'A5E.weapons.plural.sniperRifle',
		spearThrower: 'A5E.weapons.plural.spearThrower',
		throwingDagger: 'A5E.weapons.plural.throwingDagger',
		tkGauntlet: 'A5E.weapons.plural.tkGauntlet',
		trident: 'A5E.weapons.plural.trident',
		vibroknife: 'A5E.weapons.plural.vibroknife',
		viperRetainer: 'A5E.weapons.plural.viperRetainer',
		warhammer: 'A5E.weapons.plural.warhammer',
		warPick: 'A5E.weapons.plural.warPick',
		whip: 'A5E.weapons.plural.whip',
	},
	rare: {
		assassinsGauntlet: 'A5E.weapons.plural.assassinsGauntlet',
		battleBook: 'A5E.weapons.plural.battleBook',
		bootDagger: 'A5E.weapons.plural.bootDagger',
		carbine: 'A5E.weapons.plural.carbine',
		doubleWeapon: 'A5E.weapons.plural.doubleWeapon',
		gearedSlingshot: 'A5E.weapons.plural.gearedSlingshot',
		mercurialMaul: 'A5E.weapons.plural.mercurialMaul',
		musket: 'A5E.weapons.plural.musket',
		pistol: 'A5E.weapons.plural.pistol',
		ratchetingCrossbow: 'A5E.weapons.plural.ratchetingCrossbow',
		revolver: 'A5E.weapons.plural.revolver',
		ringBlade: 'A5E.weapons.plural.ringBlade',
		shotgunRare: 'A5E.weapons.plural.shotgun',
		spikedChain: 'A5E.weapons.plural.spikedChain',
		swordPistol: 'A5E.weapons.plural.swordPistol',
	},
	exotic: {
		battleCenser: 'A5E.weapons.plural.battleCenser',
		battleSyringe: 'A5E.weapons.plural.battleSyringe',
		butchersBlade: 'A5E.weapons.plural.butchersBlade',
		direBow: 'A5E.weapons.plural.direBow',
		flagellantsScourge: 'A5E.weapons.plural.flagellantsScourge',
		flashingSkewer: 'A5E.weapons.plural.flashingSkewer',
		flattener: 'A5E.weapons.plural.flattener',
		helmCleaver: 'A5E.weapons.plural.helmCleaver',
		lotusBladeStaff: 'A5E.weapons.plural.lotusBladeStaff',
		rampartShield: 'A5E.weapons.plural.rampartShield',
		shatterblade: 'A5E.weapons.plural.shatterblade',
		slaughterAxe: 'A5E.weapons.plural.slaughterAxe',
		siegeArbalest: 'A5E.weapons.plural.siegeArbalest',
		skullCrusher: 'A5E.weapons.plural.skullCrusher',
		torchMace: 'A5E.weapons.plural.torchMace',
	},
	firearms: {
		lightFirearm: 'A5E.weapons.plural.lightFirearm',
		heavyFirearm: 'A5E.weapons.plural.heavyFirearm',
	},
	miscellaneous: {
		improvised: 'A5E.weapons.plural.improvised',
		siegeWeapon: 'A5E.weapons.plural.siegeWeapon',
		starship: 'A5E.weapons.plural.starship',
	},
};

/**
 * The set of core weapon augments used in the system.
 * @enum {string}
 */
const weaponAugments = {
	biometric: 'A5E.weapons.augments.biometric',
	burst: 'A5E.weapons.augments.burst',
	concealed: 'A5E.weapons.augments.concealed',
	energy: 'Energy',
	longRange: 'A5E.weapons.augments.longRange',
	mounted: 'A5E.weapons.augments.mounted',
	overkill: 'A5E.weapons.augments.overkill',
	repeating: 'A5E.weapons.augments.repeating',
	scoped: 'A5E.weapons.augments.scoped',
	toggled: 'A5E.weapons.augments.toggled',
};

const energyProperties = {
	force: 'Force',
	laser: 'Laser',
	plasma: 'Plasma',
	shock: 'Shock',
	sonic: 'Sonic',
};

/**
 * The set of core weapon propeties used in the system.
 * @enum {string}
 */
const weaponProperties = {
	ammunition: 'A5E.weapons.properties.ammunition',
	aquatic: 'A5E.weapons.properties.aquatic',
	areaFire: 'A5E.weapons.properties.areaFire',
	assistive: 'A5E.weapons.properties.assistive',
	blackPowderPyrotechnics: 'A5E.weapons.properties.blackPowderPyrotechnics',
	breaker: 'A5E.weapons.properties.breaker',
	brutal: 'A5E.weapons.properties.brutal',
	burstFire: 'A5E.weapons.properties.burstFire',
	clubbing: 'A5E.weapons.properties.clubbing',
	compounding: 'A5E.weapons.properties.compounding',
	defensive: 'A5E.weapons.properties.defensive',
	directFire: 'A5E.weapons.properties.directFire',
	dualWielding: 'A5E.weapons.properties.dualWielding',
	exotic: 'A5E.weapons.properties.exotic',
	finesse: 'A5E.weapons.properties.finesse',
	flamboyant: 'A5E.weapons.properties.flamboyant',
	guidedFire: 'A5E.weapons.properties.guidedFire',
	hailOfLead: 'A5E.weapons.properties.hailOfLead',
	handMounted: 'A5E.weapons.properties.handMounted',
	heavy: 'A5E.weapons.properties.heavy',
	inaccurate: 'A5E.weapons.properties.inaccurate',
	indirectFire: 'A5E.weapons.properties.indirectFire',
	loading: 'A5E.weapons.properties.loading',
	menacing: 'A5E.weapons.properties.menacing',
	misfire: 'A5E.weapons.properties.misfire',
	mounted: 'A5E.weapons.properties.mounted',
	muzzleLoading: 'A5E.weapons.properties.muzzleLoading',
	overkill: 'A5E.weapons.properties.overkill',
	parrying: 'A5E.weapons.properties.parrying',
	parryingImmunity: 'A5E.weapons.properties.parryingImmunity',
	precision: 'A5E.weapons.properties.precision',
	punching: 'A5E.weapons.properties.punching',
	quickdraw: 'A5E.weapons.properties.quickdraw',
	range: 'A5E.weapons.properties.range',
	rebounding: 'A5E.objects.properties.rebounding',
	reach: 'A5E.weapons.properties.reach',
	reload: 'A5E.weapons.properties.reload',
	rifled: 'A5E.weapons.properties.rifled',
	scatter: 'A5E.weapons.properties.scatter',
	shock: 'A5E.weapons.properties.shock',
	siege: 'A5E.weapons.properties.siege',
	simple: 'A5E.weapons.properties.simple',
	stealthy: 'A5E.objects.properties.stealthy',
	storage: 'A5E.objects.properties.storage',
	surpriseShot: 'A5E.weapons.properties.surpriseShot',
	thrown: 'A5E.weapons.properties.thrown',
	triggerCharge: 'A5E.weapons.properties.triggerCharge',
	trip: 'A5E.weapons.properties.trip',
	twoHanded: 'A5E.weapons.properties.twoHanded',
	versatile: 'A5E.weapons.properties.versatile',
	vicious: 'A5E.weapons.properties.vicious',
};

const breakerProperties = {
	brushVines: 'Brush/Vines',
	wood: 'Wood',
	stone: 'Stone',
};

const defensiveProperties = {
	light: 'Light',
	medium: 'Medium',
	heavy: 'Heavy',
};

const versatileOptions = {
	d6: 'd6',
	d8: 'd8',
	d10: 'd10',
	d12: 'd12',
};

const weightColumnOptions = {
	0: 'A5E.weightColumnOptions.0',
	1: 'A5E.weightColumnOptions.1',
	2: 'A5E.weightColumnOptions.2',
};

/* ------------------------------------------------- */
/*               Function Configs                    */
/* ------------------------------------------------- */
// These are sorted by priority

const classesConfig = registerClassesConfig();

const contextsConfig = registerContextsConfig();

const conditionsConfig = registerConditionsConfig();

const grantsConfig = registerGrantsConfig({
	armor,
	maneuverTraditions,
	skills,
	abilities,
	tools,
	weapons,
	alignments,
	conditions: conditionsConfig.conditions,
	creatureTypes,
	damageTypes,
	languages,
	actorSizes,
});

const actionsConfig = registerActionsConfig();
const activeEffectConfig = registerActiveEffectConfig();
const bonusesConfig = registerBonusesConfig();
const characterClassesConfig = registerCharacterClassesConfig();
const encounterElementsConfig = registerEncounterElements();
const defaultItemsConfig = registerDefaultItemsConfig();
const effectGroupConfig = registerEffectGroupConfig();
const effectLocalizationConfig = registerEffectLocalizationConfig();
const moduleIncompatibilitiesConfig = registerModuleIncompatibilities();
const premiumContentConfig = registerPremiumContentConfig();
const publisherConfig = registerPublisherConfig();
const productLineConfig = registerProductLineConfig();
const reducerConfig = registerReducerConfig();
const settingsConfig = registerSettingsConfig();
const resourcesConfig = registerResourcesConfig();

/* ------------------------------------------------- */
/*                    Object                         */
/* ------------------------------------------------- */

const A5E = {
	// Constants
	ARMOR_MODES,
	CHARACTER_EXP_LEVELS,
	CR_EXP_LEVELS,
	DAMAGED_STATES,
	DICE_ROLL_MODES,
	DICE_SIDES,
	DICE_SIDES_MAP,
	EQUIPPED_STATES,
	FEATURES_LIST,
	FOLLOWER_EXPERIENCE_RANKS,
	MONSTER_FEATURE_LIST,
	PREPARED_STATES,
	ROLL_MODE,

	// Config Objects
	abilities,
	abilityAbbreviations,
	abilityActivationTypes,
	abilityActivationTypesPlural,
	actionOptions,
	actorSizes,
	originItemTypes,
	alignments,
	ammunitionDamageModes,
	ammunitionProperties,
	appliedArmorTypes,
	areaIcons,
	areaTypes,
	areaTemplates,
	armor,
	armorModes,
	armorMods,
	armorProperties,
	armorPlural,
	attackTypes,
	biomes,
	carryCapacityMultiplier,
	capacityTypes,
	chatCardTypes,
	containerSortDirections,
	containerSortMethods,
	creatureTypes,
	currencyDenominations,
	currencyToCopper,
	denominationRates,
	currencyToGold,
	damagedStates,
	scalingModes,
	baseScalingModes,
	targetScalingModes,
	damageTypes,
	damageColors,
	dieModifiers,
	defaultActorImportCompendia,
	endemicProperties,
	endemicTypes,
	equippedStates,
	expertiseDiceSidesMap,
	expertiseDiceSidesMapInverted,
	featTypes,
	featureTypes,
	healingTypes,
	healingColors,
	followerExperienceTypes,
	followerTypes,
	interactionTypes,
	itemRarity,
	itemTechLevels,
	itemTypes,
	inventoryFilters,
	knackTypes,
	languages,
	maneuverDegrees,
	maneuverTraditions,
	materialProperties,
	flaws,
	modPorts,
	movement,
	movementAbbreviations,
	distanceUnits,
	vehicleCapacity,
	vehicleSizeDefaults,
	vehicleTypes,
	vehicleProperties,
	distanceAbbreviations,
	visionUnits,
	objectTypes,
	objectTypesPlural,
	preparedStates,
	psionicDisciplines,
	rangeDescriptors,
	rangeValues,
	regions,
	repairTools,
	resourceRecoveryOptions,
	resourceTypes,
	rollModes,
	rollTypes,
	saveDCOptions,
	senses,
	scrollData,
	shieldProperties,
	shieldTypes,
	shieldBaseACBonus,
	spellBookTypes,
	spellComponents,
	spellComponentAbbreviations,
	spellLevels,
	spellLevelCost,
	spellSchools,
	skills,
	skillCriticalTables,
	skillFumbleTables,
	skillDefaultAbilities,
	skillSpecialties,
	targetTypes,
	targetTypesPlural,
	terrainTypes,
	timePeriods,
	timePeriodsPlural,
	tokenDimensions,
	tokenHPColors,
	toolCategories,
	tools,
	toolsFlattened,
	toolsPlural,
	usesRecoveryTypeOptions,
	weaponCategories,
	weapons,
	weaponsPlural,
	weaponAugments,
	weaponProperties,
	breakerProperties,
	defensiveProperties,
	energyProperties,
	versatileOptions,
	weightColumnOptions,

	// Function Properties
	// These are purposefully done first
	...classesConfig,
	...contextsConfig,
	...defaultItemsConfig,
	...conditionsConfig,
	...grantsConfig,

	...actionsConfig,
	...activeEffectConfig,
	...bonusesConfig,
	...characterClassesConfig,
	...encounterElementsConfig,
	...effectGroupConfig,
	...effectLocalizationConfig,
	...moduleIncompatibilitiesConfig,
	...premiumContentConfig,
	...publisherConfig,
	...productLineConfig,
	...reducerConfig,
	...resourcesConfig,
	...settingsConfig,
	PRELOCALIZED_KEYS,
};

// These are too complex to be typed to they go after
registerFilterConfig(A5E);

// export default A5E;

export { A5E };
