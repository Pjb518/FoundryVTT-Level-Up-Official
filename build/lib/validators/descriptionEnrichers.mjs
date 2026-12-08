// Keys whose string values (or nested strings, when the value is an object) are scanned.
const DESCRIPTION_KEYS = new Set([
	'description',
	'secretDescription',
	'unidentifiedDescription',
	'biography',
	'bio',
	'notes',
	'privateNotes',
	'content',
	'text',
]);

const KNOWN_ENRICHERS = new Set(['UUID', 'Compendium', 'Embed', 'prof']);

// Foundry core inline rolls plus the ones registered in src/managers/A5eEnricherManager.ts
const KNOWN_INLINE_COMMANDS = new Set([
	'r',
	'roll',
	'gmr',
	'gmroll',
	'br',
	'broll',
	'blindroll',
	'sr',
	'selfroll',
	'pr',
	'publicroll',
	'check',
	'save',
	'condition',
	'ref',
	'browser',
]);

// Top-level document types a compendium can hold.
const DOCUMENT_TYPES = new Set([
	'Actor',
	'Adventure',
	'Cards',
	'Item',
	'JournalEntry',
	'Macro',
	'Playlist',
	'RollTable',
	'Scene',
]);

// Embedded document type -> collection key on the parent document.
const EMBEDDED_COLLECTIONS = {
	Item: 'items',
	ActiveEffect: 'effects',
	JournalEntryPage: 'pages',
	TableResult: 'results',
};

const SYSTEM_ID = 'a5e';

// ---------------------------------------------------
// Helpers
// ---------------------------------------------------

function snippetAt(text, start, end) {
	const from = Math.max(0, start - 20);
	const to = Math.min(text.length, Math.max(end, start + 1) + 20);
	let snip = text.slice(from, to).replace(/\s+/g, ' ');
	if (from > 0) snip = `…${snip}`;
	if (to < text.length) snip = `${snip}…`;
	return snip.length > 200 ? `${snip.slice(0, 199)}…` : snip;
}

function findClosing(text, openIdx, open, close) {
	let depth = 0;
	for (let i = openIdx; i < text.length; i += 1) {
		const ch = text[i];
		if (ch === open) depth += 1;
		else if (ch === close) {
			depth -= 1;
			if (depth === 0) return i;
		}
	}
	return -1;
}

/** Yields [path, string] for every string under a description-like key. */
function* descriptionStrings(value, path = '', underDescription = false) {
	if (typeof value === 'string') {
		if (underDescription) yield [path, value];
		return;
	}
	if (Array.isArray(value)) {
		for (let i = 0; i < value.length; i += 1) {
			yield* descriptionStrings(value[i], `${path}[${i}]`, underDescription);
		}
		return;
	}
	if (value && typeof value === 'object') {
		for (const [key, child] of Object.entries(value)) {
			const childPath = path ? `${path}.${key}` : key;
			yield* descriptionStrings(child, childPath, underDescription || DESCRIPTION_KEYS.has(key));
		}
	}
}

// ---------------------------------------------------
// UUID resolution
// ---------------------------------------------------

