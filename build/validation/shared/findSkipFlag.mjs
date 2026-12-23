import { isDnd5ePack } from '#validation/shared/isDnd5ePack.mjs';

export const shouldSkipDnd5ePacks = true;
const shouldSkipActorPacks = true;

export function findSkipFlag(packFolder, packInfoByFolder) {
	if (shouldSkipDnd5ePacks && isDnd5ePack(packFolder)) return 'SKIP_DND5E';
	if (shouldSkipActorPacks && packInfoByFolder.get(packFolder)?.type === 'Actor') {
		return 'SKIP_ACTOR_PACKS';
	}
	return null;
}
