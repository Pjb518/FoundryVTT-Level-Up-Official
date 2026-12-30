/** Builds the commands that rows of several kinds share. */
import type { RowCommand } from './getRowFunctions.ts';

/** Takes a label already in words. */
function command(id: string, icon: string, label: string, run: () => unknown): RowCommand {
	return { id, icon: `fa-solid ${icon}`, label, run };
}

function shareCommand(run: () => unknown): RowCommand {
	return command('share', 'fa-share', _loc('A5E.rows.share'), run);
}

function configureCommand(run: () => unknown): RowCommand {
	return command('configure', 'fa-gear', _loc('A5E.buttons.tooltips.configure'), run);
}

function duplicateCommand(run: () => unknown): RowCommand {
	return command('duplicate', 'fa-clone', _loc('A5E.buttons.tooltips.duplicate'), run);
}

function deleteCommand(run: () => unknown): RowCommand {
	return command('delete', 'fa-trash', _loc('A5E.buttons.tooltips.delete'), run);
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { command, configureCommand, deleteCommand, duplicateCommand, shareCommand };
