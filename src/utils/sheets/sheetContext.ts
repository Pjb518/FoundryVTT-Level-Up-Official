import { createContext } from 'svelte';

const [getSheetActor, setSheetActor] = createContext<any>();
const [getSheetApp, setSheetApp] = createContext<any>();
const [getSheetIsLocked, setSheetIsLocked] = createContext<() => boolean>();
const [getIsCombatView, setIsCombatView] = createContext<() => boolean>();

// ----------------------------------------------
// Exports
// ----------------------------------------------
export {
	getIsCombatView,
	getSheetActor,
	getSheetApp,
	getSheetIsLocked,
	setIsCombatView,
	setSheetActor,
	setSheetApp,
	setSheetIsLocked,
};
