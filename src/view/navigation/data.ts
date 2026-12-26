import type { Component } from 'svelte';

export type Tab = {
	name: string;
	label?: string;
	icon?: string;
	component?: Component;
	footerComponent?: Component;
	display?: boolean;
	/** Shows as a number on the tab, hidden at 0. */
	count?: number;
	hasSubNavigation?: boolean;
};
