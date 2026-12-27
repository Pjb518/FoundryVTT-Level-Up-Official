/*
 * What the sheet shows a spell costs, and whether enough is left. Display only, it never pays.
 * Imports only the payment rules, so these can run outside Foundry.
 */
import { getSpellPayment, type SpellConsumer, type SpellPayment } from './spellPayment.ts';

/** Gets what casting spends as things stand, or null when it costs nothing. */
function getSpellCost(
	spell: CostedSpell,
	pools: SpellPools,
	book: BookCostConfig,
	levelCosts: Record<number, number>,
): SpellCost | null {
	const { consumer } = spell;
	if (!consumer || book.disableSpellConsumers) return null;

	const slotLevels = Object.keys(pools.slots)
		.map(Number)
		.filter((level) => pools.slots[level].max > 0 && pools.slots[level].current > 0);

	const payment = getSpellPayment(consumer, {
		itemLevel: spell.level,
		disabled: false,
		charges: pools.charges.current,
		points: pools.points.current,
		slotLevels,
		levelCosts,
	});

	const kind = getKind(consumer, payment, pools, book);

	if (kind === 'slot') {
		const { level } = payment;
		const { current = 0, max = 0 } = pools.slots[level] ?? {};
		const low = !slotLevels.some((other) => other >= level);

		return { kind, amount: 1, level, left: current, max, low };
	}

	if (!kind) return null;

	const amount = kind === 'points' ? payment.points : payment.charges;
	if (!amount) return null;

	// A psyknight's points are taken from Exertion.
	const pool = kind === 'charges' ? pools.charges : (pools.exertion ?? pools.points);

	return { kind, amount, level: payment.level, left: pool.current, low: pool.current < amount };
}

/** Gets the cost a book shows in a level's heading, where the rows then leave it out. */
function getUsualCost(
	level: number,
	book: BookCostConfig,
	levelCosts: Record<number, number>,
): UsualCost | null {
	if (book.disableSpellConsumers) return null;
	if (book.showSpellSlots) return { kind: 'slot' };
	if (!level) return null;
	if (book.showArtifactCharges) return { kind: 'charges', amount: level };
	if (book.showSpellPoints) return { kind: 'points', amount: levelCosts[level] };
	return null;
}

function isSameCost(cost: UsualCost, other: UsualCost | null): boolean {
	return cost.kind === other?.kind && cost.amount === other.amount;
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function getKind(
	consumer: SpellConsumer,
	payment: SpellPayment,
	pools: SpellPools,
	book: BookCostConfig,
): SpellCost['kind'] | null {
	if (payment.consume === 'spellSlot') return 'slot';
	if (payment.consume === 'spellPoint') return 'points';
	if (payment.consume === 'artifactCharge') return 'charges';

	// With every pool spent, the cost is still the book's, so the spell shows as too expensive.
	const variable = !consumer.mode || consumer.mode === 'variable';
	if (!variable || !payment.level) return null;
	if (book.showArtifactCharges) return 'charges';
	// The activation never picks Exertion by itself.
	if (book.showSpellPoints && !pools.exertion) return 'points';
	return book.showSpellSlots ? 'slot' : null;
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface Pool {
	current: number;
	max: number;
}

interface SpellPools {
	charges: Pool;
	points: Pool;
	slots: Record<number, Pool>;
	/** Set for a psyknight. */
	exertion: Pool | null;
}

interface BookCostConfig {
	disableSpellConsumers: boolean;
	showSpellSlots: boolean;
	showSpellPoints: boolean;
	showArtifactCharges: boolean;
}

interface CostedSpell {
	level: number;
	/** The spell consumer the activation selects by itself, or null. */
	consumer: SpellConsumer | null;
}

interface UsualCost {
	kind: 'slot' | 'points' | 'charges';
	amount?: number;
}

interface SpellCost extends UsualCost {
	amount: number;
	/** The level the cost is for, which for slots is the one that would be spent. */
	level: number;
	left: number;
	/** The slots the level has, only for slots. */
	max?: number;
	low: boolean;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export {
	getSpellCost,
	getUsualCost,
	isSameCost,
	type BookCostConfig,
	type SpellCost,
	type SpellPools,
	type UsualCost,
};
