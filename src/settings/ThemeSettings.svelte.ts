import { MappingField } from '#data/fields/MappingField.ts';
import { SvelteApplicationMixin } from '#lib/ApplicationMixin/SvelteApplicationMixin.svelte.ts';
import { sheetTheme } from '#stores/sheetTheme.svelte.ts';
import ThemeSettingsComponent from '#view/settings/ThemeSettings.svelte';

import { applyTheme } from './applyTheme.ts';

import fields = foundry.data.fields;

const NAVIGATIONS = ['title', 'side'] as const;
const GRADIENTS = ['deep', 'full', 'rise', 'glow', 'side', 'faint'] as const;

/** Foundry's own pictures, offered beside any image file. */
const BACKGROUNDS = {
	castle: 'ui/backgrounds/setup.webp',
	scifi: 'ui/backgrounds/setup-scifi.webp',
};

export const schema = () => ({
	currentTheme: new fields.StringField({ required: true, nullable: false, initial: 'default' }),
	themes: new MappingField(
		new fields.SchemaField({
			primaryColor: new fields.ColorField({
				required: true,
				nullable: false,
				initial: '#426066',
				label: 'Primary Color',
			}),
			navigation: new fields.StringField({
				required: true,
				nullable: false,
				blank: false,
				choices: [...NAVIGATIONS],
				initial: 'title',
			}),
			gradient: new fields.StringField({
				required: true,
				nullable: false,
				blank: false,
				choices: [...GRADIENTS],
				initial: 'deep',
			}),
			// Holds an image path, or nothing for no picture.
			background: new fields.StringField({
				required: true,
				nullable: false,
				blank: true,
				initial: '',
			}),
		}),
		{ initialKeys: ['default'] },
	),
});

class ThemeSettings extends SvelteApplicationMixin(foundry.applications.api.ApplicationV2) {
	config: ThemeSettings.Config;

	root = ThemeSettingsComponent;

	constructor() {
		super({
			id: 'a5e-theme-settings',
			classes: ['a5e-sheet', 'a5e-sheet--settings'],
			position: { width: 650, height: 'auto' },
			window: { title: _loc('A5E.settings.title') },
		});

		this.config = game.settings.get('a5e', 'themeSettings');
	}

	async _prepareContext() {
		const settings = game.settings.settings.get('a5e.themeSettings')!;

		return {
			config: this.config,
			// @ts-expect-error
			defaults: settings.type.fields.themes.element.getInitialValue(),
			navigations: NAVIGATIONS,
			gradients: GRADIENTS,
			backgrounds: BACKGROUNDS,
			preview: ThemeSettings.previewTheme,
		};
	}

	/** @inheritdoc */
	override close(options) {
		// Reset variables
		ThemeSettings.applyGlobalTheme();

		return super.close(options);
	}

	/** Apply Selected themes on startup */
	static applyGlobalTheme() {
		const themeSettings = game.settings.get('a5e', 'themeSettings');
		const theme = themeSettings.themes[themeSettings.currentTheme];
		if (theme) ThemeSettings.previewTheme(theme);
	}

	/** Shows a theme without saving it, on open sheets too. */
	static previewTheme(theme: any) {
		applyTheme(theme, document.documentElement, (path) => foundry.utils.getRoute(path));
		sheetTheme.navigation = theme.navigation;
	}
}

type InitializedField<T extends fields.DataField> = ReturnType<T['getInitialValue']>;

declare namespace ThemeSettings {
	type Config = {
		// @ts-expect-error
		[K in keyof ReturnType<typeof schema>]: InitializedField<ReturnType<typeof schema>[K]>;
	};
}

export { ThemeSettings };
