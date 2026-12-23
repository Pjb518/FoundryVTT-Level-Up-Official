import type { DeepPartial, FixedInstanceType } from 'fvtt-types/utils';
import * as svelte from 'svelte';

import ApplicationV2 = foundry.applications.api.ApplicationV2;

/** ---------------------------------------- */
//  Main
/** ---------------------------------------- */
function SvelteApplicationMixin<BaseClass extends SvelteApplicationMixin.BaseClass>(
	BaseApplication: BaseClass,
) {
	abstract class SvelteApplication extends BaseApplication {
		static override DEFAULT_OPTIONS: ApplicationV2.DefaultOptions = {
			classes: ['a5e'],
		};

		/** The root component; receives the render context as props. */
		protected abstract root: svelte.Component<
			SvelteApplicationMixin.Props<ApplicationV2.RenderContextOf<this>>
		>;

		/** Reactive state passed to the root component; refreshed on each render. */
		#state: Record<string, unknown> = $state({});

		/** The mounted root component, saved to be unmounted on application close */
		#mount: ReturnType<typeof svelte.mount> | undefined;

		/** Get the content element of the application window */
		get windowContent(): HTMLElement | null {
			return this.hasFrame
				? this.element.querySelector<HTMLElement>('.window-content')
				: this.element;
		}

		protected abstract override _prepareContext(
			options: DeepPartial<ApplicationV2.RenderOptionsOf<this>> & { isFirstRender: boolean },
		): Promise<ApplicationV2.RenderContextOf<this>>;

		/** Svelte renders the context itself: pass it straight through to `_replaceHTML`. */
		protected override async _renderHTML(
			context: ApplicationV2.RenderContextOf<this>,
			_options: DeepPartial<ApplicationV2.RenderOptionsOf<this>>,
		): Promise<ApplicationV2.RenderContextOf<this>> {
			return context;
		}

		protected override _replaceHTML(
			result: ApplicationV2.RenderContextOf<this>,
			content: HTMLElement,
			options: DeepPartial<ApplicationV2.RenderOptionsOf<this>>,
		): void {
			const { state, ...context } = result as SvelteApplicationMixin.RenderContext;
			Object.assign(this.#state, state ?? {});

			if (options.isFirstRender) {
				this.#mount = svelte.mount(this.root, {
					target: content,
					// `RenderContextOf<this>` is unresolved here, so TS cannot match it to the root's
					// props; subclasses are checked instead, where `root` and the context are concrete.
					props: { ...context, state: this.#state } as SvelteApplicationMixin.Props<
						ApplicationV2.RenderContextOf<this>
					>,
				});
			}

			// Ensure dom is settled before _onRender
			svelte.flushSync();
		}

		protected override _onClose(options: DeepPartial<ApplicationV2.RenderOptionsOf<this>>) {
			super._onClose(options);

			if (!this.#mount) return;
			svelte.unmount(this.#mount, { outro: true });
			this.#mount = undefined;
		}
	}

	return SvelteApplication;
}

declare namespace SvelteApplicationMixin {
	interface AnyMixedConstructor extends ReturnType<typeof SvelteApplicationMixin<BaseClass>> {}
	interface AnyMixed extends FixedInstanceType<AnyMixedConstructor> {}

	type BaseClass = (abstract new (...args: any[]) => ApplicationV2.Any) & {
		DEFAULT_OPTIONS: ApplicationV2.DefaultOptions;
	};

	/** Context keys the mixin reads; `state` is merged into the root's reactive state each render. */
	interface RenderContext {
		/** State tracked by the root component: objects herein must be plain objects. */
		state?: Record<string, unknown>;
	}

	/**
	 * Props the root component receives for a given render context.
	 *
	 * A context with no required keys (the `ApplicationV2.RenderContext` default, or `object`
	 * when TS compares a subclass's `prototype` against the mixin) gives `any`: there is nothing
	 * to check props against, and the contravariant props would otherwise reject every root.
	 */
	type Props<Context extends object> = object extends Context
		? any
		: Omit<Context, 'state'> & {
				state: Context extends { state?: infer State extends object }
					? State
					: Record<string, unknown>;
			};
}

export { SvelteApplicationMixin };
