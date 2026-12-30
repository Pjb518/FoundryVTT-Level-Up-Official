/** Lists the Character's settings by section, in the order the page shows them. */
function getSettingSections(): SettingSection[] {
	return [
		{
			id: 'sheet',
			settings: [
				flag('showXP', 'A5E.settings.showXP', 'showXP', true),
				flag('showPassiveScores', 'A5E.settings.showPassiveScores', 'passiveScores', true),
				flag(
					'hideGenericResources',
					'A5E.settingsPage.hideGenericResources',
					'hideGenericResources',
					false,
				),
				flag(
					'includeAbilityModifiersForSkills',
					'A5E.settings.includeAbilityModifiersForSkills',
					'abilityModifiers',
					true,
				),
			],
		},
		{
			id: 'tabs',
			settings: [
				flag('showManeuverTab', 'A5E.settingsPage.showManeuverTab', 'maneuverTab', false),
				flag('showSpellTab', 'A5E.settingsPage.showSpellTab', 'spellTab', false),
				flag('showHackingTab', 'A5E.settingsPage.showHackingTab', 'hackingTab', false),
			],
		},
		{
			id: 'rolls',
			settings: [
				flag('halflingLuck', 'A5E.settings.halflingLuck', 'halflingLuck', false),
				flag('jackOfAllTrades', 'A5E.settings.jackOfAllTrades', 'jackOfAllTrades', false),
				// Allows 0, which the old sheet can store.
				threshold('deathSaveThreshold', 'deathSaveThreshold', 10, 0),
				threshold('criticalHitThresholdWeapon', 'criticalHitWeapon', 20, 1),
				threshold('criticalHitThresholdSpell', 'criticalHitSpell', 20, 1),
			],
		},
		{
			id: 'resting',
			settings: [
				{
					kind: 'check',
					path: 'system.attributes.exertion.recoverOnRest',
					label: 'A5E.settingsPage.recoverExertion',
					hint: 'A5E.settingsPage.hints.recoverExertion',
					fallback: () => true,
				},
				flag(
					'restoreSpellSlotsOnShortRest',
					'A5E.settings.restoreSpellSlotsOnShortRest',
					'spellSlots',
					false,
				),
				flag(
					'restoreSpellPointsOnShortRest',
					'A5E.settings.restoreSpellPointsOnShortRest',
					'spellPoints',
					true,
				),
				{
					kind: 'ability',
					path: 'system.attributes.spellcasting',
					label: 'A5E.spells.spellcasting.defaultAbilityScore',
					hint: 'A5E.settingsPage.hints.spellcasting',
					fallback: () => 'int',
				},
			],
		},
		{
			id: 'inventory',
			settings: [
				flag('trackInventoryWeight', 'A5E.settings.trackInventoryWeight', 'trackWeight', true),
				{
					...flag('trackCurrencyWeight', 'A5E.settings.trackCurrencyWeight', 'coinWeight', false),
					fallback: () => game.settings.get('a5e', 'currencyWeight') as boolean,
					pinned: true,
					followsWorld: true,
					isShown: (actor) => actor._source.flags?.a5e?.trackInventoryWeight ?? true,
				},
			],
		},
		{
			id: 'automation',
			settings: [
				classAutomation('automateHitDice', 'hitDice'),
				classAutomation('automateSpellResources', 'spellResources'),
				flag(
					'automaticallyExecuteAvailableMacros',
					'A5E.settings.automaticallyExecuteAvailableMacros',
					'macros',
					true,
				),
				{
					...flag(
						'automatePrototypeTokenSize',
						'A5E.settingsPage.automateTokenSize',
						'tokenSize',
						true,
					),
					fallback: () => game.settings.get('a5e', 'automatePrototypeTokenSize') as boolean,
					pinned: true,
					followsWorld: true,
				},
			],
		},
	];
}

