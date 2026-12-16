import type { AnyObject } from 'fvtt-types/utils';

import { SvelteApplicationMixin } from '#lib/ApplicationMixin/SvelteApplicationMixin.svelte.ts';

/**
 * Provides a dialog for creating documents that by default is modal and not resizable.
 */
export class GenericConfigDialog<Result = any> extends SvelteApplicationMixin(
	foundry.applications.api.ApplicationV2,
) {
	data: Record<string, any>;

	document: any;

	/** Resolves with the submitted results, or `null` if the dialog is closed without submitting. */
	readonly promise: Promise<Result | null | undefined>;

	#resolve!: (results: Result | null | undefined) => void;

	protected root: any;

	constructor(
		document: any,
		title: string,
		component: any,
		data: Record<string, any> = {},
		options: Record<string, any> = {},
	) {
		options.position ??= {};
		const scale = Math.max((game.settings.get('core', 'uiConfig')?.fontScale ?? 5) / 5, 1);
		const width = (options.width ?? GenericConfigDialog.DEFAULT_OPTIONS.position.width) * scale;

		super({
			classes: ['a5e-sheet'],
			position: {
				width,
				height: options.height ?? 'auto',
			},
			window: { title, resizable: options.resizable ?? false },
		});

		this.data = data;
		this.document = document;
		this.root = component;

		this.promise = new Promise((resolve) => {
			this.#resolve = resolve;
		});
	}

	static override DEFAULT_OPTIONS = {
		classes: ['a5e-sheet a5e-sheet--dialog'],
		position: { width: 420, height: 'auto' as const },
	};

	override async _prepareContext() {
		return {
			...this.data,
			document: this.document,
			dialog: this,
		};
	}

	/** @inheritdoc */
	override close(options?: foundry.applications.api.ApplicationV2.ClosingOptions) {
		this.#resolve(null);
		return super.close(options);
	}

	/**
	 * Resolves the dialog's promise and closes it.
	 */
	override async submit(results?: Result | AnyObject): Promise<void> {
		this.#resolve(results as Result | undefined);
		await super.close();
	}
}
