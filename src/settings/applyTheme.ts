/** Puts a theme on the page, where the styles of the framed sheets read it. */
function applyTheme(theme: Theme, root: ThemeRoot, getRoute: (path: string) => string) {
	root.style.setProperty('--a5e-color-primary-base', String(theme.primaryColor));
	root.dataset.a5eGradient = theme.gradient;

	if (theme.background) {
		root.style.setProperty('--a5e-frame-picture', cssUrl(theme.background, getRoute));
		root.dataset.a5eBackground = '';
	} else {
		root.style.removeProperty('--a5e-frame-picture');
		delete root.dataset.a5eBackground;
	}
}

/** Writes a picture's path as a CSS url, leaving web addresses as they are. */
function cssUrl(path: string, getRoute: (path: string) => string) {
	const address = /^([a-z]+:|\/\/)/i.test(path) ? path : getRoute(path);
	return `url("${address.replace(/["\\]/g, '\\$&')}")`;
}

// ----------------------------------------------
// Types
// ----------------------------------------------

type Theme = {
	primaryColor: unknown;
	gradient: string;
	background: string;
};

type ThemeRoot = {
	dataset: Record<string, string | undefined>;
	style: Pick<CSSStyleDeclaration, 'setProperty' | 'removeProperty'>;
};

// ----------------------------------------------
// Exports
// ----------------------------------------------

export { applyTheme };
