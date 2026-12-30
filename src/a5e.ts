import './scss/main.scss';
import canvasInit from './hooks/canvasInit.ts';
import canvasReady from './hooks/canvasReady.ts';
import createToken from './hooks/createToken.ts';
import getDocumentDirectoryContext from './hooks/getDocumentDirectoryContext.ts';
import init from './hooks/init.ts';
import preCreateChatMessage from './hooks/preCreateChatMessage.ts';
import preDeleteChatMessage from './hooks/preDeleteChatMessage.ts';
import ready from './hooks/ready.ts';
import { renderAbstractSideBarTab } from './hooks/renderAbstractSidebarTab.ts';
import renderApplication from './hooks/renderApplication.ts';
import renderChatMessageHTML from './hooks/renderChatMessageHTML.ts';
import { renderHeadsUpDisplayContainer } from './hooks/renderHeadsUpDisplayContainer.ts';
import renderSettings from './hooks/renderSettings.ts';
import renderTokenHUDA5E from './hooks/renderTokenHUDA5E.ts';
import setup from './hooks/setup.ts';
import updateActor from './hooks/updateActor.ts';
import { takeStance } from './utils/activeStance.ts';
import { spendLegendaryActions } from './utils/legendaryActions.ts';
import { markUsedAction } from './utils/spentMarks.ts';

Hooks.once('init', init);
Hooks.once('setup', setup);
Hooks.once('ready', ready);

Hooks.on('canvasInit', canvasInit);
Hooks.on('canvasReady', canvasReady);

Hooks.on('getActorContextOptions', (app, options) =>
	getDocumentDirectoryContext(app, options, 'Actor'),
);
Hooks.on('getItemContextOptions', (app, options) =>
	getDocumentDirectoryContext(app, options, 'Item'),
);
Hooks.on('getCompendiumContextOptions', (app, options) =>
	getDocumentDirectoryContext(app, options, 'Pack'),
);

Hooks.on('createToken', createToken);

Hooks.on('updateActor', updateActor);
Hooks.on('a5e.itemActivate', markUsedAction);
Hooks.on('a5e.itemActivate', spendLegendaryActions);
Hooks.on('a5e.itemActivate', (item, options) => void takeStance(item, options));

Hooks.on('renderAbstractSidebarTab', renderAbstractSideBarTab);
Hooks.on('renderApplicationV2', renderApplication);
Hooks.on('renderChatMessageHTML', renderChatMessageHTML);
Hooks.on('preCreateChatMessage', preCreateChatMessage);
Hooks.on('preDeleteChatMessage', preDeleteChatMessage);
Hooks.on('renderSettings', renderSettings);
Hooks.on('renderTokenHUDA5e', renderTokenHUDA5E);
Hooks.on('renderHeadsUpDisplayContainer', renderHeadsUpDisplayContainer);

// Dev server only: hot reload translations when lang/en.json changes.
if (import.meta.hot) {
	import.meta.hot.on('a5e:lang-update', async ({ path }: { path: string }) => {
		const response = await fetch(`/${path}`, { cache: 'no-store' });
		if (!response.ok) return;

		foundry.utils.mergeObject(game.i18n!.translations, await response.json());

		for (const app of foundry.applications.instances.values()) app.render();
		ui.notifications?.info('A5E | Translations reloaded.');
	});
}