export function checkUuid(rawUuid, ctx) {
	const out = [];
	const uuid = rawUuid.split('#')[0].trim();

	if (!uuid) {
		out.push({ severity: 'error', rule: 'uuid-empty', message: 'Empty uuid.' });
		return out;
	}

	const parts = uuid.split('.');

	if (parts[0] !== 'Compendium') {
		out.push({
			severity: 'error',
			rule: 'uuid-world-document',
			message: `Link targets a world document (${uuid}); pack content must link to compendium documents.`,
		});
		return out;
	}

	const [, scope, packName, ...rest] = parts;

	if (!scope || !packName || rest.length === 0) {
		out.push({ severity: 'error', rule: 'uuid-malformed', message: `Malformed uuid "${uuid}".` });
		return out;
	}

	if (scope !== SYSTEM_ID) {
		out.push({
			severity: 'warn',
			rule: 'uuid-external',
			message: `Link to external package "${scope}" (${packName}) cannot be verified.`,
		});
		return out;
	}

	const pack = ctx.packsByName.get(packName);
	if (!pack) {
		out.push({
			severity: 'error',
			rule: 'uuid-unknown-pack',
			message: `Pack "${SYSTEM_ID}.${packName}" is not defined in system.json.`,
		});
		return out;
	}

	let docId;
	const embedded = [];

	if (rest.length === 1) {
		[docId] = rest;
		out.push({
			severity: 'warn',
			rule: 'uuid-legacy-short-form',
			message: `Legacy short-form uuid without document type; use Compendium.${SYSTEM_ID}.${packName}.${pack.type}.${docId}.`,
		});
	} else {
		const [docType, id, ...tail] = rest;

		if (!DOCUMENT_TYPES.has(docType)) {
			out.push({
				severity: 'error',
				rule: 'uuid-malformed',
				message: `Unknown document type "${docType}" in uuid "${uuid}".`,
			});
			return out;
		}

		if (docType !== pack.type) {
			out.push({
				severity: 'error',
				rule: 'uuid-doctype-mismatch',
				message: `Document type "${docType}" does not match pack "${packName}" type "${pack.type}".`,
			});
			return out;
		}

		if (!id) {
			out.push({
				severity: 'error',
				rule: 'uuid-malformed',
				message: `Missing document id in uuid "${uuid}".`,
			});
			return out;
		}

		if (tail.length % 2 !== 0) {
			out.push({
				severity: 'error',
				rule: 'uuid-malformed',
				message: `Embedded part of uuid "${uuid}" must be <Type>.<id> pairs.`,
			});
			return out;
		}

		docId = id;
		for (let i = 0; i < tail.length; i += 2) embedded.push([tail[i], tail[i + 1]]);
	}

	const validIds = ctx.idsByDir.get(pack.dir) ?? new Set();
	if (!validIds.has(docId)) {
		const otherDir = ctx.dirById.get(docId);
		let message = `Id "${docId}" not found: no document in pack "${packName}" has it.`;
		if (otherDir)
			message = `Id "${docId}" is not in pack "${packName}"; that document is in "${otherDir}".`;
		else if (ctx.idsJsonByDir.get(pack.dir)?.has(docId)) {
			message = `Id "${docId}" is in ids.json for "${pack.dir}", but no document has it (stale entry).`;
		}
		out.push({ severity: 'error', rule: 'uuid-id-not-found', message });
		return out;
	}

	// Embedded documents: verify when the parent document is available.
	let parent = ctx.docsByDir.get(pack.dir)?.get(docId);
	for (const [embType, embId] of embedded) {
		if (!parent) break;
		const collection = EMBEDDED_COLLECTIONS[embType];
		if (!collection) {
			out.push({
				severity: 'error',
				rule: 'uuid-malformed',
				message: `Unknown embedded document type "${embType}" in uuid "${uuid}".`,
			});
			break;
		}
		const child = (parent[collection] ?? []).find((c) => c?._id === embId);
		if (!child) {
			out.push({
				severity: 'error',
				rule: 'uuid-embedded-not-found',
				message: `Embedded ${embType} "${embId}" not found in ${pack.type} "${docId}".`,
			});
			break;
		}
		parent = child;
	}

	if (!out.some((f) => f.severity === 'error')) out.target = { pack, doc: parent };
	return out;
}

// ---------------------------------------------------
// Enricher scanners
// ---------------------------------------------------

