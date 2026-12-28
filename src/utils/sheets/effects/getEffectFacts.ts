/** Puts what an effect changes, triggers and brings into plain words. */

/** Maps stored change values to the config that holds their names. */
const NAMED_VALUES = [
	'damageTypes',
	'conditions',
	'creatureTypes',
	'languages',
	'weapons',
	'armor',
	'tools',
];

function getChangeFacts(effect: any): string[] {
	const changes: any[] = effect.system.getChanges?.() ?? effect.system.changes ?? [];

	return changes.filter((change) => change.key).map(describeChange);
}

function getTriggerFacts(effect: any): string[] {
	return (effect.system.triggers ?? []).map(({ event, whose, action }: any) => {
		const events = CONFIG.A5E.effectTriggerEvents as Record<string, string>;
		const what = CONFIG.A5E.effectTriggerActions[action.type]?.label;
		const detail = getTriggerDetail(action);

		let when = _loc(events[event] ?? event);
		if (event.startsWith('turn') && whose === 'source') {
			when = _loc('A5E.effectsPage.sourcesTurn', { event: when });
		}

		return `${when}: ${[_loc(what ?? action.type), detail && `(${detail})`].filter(Boolean).join(' ')}`;
	});
}

/** Names the conditions, effects and items that come with the effect. */
function getRiderFacts(effect: any): string[] {
	const riders = effect.system.riders;
	if (!riders) return [];

	const conditions = [...riders.conditions].map((id: string) => {
		const condition = game.a5e.ConditionManager.conditions.get(id);
		return condition ? _loc(condition.name) : id;
	});

	const documents = [...riders.effects, ...riders.items].map(
		(uuid: string) => (fromUuidSync(uuid, { strict: false }) as any)?.name ?? uuid,
	);

	return [...conditions, ...documents];
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------

/** Shows a key without a name as it is stored, with its mode and value. */
function describeChange({ key, type, value }: any): string {
	const known = (CONFIG.A5E.effectsKeyLocalizations as Record<string, string>)?.[key];
	if (!known) return `${key} ${type} ${formatStored(value)}`.trim();

	const name = _loc(known);

	if (type === 'conditional' && value && typeof value === 'object') {
		return _loc('A5E.effectsPage.changes.conditional', {
			name,
			operator: value.comparisonOperator ?? '==',
			compare: value.comparisonValue ?? '0',
			positive: value.positiveValue ?? '',
			negative: value.negativeValue ?? '',
		});
	}

	const text = formatValue(key, value);
	if (!text) return name;

	if (type === 'add' || type === 'subtract') {
		const negative = text.startsWith('-') !== (type === 'subtract');
		return `${name}: ${negative ? '−' : '+'}${text.replace(/^[+-]/, '')}`;
	}

	if (['multiply', 'override', 'upgrade', 'downgrade'].includes(type)) {
		return _loc(`A5E.effectsPage.changes.${type}`, { name, value: text });
	}

	return `${name}: ${text}`;
}

/** Gets the words for a change's value, or nothing when the name already says it all. */
function formatValue(key: string, value: any): string {
	if (key.endsWith('rollMode') || key.includes('.rollMode.')) {
		const mode = Object.entries(CONFIG.A5E.ROLL_MODE).find(([, v]) => v === Number(value))?.[0];
		if (mode) return _loc(`A5E.effectsPage.rollModes.${mode.toLowerCase()}`);
	}

	if (value === true || value === 'true') return '';
	if (value === false || value === 'false') return _loc('A5E.effectsPage.changes.no');
	if (Array.isArray(value)) return value.map(nameValue).join(', ');

	// Names a bonus or resistance object by its label or what it applies to.
	if (value && typeof value === 'object') {
		const { label, formula, condition } = value;
		if (condition) return nameValue(condition);

		return [label, formula].filter(Boolean).join(' ');
	}

	return nameValue(value);
}

function nameValue(value: unknown): string {
	const text = String(value ?? '');

	for (const map of NAMED_VALUES) {
		const name = (CONFIG.A5E as any)[map]?.[text];
		if (typeof name === 'string') return _loc(name);
	}

	return text;
}

function formatStored(value: unknown): string {
	return value && typeof value === 'object' ? JSON.stringify(value) : String(value ?? '');
}

function getTriggerDetail(action: any): string {
	const { type, formula, damageType, ability, dc, condition } = action;

	if (type === 'save') {
		const name = _loc((CONFIG.A5E.abilities as Record<string, string>)[ability] ?? ability);
		return dc ? _loc('A5E.effectsPage.saveDC', { ability: name, dc }) : name;
	}

	if (type === 'applyCondition') {
		const found = game.a5e.ConditionManager.conditions.get(condition);
		return found ? _loc(found.name) : condition;
	}

	if (type === 'damage') return [formula, damageType && nameValue(damageType)].join(' ').trim();
	if (type === 'healing' || type === 'tempHp') return formula;

	return '';
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getChangeFacts, getRiderFacts, getTriggerFacts };
