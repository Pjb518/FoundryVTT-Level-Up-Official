/**
 * Decides what casting a spell spends, for both the activation and the sheet.
 *
 * Imports nothing, so these can run outside Foundry.
 */

/** Gets what a spell consumer spends unless the player picks something else. */
function getSpellPayment(consumer: SpellConsumer, state: PaymentState): SpellPayment {
	const { itemLevel, disabled, slotLevels, levelCosts } = state;
	const mode = consumer.mode || 'variable';
	// Treats 0 as unset, which is how unset values are saved.
	const baseLevel = consumer.spellLevel || itemLevel || 0;
	const consume = disabled ? 'noConsume' : getConsume(mode, baseLevel, state);

	const usable = slotLevels.filter((level) => level >= baseLevel);
	const level = consume === 'spellSlot' && usable.length ? Math.min(...usable) : baseLevel;

	return {
		consume,
		level,
		charges: mode === 'chargesOnly' ? (consumer.charges ?? 0) : consumer.charges || level,
		points:
			mode === 'pointsOnly'
				? (consumer.points ?? 0)
				: consumer.points || (levelCosts[itemLevel ?? 0] ?? 1),
	};
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function getConsume(mode: string, baseLevel: number, state: PaymentState): SpellPayment['consume'] {
	if (mode === 'chargesOnly') return 'artifactCharge';
	if (mode === 'pointsOnly') return 'spellPoint';
	if (mode === 'slotsOnly') return 'spellSlot';
	// Inventions have no current number, so there is nothing to spend.
	if (mode === 'inventionsOnly') return 'noConsume';

	if (state.charges > 0) return 'artifactCharge';
	if (state.points > 0) return 'spellPoint';
	// Stops a cantrip from spending the lowest slot.
	if (baseLevel > 0 && state.slotLevels.length) return 'spellSlot';
	return 'noConsume';
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface SpellConsumer {
	mode?: string;
	charges?: number;
	points?: number;
	spellLevel?: number;
}

interface PaymentState {
	itemLevel?: number | null;
	/** Says whether the spell's book has spell costs turned off. */
	disabled: boolean;
	/** Counts the artifact charges left. */
	charges: number;
	/** Counts the spell points left, without a psyknight's Exertion. */
	points: number;
	/** Lists the levels with a slot left. */
	slotLevels: number[];
	levelCosts: Record<number, number>;
}

interface SpellPayment {
	consume: 'artifactCharge' | 'spellPoint' | 'spellSlot' | 'noConsume';
	level: number;
	charges: number;
	points: number;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getSpellPayment, type SpellConsumer, type SpellPayment };
