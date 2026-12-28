/** Orders what a container holds, and moves Objects in and out of containers. */
import { getStackWeight } from './getStackWeight.ts';

/** Gets the orders a container can be given, the first one following the page. */
function getContainerOrders(): ContainerOrder[] {
	const toOrder = (id: string, label: string, method: string, direction = 'ascending') => ({
		id,
		label: _loc(label),
		method,
		direction,
	});

	return [
		toOrder('page', 'A5E.rows.asThePage', 'none'),
		toOrder('name', 'A5E.listTools.nameAscending', 'alphabetical'),
		toOrder('nameDescending', 'A5E.listTools.nameDescending', 'alphabetical', 'descending'),
		toOrder('most', 'A5E.rows.mostFirst', 'quantity', 'descending'),
		toOrder('fewest', 'A5E.rows.fewestFirst', 'quantity'),
		toOrder('heaviest', 'A5E.rows.heaviestFirst', 'weight', 'descending'),
		toOrder('lightest', 'A5E.rows.lightestFirst', 'weight'),
	];
}

/** Gets the comparison of a container's own order, or nothing when it follows the page. */
function getContainerCompare(container: any) {
	const { containerSortMethod: method, containerSortDirection: direction } = container.system;

	const compare = {
		alphabetical: (a: any, b: any) => a.name.localeCompare(b.name),
		quantity: (a: any, b: any) => a.system.quantity - b.system.quantity,
		weight: (a: any, b: any) => getStackWeight(a) - getStackWeight(b),
	}[method as string];

	if (!compare) return undefined;

	const sign = direction === 'descending' ? -1 : 1;
	return (a: any, b: any): number => sign * compare(a, b) || a.sort - b.sort;
}

/** Takes an Object out of its container. */
async function takeOut(item: any) {
	await item.update({ 'system.containerId': '' });
}

/**
 * Finds where a dragged Object would land.
 *
 * On a container it goes in, on a group it comes out, and between Objects it moves in "my order".
 * Something dragged from elsewhere can only be aimed at a container, the drop itself does the rest.
 */
function aimDrop(event: DragEvent, actor: any, source: any): DropAim | null {
	const target = event.target as HTMLElement;
	const row = target.closest<HTMLElement>('li[data-row]');

	if (!row) {
		const group = target.closest<HTMLElement>('section') ?? (event.currentTarget as HTMLElement);
		return source?.system.containerId ? { kind: 'out', element: group } : null;
	}

	const item = actor.items.get(row.dataset.itemId);
	if (!item || item === source || (source && isInside(actor, item, source))) return null;

	const line = row.firstElementChild as HTMLElement;
	const { top, height } = line.getBoundingClientRect();
	const at = (event.clientY - top) / height;
	const container = getContainer(actor, item);
	const isContainer = item.system.objectType === 'container';

	// Leaves a container's edges for reordering, unless its contents are shown below it.
	const hasContentsShown = !!row.querySelector('[data-contents]');

	if (isContainer && (!source || (at > 0.25 && (at < 0.75 || hasContentsShown)))) {
		return source?.system.containerId === item.uuid
			? null
			: { kind: 'into', element: line, container: item };
	}

	if (!source) return container ? { kind: 'into', element: line, container } : null;

	const sameContainer = (source.system.containerId || '') === (container?.uuid ?? '');
	const sameList =
		sameContainer && (!!container || source.system.objectType === item.system.objectType);
	const isMyOrder =
		!target.closest('[data-sorted]') && !(container && getContainerCompare(container));

	if (isMyOrder && (sameList || container || source.system.containerId)) {
		return { kind: at > 0.5 ? 'after' : 'before', element: line, target: item, container };
	}

	if (sameList) return null;
	if (container) return { kind: 'into', element: line, container };

	return source.system.containerId
		? { kind: 'out', element: target.closest<HTMLElement>('section')! }
		: null;
}

/** Moves a dragged Object to where it was aimed, without changing its type or equipping it. */
async function applyDrop(actor: any, source: any, aim: DropAim) {
	if (aim.kind === 'out') return takeOut(source);

	const containerId: string = aim.container?.uuid ?? '';
	const update: Record<string, unknown> = { _id: source.id, 'system.containerId': containerId };

	const { EQUIPPED, CARRIED } = CONFIG.A5E.EQUIPPED_STATES;
	if (containerId && source.system.equippedState === EQUIPPED) {
		update['system.equippedState'] = CARRIED;
	}

	const updates = [update];

	if (aim.kind !== 'into') {
		const siblings = actor.itemTypes.object.filter(
			(other: any) => other !== source && (other.system.containerId || '') === containerId,
		);
		const sorted = foundry.utils.performIntegerSort(source, {
			target: aim.target,
			siblings,
			sortBefore: aim.kind === 'before',
		});

		for (const { target, update: change } of sorted as any[]) {
			if (target === source) Object.assign(update, change);
			else updates.push({ _id: target.id, ...change });
		}
	}

	await actor.updateEmbeddedDocuments('Item', updates);
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function getContainer(actor: any, item: any) {
	const uuid = item.system.containerId;
	return uuid ? actor.items.find((other: any) => other.uuid === uuid) : undefined;
}

function isInside(actor: any, item: any, container: any): boolean {
	const seen = new Set<any>();

	for (let at = getContainer(actor, item); at && !seen.has(at); at = getContainer(actor, at)) {
		if (at === container) return true;
		seen.add(at);
	}

	return false;
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface ContainerOrder {
	id: string;
	label: string;
	method: string;
	direction: string;
}

interface DropAim {
	kind: 'into' | 'out' | 'before' | 'after';
	/** Holds the element that shows where the Object would land. */
	element: HTMLElement;
	/** Holds the container it lands in, when not taken out. */
	container?: any;
	/** Holds the Object it lands beside. */
	target?: any;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export {
	aimDrop,
	applyDrop,
	type ContainerOrder,
	type DropAim,
	getContainerCompare,
	getContainerOrders,
	takeOut,
};
