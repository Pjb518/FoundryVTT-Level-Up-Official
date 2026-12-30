import type { EnricherDefinition } from '#managers/A5eEnricherManager.ts';

import { area } from './area.ts';
import { browser } from './browser.ts';
import { check } from './check.ts';
import { choose } from './choose.ts';
import { condition } from './condition.ts';
import { damage } from './damage.ts';
import { reference } from './reference.ts';
import { save } from './save.ts';

/** Lists every enricher, for the manager and pack validation. */
const enrichers: EnricherDefinition[] = [
	check,
	save,
	condition,
	reference,
	browser,
	choose,
	damage,
	area,
];

// ----------------------------------------------
// Exports
// ----------------------------------------------

export { enrichers };