function scanAtEnrichers(text, ctx, report) {
	const re = /@([A-Za-z][A-Za-z0-9]*)\[/g;
	let match;

	while ((match = re.exec(text)) !== null) {
		const name = match[1];
		const start = match.index;
		const openIdx = start + match[0].length - 1;
		ctx.stats.enrichersChecked += 1;

		if (!KNOWN_ENRICHERS.has(name)) {
			const close = text.indexOf(']', openIdx);
			report(
				'error',
				'enricher-unknown',
				`Unknown enricher "@${name}".`,
				start,
				close === -1 ? openIdx : close + 1,
			);
			continue;
		}

		const closeIdx = findClosing(text, openIdx, '[', ']');
		if (closeIdx === -1) {
			report('error', 'enricher-unbalanced', `Unbalanced [] in @${name}.`, start, openIdx + 1);
			continue;
		}

		let end = closeIdx + 1;
		if (text[end] === '{') {
			const labelClose = findClosing(text, end, '{', '}');
			if (labelClose === -1) {
				report('error', 'enricher-unbalanced', `Unbalanced {} in @${name} label.`, start, end + 1);
				re.lastIndex = end + 1;
				continue;
			}
			end = labelClose + 1;
		}
		re.lastIndex = closeIdx + 1;

		const inner = text.slice(openIdx + 1, closeIdx);
		const at = (severity, rule, message) => report(severity, rule, message, start, end);

		switch (name) {
			case 'UUID': {
				if (/[[\]{}]/.test(inner) || /\s/.test(inner.trim())) {
					at('error', 'uuid-malformed', `Invalid characters in @UUID target "${inner}".`);
					break;
				}
				for (const f of checkUuid(inner, ctx)) at(f.severity, f.rule, f.message);
				break;
			}
			case 'Compendium': {
				at('warn', 'compendium-deprecated', '@Compendium is deprecated, use @UUID.');
				const target = inner.trim();
				if (!target) {
					at('error', 'uuid-empty', 'Empty @Compendium target.');
					break;
				}
				const [scope] = target.split('.');
				if (scope === SYSTEM_ID) {
					for (const f of checkUuid(`Compendium.${target}`, ctx)) {
						if (f.rule !== 'uuid-legacy-short-form') at(f.severity, f.rule, f.message);
					}
				} else {
					at('warn', 'uuid-external', `Link to external package "${scope}" cannot be verified.`);
				}
				break;
			}
			case 'Embed': {
				const [target, ...options] = inner.trim().split(/\s+/);
				for (const f of checkUuid(target ?? '', ctx)) at(f.severity, f.rule, f.message);
				const bad = options.filter((o) => !/^[A-Za-z][\w-]*=\S+$/.test(o));
				if (bad.length) {
					at(
						'error',
						'embed-options',
						`@Embed options must be key=value pairs: ${bad.join(', ')}.`,
					);
				}
				break;
			}
			case 'prof': {
				if (!inner.trim()) at('error', 'prof-empty', '@prof[] has no content.');
				break;
			}
			default:
				break;
		}
	}
}

function scanInlineCommands(text, ctx, report) {
	const re = /\[\[\/([A-Za-z]*)/g;
	let match;

	while ((match = re.exec(text)) !== null) {
		const name = match[1];
		const start = match.index;
		ctx.stats.enrichersChecked += 1;

		const close = text.indexOf(']]', start + 3);
		const nextOpen = text.indexOf('[[', start + 2);
		if (close === -1 || (nextOpen !== -1 && nextOpen < close && name !== 'browser')) {
			report(
				'error',
				'inline-unbalanced',
				`Unbalanced [[ ]] in [[/${name}.`,
				start,
				start + match[0].length,
			);
			continue;
		}

		if (!KNOWN_INLINE_COMMANDS.has(name.toLowerCase())) {
			report(
				'error',
				'inline-unknown-command',
				`Unknown inline command "[[/${name}".`,
				start,
				close + 2,
			);
		}
		re.lastIndex = close + 2;
	}
}

// ---------------------------------------------------
// Check
// ---------------------------------------------------

export default function descriptionEnrichers(doc, ctx) {
	const findings = [];

	for (const [path, text] of descriptionStrings(doc)) {
		if (!text.includes('@') && !text.includes('[[')) continue;

		const report = (severity, rule, message, start, end) => {
			findings.push({ severity, rule, path, message, snippet: snippetAt(text, start, end) });
		};

		scanAtEnrichers(text, ctx, report);
		scanInlineCommands(text, ctx, report);
	}

	return findings;
}
