import { DeletionConfirmationDialog } from '#view/dialogs/initializers/DeletionConfirmationDialog.svelte.ts';

/** Deletes a document, asking first unless the player turned that off. */
async function deleteWithConfirmation(document: any) {
	if (!game.settings.get('a5e', 'hideDeleteConfirmation')) {
		const dialog = new DeletionConfirmationDialog(document);
		await dialog.render(true);
		const answer: any = await (dialog as any).promise;

		if (!answer?.confirmDeletion) return;
		await game.settings.set('a5e', 'hideDeleteConfirmation', answer.hideDeleteConfirmation);
	}

	await document.delete();
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { deleteWithConfirmation };
