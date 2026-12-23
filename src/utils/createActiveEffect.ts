import { ActionsManager } from '#managers/ActionsManager.ts';

type Options = {
	effectType?: 'onUse' | 'passive' | 'augmentation' | 'inactive';
	actionId?: string;
};

export async function createEffect(
	document: Actor.Implementation | Item.Implementation,
	{ effectType, actionId }: Options = {},
) {
	const action = document?.actions?.get(actionId) ?? {};

	const updateData = {
		name: _loc('A5E.effects.new'),
		img: document.documentName === 'Item' ? (action?.img ?? document.img) : 'icons/svg/aura.svg',
		origin: document.uuid,
	} as Record<string, unknown>;

	// Passive effects can only live on items; effects created on an actor are 'base'
	if (effectType === 'augmentation') updateData.type = 'augmentation';
	else updateData.type = document.documentName === 'Item' ? 'passive' : 'base';

	if (document.documentName === 'Item') {
		updateData.transfer = false;
		if (effectType === 'onUse') {
			if (!actionId) {
				ui.notifications.error(_loc('A5E.notifications.effects.noActionId'));
				return;
			}

			updateData.type = 'onUse';
			updateData.system = {
				endsWithConcentration: !!(action as any).duration?.concentration,
			};
		}
	}

	if (effectType === 'inactive') updateData.disabled = true;

	const documents = await document.createEmbeddedDocuments('ActiveEffect', [updateData]);
	documents.forEach((d) => d?.sheet?.render(true));

	// Create prompt on action for effect
	if (effectType === 'onUse') {
		if (!action) return;
		ActionsManager.addEffect(document, actionId, documents[0].id);
	}
}
