// Characters that dropping accents can't simplify, spelled out the way Foundry does.
const CHAR_MAP = {
	$: 'dollar',
	'%': 'percent',
	'&': 'and',
	'<': 'less',
	'>': 'greater',
	'|': 'or',
	'¢': 'cent',
	'£': 'pound',
	'¥': 'yen',
	'€': 'euro',
	'©': '(c)',
	'®': '(r)',
	'™': 'tm',
	Æ: 'AE',
	æ: 'ae',
	Œ: 'OE',
	œ: 'oe',
	ß: 'ss',
	ẞ: 'SS',
	Ø: 'O',
	ø: 'o',
	Ð: 'D',
	ð: 'd',
	Þ: 'TH',
	þ: 'th',
	Đ: 'DJ',
	đ: 'dj',
	Ł: 'L',
	ł: 'l',
	ı: 'i',
	'‘': "'",
	'’': "'",
	'“': '"',
	'”': '"',
	'…': '...',
};

const COMBINING_MARKS = /[̀-ͯ]/g;
const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&');

export default function slugify(
	text,
	{ replacement = '-', strict = false, lowercase = true } = {},
) {
	let slug = [...String(text ?? '')]
		.map((char) => CHAR_MAP[char] ?? char)
		.join('')
		.normalize('NFD')
		.replace(COMBINING_MARKS, '')
		.trim();
	if (lowercase) slug = slug.toLowerCase();

	const sep = escapeRegExp(replacement);
	slug = slug.replace(new RegExp(`[\\s${sep}]+`, 'g'), replacement);

	if (strict) slug = slug.replace(new RegExp(`[^a-zA-Z0-9${sep}]`, 'g'), '');
	return slug;
}
