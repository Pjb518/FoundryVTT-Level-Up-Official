export type ActorSheetTempSetting = {
	currentEffectsTab: string;
	currentInteractionTab: string;
	currentSpellBook: string;
	/** Shows every book on the new sheet, while `currentSpellBook` still takes new spells. */
	showAllSpellBooks?: boolean;
	currentNotesTab: string;
	currentSettingsTab: string;
	currentTab: string;
};

export const actorSheetTempSettings: Record<string, ActorSheetTempSetting> = $state({});
export type ActorSheetTempSettings = typeof actorSheetTempSettings;