/** Lists the fields behind Carrying Capacity. */
function getCarryingSettings(): Setting[] {
	return [
		{ ...carrying('ability', 'str'), kind: 'ability' },
		carrying('scoreBonus', 0),
		{ ...carrying('sizeSteps', 0), integer: true },
		{ ...carrying('multiplier', 1), min: 0 },
		carrying('bonus', 0),
		{ ...carrying('bulkyBonus', 0), integer: true },
		carrying('override', null),
	];
}

/** Reads what was typed, without what Effects add. */
function readSetting(actor: any, setting: Setting): SettingValue {
	return foundry.utils.getProperty(actor._source, setting.path) as SettingValue;
}

function getSettingValue(actor: any, setting: Setting): SettingValue {
	return readSetting(actor, setting) ?? setting.fallback(actor);
}

function isSettingChanged(actor: any, setting: Setting): boolean {
	const stored = readSetting(actor, setting);
	if (stored === undefined || stored === null) return false;

	return setting.pinned || stored !== setting.fallback(actor);
}

/** Removes a flag, or puts a system field, which can't be removed, back to its initial value. */
async function resetSetting(actor: any, setting: Setting) {
	const { path } = setting;

	if (path.startsWith('flags.a5e.')) await actor.unsetFlag('a5e', path.slice('flags.a5e.'.length));
	else await actor.update({ [path]: setting.fallback(actor) });
}

async function writeSetting(actor: any, setting: Setting, value: SettingValue) {
	if (!setting.pinned && value === setting.fallback(actor)) await resetSetting(actor, setting);
	else await actor.update({ [setting.path]: value });
}

/** Turns the text of a number field into a value in range, or null if it is empty. */
function parseNumber(setting: Setting, text: string): number | null {
	if (text.trim() === '' || Number.isNaN(Number(text))) return null;

	const value = setting.integer ? Math.round(Number(text)) : Number(text);

	return Math.min(Math.max(value, setting.min ?? -Infinity), setting.max ?? Infinity);
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function flag(key: string, label: string, hint: string, fallback: boolean): Setting {
	return {
		kind: 'check',
		path: `flags.a5e.${key}`,
		label,
		hint: `A5E.settingsPage.hints.${hint}`,
		fallback: () => fallback,
	};
}

function threshold(key: string, hint: string, fallback: number, min: number): Setting {
	return {
		...flag(key, `A5E.settings.${key}`, hint, false),
		kind: 'number',
		fallback: () => fallback,
		integer: true,
		min,
		max: 20,
	};
}

/** Follows whether the Character has a Class, until it is set by hand. */
function classAutomation(key: string, hint: string): Setting {
	return {
		...flag(key, `A5E.settings.${key}`, hint, false),
		fallback: (actor) => actor.automationAvailable,
		pinned: true,
	};
}

function carrying(name: string, fallback: string | number | null): Setting {
	return {
		kind: 'number',
		path: `system.attributes.carryingCapacity.${name}`,
		label: `A5E.carryingCapacity.${name}`,
		hint: `A5E.carryingCapacity.hints.${name}`,
		fallback: () => fallback,
	};
}

// ----------------------------------------------
// Types
// ----------------------------------------------
type SettingValue = boolean | number | string | null | undefined;

type Setting = {
	kind: 'check' | 'number' | 'ability';
	path: string;
	label: string;
	hint: string;
	/** Holds the value shown while nothing is stored. */
	fallback: (actor: any) => SettingValue;
	/** Stays changed even while it matches the fallback, which can move. */
	pinned?: boolean;
	followsWorld?: boolean;
	isShown?: (actor: any) => boolean;
	integer?: boolean;
	min?: number;
	max?: number;
};

type SettingSection = {
	id: 'sheet' | 'tabs' | 'rolls' | 'resting' | 'inventory' | 'automation';
	settings: Setting[];
};

export type { Setting, SettingSection, SettingValue };
// ----------------------------------------------
// Exports
// ----------------------------------------------
export {
	getCarryingSettings,
	getSettingSections,
	getSettingValue,
	isSettingChanged,
	parseNumber,
	readSetting,
	resetSetting,
	writeSetting,
};
