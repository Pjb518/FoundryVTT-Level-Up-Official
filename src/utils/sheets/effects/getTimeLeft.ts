/** Words how long an effect has left, in rounds during a combat and normal time outside. */

/** Keeps hours and minutes for longer effects even in a combat, where rounds would be silly numbers. */
const ROUNDS_UP_TO = 600;

const UNITS = [
	['day', 86400],
	['hour', 3600],
	['minute', 60],
	['second', 1],
] as const;

/** Gets the seconds an effect has left, or Infinity when it has no duration. */
function getSecondsLeft(effect: any): number {
	if (!effect.isTemporary) return Number.POSITIVE_INFINITY;

	effect.updateDuration();
	const { secondsRemaining, remaining } = effect.duration;
	// Handles rounds and turns, which get no seconds when the world sets no length for them.
	const seconds = secondsRemaining ?? remaining * getRoundTime();

	return Number.isFinite(seconds) ? Math.max(0, seconds) : Number.POSITIVE_INFINITY;
}

/**
 * Gets the tag of a row and the tooltip saying exactly when the effect ends.
 *
 * The combat's round is null outside a combat.
 */
function getTimeLeft(effect: any, round: number | null, concentration = false): TimeLeft | null {
	const seconds = getSecondsLeft(effect);
	if (!Number.isFinite(seconds)) return null;

	const rounds = round !== null && seconds <= ROUNDS_UP_TO;
	const roundsLeft = Math.ceil(seconds / getRoundTime());
	const short = rounds ? count(roundsLeft, 'round') : getLongestUnit(seconds);

	const exact = rounds ? short : getAllUnits(seconds);
	const ends: string[] = [];
	if (rounds) ends.push(_loc('A5E.effectsPage.ends.inRound', { round: round + roundsLeft }));

	const { expiry } = effect.duration;
	if (expiry) ends.push(_loc(`A5E.effectsPage.ends.${expiry}`));
	if (concentration) ends.push(_loc('A5E.effectsPage.ends.concentration'));

	const tooltip = [_loc('A5E.effectsPage.ends.left', { time: exact })];
	if (ends.length) tooltip.push(_loc('A5E.effectsPage.ends.ends', { when: ends.join(', ') }));

	return { short, tooltip: tooltip.join(' ') };
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function getRoundTime(): number {
	return CONFIG.time.roundTime || 6;
}

function count(value: number, unit: string): string {
	return `${value} ${_loc(`A5E.durations.${unit}${value === 1 ? '' : 'Plural'}`)}`;
}

function getLongestUnit(seconds: number): string {
	const [unit, size] = UNITS.find(([, size]) => seconds >= size) ?? UNITS[3];

	return count(Math.floor(seconds / size), unit);
}

function getAllUnits(seconds: number): string {
	const parts: string[] = [];
	let rest = Math.floor(seconds);

	for (const [unit, size] of UNITS) {
		if (rest >= size) parts.push(count(Math.floor(rest / size), unit));
		rest %= size;
	}

	return parts.join(' ') || count(0, 'second');
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface TimeLeft {
	short: string;
	tooltip: string;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getSecondsLeft, getTimeLeft, type TimeLeft };
