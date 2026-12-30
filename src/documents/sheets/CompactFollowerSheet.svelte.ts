import FollowerView from '#view/sheets/character/compact/FollowerView.svelte';

import type { SheetDropContext } from './ActorSheet.svelte.ts';
import CharacterSheet from './CharacterSheet.svelte.ts';

/** Runs the Follower's one page sheet, in the window of an NPC's Compact view. */
class CompactFollowerSheet extends CharacterSheet {
	static override rootComponent = FollowerView;

	/** Sets whom the Follower follows. */
	override async _onDropActor(_event: DragEvent, actor: any) {
		if (!this.isEditable) return null;

		if (actor?.type !== 'character' || actor.pack) {
			ui.notifications.warn(game.i18n.localize('A5E.follower.onlyCharacters'));
			return null;
		}

		return this.actor.update({ 'system.follows': actor.uuid } as any);
	}

	/** Takes Follower Features only. */
	override async _onDropItem(
		event: DragEvent,
		item: Item.Implementation,
		data: Record<string, unknown>,
		context: SheetDropContext,
	) {
		const isOwn = item.parent?.uuid === this.actor.uuid;
		const isFeature =
			item.type === 'feature' && (item.system as any).featureType === 'followerFeature';

		if (!isOwn && !isFeature) {
			ui.notifications.warn(game.i18n.localize('A5E.follower.onlyFeatures'));
			return null;
		}

		return super._onDropItem(event, item, data, context);
	}
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { CompactFollowerSheet };
