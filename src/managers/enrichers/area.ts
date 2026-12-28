import type {
	EnricherDefinition,
	EnricherText,
	ParseResult,
} from '#managers/A5eEnricherManager.ts';
import { EffectAreaManager } from '#managers/EffectAreaManager.ts';
import { getAreaRegionData } from '#utils/getAreaRegionData.ts';
import getAreaLabel from '#utils/summaries/getAreaLabel.ts';

import { readParameters, unescapeValue } from './syntax.ts';
import { createEnricherElement, getEnricherOwner, getRollers } from './utils.ts';

const area: EnricherDefinition<Record<string, string>> = {
	name: 'area',
	parse: parseArea,

	getText: getLabel,

	async render(args) {
		const span = createEnricherElement('area', args);
		const label = getLabel(args);

		span.dataset.tooltip = _loc('A5E.enrichers.placeArea');
		span.innerHTML = `${(CONFIG.A5E.areaIcons as Record<string, string>)[args.shape]}${foundry.utils.escapeHTML(label)}`;

		return span;
	},

	async click(link) {
		if (!canvas?.ready || !canvas.scene) return notify('noScene');
		if (!game.user!.hasPermission('REGION_CREATE')) return notify('noRegionPermission');

		const shapeArea = getArea(link.dataset);
		const { item, actor } = await getEnricherOwner(link);
		const source = {
			name: item?.name ?? actor?.name ?? getAreaLabel({ area: shapeArea } as any),
			actor,
			origin: item,
		};

		if (shapeArea.shape !== 'emanation') {
			await (canvas as any).regions.placeRegion(getAreaRegionData(shapeArea, source));
			return;
		}

		for (const token of getEmanationTokens(link, actor)) {
			await attachEmanation(getAreaRegionData(shapeArea, { ...source, token }), token);
		}
	},
};

// ----------------------------------------------
// Helpers
// ----------------------------------------------

/**
 * Reads `shape|size:30|width:5|height:20`, with all lengths in feet.
 */
function parseArea({ parts, label }: EnricherText): ParseResult<Record<string, string>> {
	const parameters = readParameters(parts);
	if ('error' in parameters) return parameters;

	const { first, options } = parameters.args;
	if (!first) return { error: 'No shape provided.' };

	const shape = first.toLowerCase();
	if (!Object.hasOwn(SHAPE_OPTIONS, shape)) return { error: `Invalid shape: ${first}.` };

	const args: Record<string, string> = { shape };
	const allowed = SHAPE_OPTIONS[shape];

	for (const [key, value] of Object.entries(options)) {
		if (!allowed.includes(key)) return { error: `A ${shape} has no ${key}.` };

		const length = unescapeValue(value);
		if (!(Number(length) > 0)) return { error: `Invalid ${key}: ${length}.` };
		args[key] = length;
	}

	if (shape === 'line') args.width ??= '5';
	if (!args.size) return { error: 'No size provided.' };
	if (shape === 'wall' && !args.width) return { error: 'No width provided.' };
	if (label) args.label = label;

	return { args };
}

/** Names the link as written, or after its area. */
function getLabel(args: Record<string, string>): string {
	return args.label || getAreaLabel({ area: getArea(args) } as any);
}

// Mirrors the area types that Actions support
const SHAPE_OPTIONS: Record<string, string[]> = {
	circle: ['size'],
	cone: ['size'],
	cube: ['size'],
	cylinder: ['size', 'height'],
	emanation: ['size'],
	line: ['size', 'width'],
	sphere: ['size'],
	square: ['size'],
	wall: ['size', 'width', 'height'],
};

/**
 * Converts enricher arguments to the area of an Action.
 */
function getArea({ shape = '', size, width, height }: Record<string, string | undefined>) {
	const [sizeProperty] = EffectAreaManager.getShapeProperties(shape);
	const area: Record<string, any> = { shape, quantity: 1, [sizeProperty]: Number(size) };

	if (width) area.width = Number(width);
	if (height) area.height = Number(height);

	return area;
}

/**
 * Picks the owner's token, or without an owner the tokens of whoever would roll a check.
 */
function getEmanationTokens(link: HTMLElement, owner: Creature | null): any[] {
	// Never falls back to another creature's token
	if (owner) {
		const token = pickOwnToken(owner);
		if (typeof token !== 'string') return [token];

		notify(token === 'several' ? 'selectToken' : 'noToken');
		return [];
	}

	const getToken = (actor: any) => actor?.getActiveTokens(true, true).at(0);
	const rollers = getRollers(link, (actor) => Boolean(getToken(actor)));
	const tokens = rollers.map(getToken).filter(Boolean);
	if (rollers.length && !tokens.length) notify('noToken');

	return tokens;
}

/**
 * Creates the region on the token, since placement would leave it detached.
 */
async function attachEmanation(data: any, token: any) {
	if (game.paused && !game.user!.isGM) {
		ui.notifications?.warn(_loc('GAME.PausedWarning'));
		return;
	}

	await (CONFIG.Region.documentClass as any).create(
		{ ...data, attachment: { token: token.id }, levels: [token.level] },
		{ parent: canvas.scene },
	);
}

function notify(key: string) {
	ui.notifications?.error(_loc(`A5E.enrichers.${key}`));
}

/**
 * Picks the token on this scene that an actor's emanation comes from.
 */
function pickOwnToken(owner: Creature): any {
	// Includes unlinked tokens, and only its own token for a token actor
	const tokens: any[] = (owner as any).getActiveTokens(false, true);
	const selected = tokens.find((token) => token.object?.controlled);

	if (selected) return selected;
	if (tokens.length > 1) return 'several';

	return tokens[0] ?? 'none';
}

// ----------------------------------------------
// Exports
// ----------------------------------------------

export { area };
