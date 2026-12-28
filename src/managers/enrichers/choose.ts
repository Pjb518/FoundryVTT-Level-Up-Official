import type {
	EnricherDefinition,
	EnricherText,
	ParseResult,
} from '#managers/A5eEnricherManager.ts';

import { unescapeValue } from './syntax.ts';
import { createEnricherElement, getEnricherOwner, postEnricherMessage } from './utils.ts';

const choose: EnricherDefinition<ChooseArguments> = {
	name: 'choose',
	parse: parseChoose,

	getText({ label }) {
		return label ?? _loc('A5E.enrichers.chooseLabel');
	},

	async render({ options, label }) {
		const text = label ?? _loc('A5E.enrichers.chooseLabel');
		const span = createEnricherElement('choose', { options: JSON.stringify(options), label: text });

		span.dataset.tooltip = _loc('A5E.enrichers.chooseTooltip');
		span.innerHTML = `<i class="icon fa-solid fa-th-list"></i>${foundry.utils.escapeHTML(text)}`;

		return span;
	},

	click(link) {
		postChoice(link);
	},
};

// ----------------------------------------------
// Helpers
// ----------------------------------------------

/**
 * Reads `text[weight]|uuid:target[weight]|...`.
 */
function parseChoose({ parts, label }: EnricherText): ParseResult<ChooseArguments> {
	if (parts.length < 2) return { error: 'At least two options are needed.' };

	const options: ChooseOption[] = [];

	for (const part of parts) {
		const option = readOption(part.trim());
		if ('error' in option) return option;
		options.push(option.args);
	}

	return { args: { options, label } };
}

/**
 * Finds the option holding a number between 1 and the total weight.
 */
function pickOption(options: ChooseOption[], number: number): ChooseOption {
	let remaining = number;

	return options.find((option) => {
		remaining -= option.weight;
		return remaining <= 0;
	}) as ChooseOption;
}

function readOption(part: string): ParseResult<ChooseOption> {
	// Leaves brackets without a number as part of the text
	const match = part.match(/(?<!\\)\[\s*(-?\d+(?:\.\d+)?)\s*\]$/);
	const weight = match ? Number(match[1]) : 1;
	if (!Number.isInteger(weight) || weight < 1) return { error: `Invalid weight: ${match?.[1]}.` };

	const value = (match ? part.slice(0, match.index) : part).trim();
	if (!value) return { error: 'An option is empty.' };

	if (!/^uuid:/i.test(value)) return { args: { text: unescapeValue(value), weight } };

	const uuid = value.slice('uuid:'.length).trim();
	if (!/^[\w.-]+$/.test(uuid)) return { error: `Invalid uuid: ${uuid}.` };

	return { args: { uuid, weight } };
}

async function postChoice(link: HTMLElement) {
	const options: ChooseOption[] = JSON.parse(link.dataset.options ?? '[]');
	const total = options.reduce((sum, { weight }) => sum + weight, 0);
	const roll = await new Roll(`1d${total}`).evaluate();
	const { text, uuid } = pickOption(options, roll.total as number);

	// Leaves the uuid for chat to turn into a document link
	const result = uuid ? `@UUID[${uuid}]` : foundry.utils.escapeHTML(text as string);
	const heading = foundry.utils.escapeHTML(link.dataset.label ?? '');

	const { actor } = await getEnricherOwner(link);

	await postEnricherMessage(actor, {
		sound: CONFIG.sounds.dice,
		rolls: [roll],
		content: `<h3>${heading}</h3>${await roll.render()}<p>${result}</p>`,
	});
}

// ----------------------------------------------
// Types
// ----------------------------------------------

type ChooseOption = { weight: number } & (
	| { text: string; uuid?: never }
	| { uuid: string; text?: never }
);

interface ChooseArguments {
	options: ChooseOption[];
	label?: string;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------

export { choose };
