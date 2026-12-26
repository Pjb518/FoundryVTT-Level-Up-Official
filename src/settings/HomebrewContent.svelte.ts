import { SvelteApplicationMixin } from '#lib/ApplicationMixin/SvelteApplicationMixin.svelte.ts';
import HomebrewContentComponent from '#view/settings/HomebrewContent.svelte';

export class HomebrewContent extends SvelteApplicationMixin(
	foundry.applications.api.ApplicationV2,
) {
	root = HomebrewContentComponent;

	constructor() {
		super({
			id: 'a5e-homebrew-content',
			classes: ['a5e-sheet', 'a5e-sheet--settings'],
			position: { width: 500, height: 'auto' },
			window: { title: _loc('A5E.settings.homebrewContent') },
		});
	}

	async _prepareContext() {
		return { dialog: this };
	}

	static getActiveApp() {
		return foundry.applications.instances.get('a5e-homebrew-content') as
			| HomebrewContent
			| undefined;
	}

	static async show() {
		const app = this.getActiveApp();
		if (app) return app.render({ force: true });

		return new this().render({ force: true });
	}
}
