/**
 * Builds the region of an area at the cursor, for Actions and area enrichers.
 *
 * Returns null for an emanation without a token.
 */
function getAreaRegionData(
	area: any,
	{ name, actor, token, behaviors = [], origin, actionId = null }: AreaRegionSource,
) {
	const regionData = {
		name,
		behaviors,
		shapes: [] as any[],
		color: game.user.color.toString(),
		highlightMode: 'coverage',
		displayMeasurements: true,
		ownership: { [game.user.id]: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER },
		visibility: CONST.REGION_VISIBILITY.ALWAYS,
		flags: {
			a5e: {
				isAura: area?.isAura ?? false,
				actorId: actor?.id ?? '',
				origin: {
					actor: actor?.uuid ?? null,
					item: origin?.uuid ?? null,
					action: actionId,
				},
			},
		},
	};

	const { x, y } = canvas.mousePosition;
	const toPixels = (feet: number) => (feet / 5) * canvas.grid!.size;

	switch (area.shape) {
		case 'circle':
		case 'cylinder':
		case 'sphere':
			regionData.shapes = [{ type: 'circle', radius: toPixels(area.radius), x, y }];
			break;
		case 'cone':
			regionData.shapes = [{ type: 'cone', angle: 90, radius: toPixels(area.length), x, y }];
			break;
		case 'cube':
		case 'square': {
			const width = toPixels(area.width);
			regionData.shapes = [{ type: 'rectangle', width, height: width, x, y }];
			break;
		}
		case 'line':
		case 'wall': {
			const length = toPixels(area.length);
			const width = toPixels(area.width);
			regionData.shapes = [{ type: 'line', length, width, x, y }];
			break;
		}
		case 'emanation': {
			const tokenSource = token?._source;
			if (!tokenSource) return null;
			const base = {
				width: tokenSource.width,
				height: tokenSource.height,
				x: tokenSource.x,
				y: tokenSource.y,
				shape: tokenSource.shape,
				type: 'token',
			};
			regionData.shapes = [{ type: 'emanation', radius: toPixels(area.radius), base, x, y }];
			break;
		}
	}

	return regionData;
}

// ----------------------------------------------
// Types
// ----------------------------------------------

interface AreaRegionSource {
	name: string;
	actor: Creature | null;
	/** Holds the token an emanation surrounds. */
	token?: any;
	behaviors?: any[];
	/** Holds the item the area comes from. */
	origin?: { uuid: string | null } | null;
	actionId?: string | null;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------

export { getAreaRegionData };
