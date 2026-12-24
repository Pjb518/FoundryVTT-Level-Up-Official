import { RESOURCE_DATA_TYPES } from '#data/fields/ResourcesField.ts';

import { conditionResistanceRollModification, d20RollModification } from '../common.ts';
import { MappingField } from '../fields/MappingField.ts';
import { RecordField } from '../fields/RecordField.ts';
import {
	getAbilitiesBonusData,
	getAttackBonusData,
	getDamageBonusData,
	getExertionBonusData,
	getHealingBonusData,
	getHitDiceBonusData,
	getHitPointBonusData,
	getInitiativeBonusData,
	getMovementBonusData,
	getSensesBonusData,
	getSkillBonusData,
} from './Bonuses.ts';
import { spellBookSchema } from './SpellBook.ts';

const { fields } = foundry.data;

export const abilities = () => ({
	abilities: new MappingField(
		new fields.SchemaField({
			value: new fields.NumberField({ required: true, initial: 10, integer: true }),
			mod: new fields.NumberField({
				persisted: false,
				required: true,
				nullable: false,
				integer: true,
				initial: 0,
			}),
			check: new fields.SchemaField({
				mod: new fields.NumberField({
					persisted: false,
					required: true,
					nullable: false,
					initial: 0,
				}),
				// bonus: new fields.StringField({ required: true, initial: '' }),
				...d20RollModification(),
			}),
			save: new fields.SchemaField({
				proficient: new fields.BooleanField({ required: true, initial: false }),
				mod: new fields.NumberField({
					persisted: false,
					required: true,
					nullable: false,
					initial: 0,
				}),

				// bonus: new fields.StringField({ required: true, initial: '' }),
				...d20RollModification(),
			}),
		}),
		{
			required: true,
			nullable: false,
			initialKeys: Object.keys(CONFIG.A5E.abilities),
		},
	),
});

export const attributes = () => ({
	ac: new fields.SchemaField({
		baseFormula: new fields.StringField({ required: true, initial: '10 + @dex.mod' }),
		value: new fields.NumberField({ required: true, initial: 0, integer: true }),
	}),
	carryingCapacity: new fields.SchemaField({
		ability: new fields.StringField({ required: true, nullable: false, initial: 'str' }),
		scoreBonus: new fields.NumberField({ required: true, nullable: false, initial: 0 }),
		sizeSteps: new fields.NumberField({
			required: true,
			nullable: false,
			initial: 0,
			integer: true,
		}),
		multiplier: new fields.NumberField({ required: true, nullable: false, initial: 1, min: 0 }),
		bonus: new fields.NumberField({ required: true, nullable: false, initial: 0 }),
		bulkyBonus: new fields.NumberField({
			required: true,
			nullable: false,
			initial: 0,
			integer: true,
		}),
		override: new fields.NumberField({ required: true, nullable: true, initial: null }),
		value: new fields.NumberField({
			persisted: false,
			required: true,
			nullable: false,
			initial: 0,
		}),
	}),
	concentration: new fields.SchemaField({
		limit: new fields.NumberField({ required: true, nullable: false, initial: 1, integer: true }),
		sources: new fields.SetField(
			new fields.StringField({ required: true, nullable: false, initial: '' }),
			{ required: true, nullable: false },
		),
		proficient: new fields.BooleanField({ required: true, nullable: false, initial: false }),
		...d20RollModification(),
	}),
	death: new fields.SchemaField({
		proficient: new fields.BooleanField({ required: true, nullable: false, initial: true }),
		success: new fields.NumberField({
			required: true,
			nullable: false,
			initial: 0,
			integer: true,
		}),
		failure: new fields.NumberField({
			required: true,
			nullable: false,
			initial: 0,
			integer: true,
		}),
	}),
	hp: new fields.SchemaField({
		value: new fields.NumberField({
			required: true,
			initial: 10,
			nullable: false,
			integer: true,
		}),
		baseMax: new fields.NumberField({
			required: true,
			nullable: false,
			initial: 10,
			integer: true,
		}),
		temp: new fields.NumberField({
			required: true,
			nullable: false,
			initial: 0,
			integer: true,
		}),
		bonus: new fields.NumberField({
			required: true,
			nullable: false,
			initial: 0,
			integer: true,
		}),
		max: new fields.NumberField({
			persisted: false,
			required: true,
			nullable: false,
			initial: 0,
			integer: true,
		}),
	}),
	initiative: new fields.SchemaField({
		ability: new fields.StringField({ required: true, initial: 'dex' }),
		// TODO: Migration Upgrade - Remove this at a later date when migration is guaranteed
		// bonus: new fields.StringField({ required: true, initial: '' }),
		...d20RollModification(),
	}),
	maneuverDC: new fields.NumberField({
		required: true,
		nullable: false,
		persisted: false,
		initial: 0,
	}),
	movement: new fields.SchemaField({
		burrow: new fields.SchemaField({
			distance: new fields.NumberField({
				required: true,
				nullable: false,
				initial: 0,
				integer: true,
				min: 0,
			}),
			unit: new fields.StringField({ required: true, initial: 'feet' }),
		}),
		climb: new fields.SchemaField({
			distance: new fields.NumberField({
				required: true,
				nullable: false,
				initial: 0,
				integer: true,
				min: 0,
			}),
			unit: new fields.StringField({ required: true, initial: 'feet' }),
		}),
		fly: new fields.SchemaField({
			distance: new fields.NumberField({
				required: true,
				nullable: false,
				initial: 0,
				integer: true,
				min: 0,
			}),
			unit: new fields.StringField({ required: true, initial: 'feet' }),
		}),
		swim: new fields.SchemaField({
			distance: new fields.NumberField({
				required: true,
				nullable: false,
				initial: 0,
				integer: true,
				min: 0,
			}),
			unit: new fields.StringField({ required: true, initial: 'feet' }),
		}),
		walk: new fields.SchemaField({
			distance: new fields.NumberField({
				required: true,
				nullable: false,
				initial: 0,
				integer: true,
				min: 0,
			}),
			unit: new fields.StringField({ required: true, initial: 'feet' }),
		}),
		traits: new fields.SchemaField({
			hover: new fields.BooleanField({ required: true, initial: false }),
		}),
	}),
	senses: new fields.SchemaField({
		blindsight: new fields.SchemaField({
			distance: new fields.NumberField({
				required: true,
				nullable: false,
				initial: 0,
				integer: true,
				min: 0,
			}),
			unit: new fields.StringField({ required: true, initial: 'feet' }),
			otherwiseBlind: new fields.BooleanField({ required: true, initial: false }),
		}),
		darkvision: new fields.SchemaField({
			distance: new fields.NumberField({
				required: true,
				nullable: false,
				initial: 0,
				integer: true,
				min: 0,
			}),
			unit: new fields.StringField({ required: true, initial: 'feet' }),
		}),
		tremorsense: new fields.SchemaField({
			distance: new fields.NumberField({
				required: true,
				initial: 0,
				nullable: false,
				integer: true,
				min: 0,
			}),
			unit: new fields.StringField({ required: true, initial: 'feet' }),
		}),
		truesight: new fields.SchemaField({
			distance: new fields.NumberField({
				required: true,
				initial: 0,
				nullable: false,
				integer: true,
				min: 0,
			}),
			unit: new fields.StringField({ required: true, initial: 'feet' }),
		}),
	}),
	inspiration: new fields.BooleanField({ required: true, initial: false }),
	prof: new fields.NumberField({ persisted: false, required: true, nullable: false, initial: 1 }),
	corruption: new fields.NumberField({
		required: true,
		nullable: false,
		initial: 0,
		integer: true,
	}),
	fatigue: new fields.NumberField({
		required: true,
		nullable: false,
		initial: 0,
		integer: true,
	}),
	inebriated: new fields.NumberField({
		required: true,
		nullable: false,
		initial: 0,
		integer: true,
	}),
	strife: new fields.NumberField({
		required: true,
		nullable: false,
		initial: 0,
		integer: true,
	}),
	spellcasting: new fields.StringField({ required: true, initial: 'int' }),
});

export const hitDice = () =>
	new fields.SchemaField({
		current: new fields.NumberField({
			required: true,
			initial: 0,
			integer: true,
			min: 0,
		}),
		total: new fields.NumberField({
			required: true,
			initial: 0,
			integer: true,
			min: 0,
		}),
	});

export const bonuses = () => ({
	bonuses: new fields.SchemaField({
		abilities: new fields.TypedObjectField(new fields.SchemaField(getAbilitiesBonusData())),
		attacks: new fields.TypedObjectField(new fields.SchemaField(getAttackBonusData())),
		damage: new fields.TypedObjectField(new fields.SchemaField(getDamageBonusData())),
		exertion: new fields.TypedObjectField(new fields.SchemaField(getExertionBonusData())),
		healing: new fields.TypedObjectField(new fields.SchemaField(getHealingBonusData())),
		hitDice: new fields.TypedObjectField(new fields.SchemaField(getHitDiceBonusData())),
		hitPoint: new fields.TypedObjectField(new fields.SchemaField(getHitPointBonusData())),
		initiative: new fields.TypedObjectField(new fields.SchemaField(getInitiativeBonusData())),
		movement: new fields.TypedObjectField(new fields.SchemaField(getMovementBonusData())),
		senses: new fields.TypedObjectField(new fields.SchemaField(getSensesBonusData())),
		skills: new fields.TypedObjectField(new fields.SchemaField(getSkillBonusData())),
		maneuverDC: new fields.StringField({ initial: '' }),
		spellDC: new fields.StringField({ initial: '' }),
	}),
});

export const currency = () => ({
	currency: new fields.SchemaField({
		cp: new fields.NumberField({ required: true, initial: 0, integer: true }),
		sp: new fields.NumberField({ required: true, initial: 0, integer: true }),
		ep: new fields.NumberField({ required: true, nullable: false, initial: 0, integer: true }),
		gp: new fields.NumberField({ required: true, nullable: false, initial: 0, integer: true }),
		pp: new fields.NumberField({ required: true, nullable: false, initial: 0, integer: true }),
		cr: new fields.NumberField({ required: true, nullable: false, initial: 0, integer: true }),
	}),
});

export const details = () => ({
	bio: new fields.StringField({ required: true, initial: '' }),
	creatureTypes: new fields.ArrayField(new fields.StringField({ required: true, initial: '' }), {
		required: true,
		initial: [],
	}),
});

export const grants = () => ({
	grants: new RecordField(
		new fields.DocumentIdField({ required: true, initial: () => foundry.utils.randomID() }),
		new fields.ObjectField(),
	),
});

export const proficiencies = () => ({
	proficiencies: new fields.SchemaField({
		armor: new fields.ArrayField(new fields.StringField({ required: true, initial: '' }), {
			required: true,
			initial: [],
		}),
		languages: new fields.ArrayField(new fields.StringField({ required: true, initial: '' }), {
			required: true,
			initial: [],
		}),
		tools: new fields.ArrayField(new fields.StringField({ required: true, initial: '' }), {
			required: true,
			initial: [],
		}),
		traditions: new fields.ArrayField(
			new fields.StringField({ required: true, nullable: false, initial: '' }),
			{ required: true, nullable: false },
		),
		weapons: new fields.ArrayField(new fields.StringField({ required: true, initial: '' }), {
			required: true,
			initial: [],
		}),
	}),
});

export const resources = () => ({
	resources: new MappingField(new fields.TypedSchemaField(RESOURCE_DATA_TYPES), {
		required: true,
		nullable: false,
	}),
});

/** Used in system.rolls */
const attackData = () => ({
	incoming: new fields.SchemaField({
		...d20RollModification(),
	}),
	outgoing: new fields.SchemaField({
		...d20RollModification(),
	}),
});

export const rolls = () => ({
	attack: new fields.SchemaField(
		{
			meleeSpellAttack: new fields.SchemaField({
				...attackData(),
			}),
			meleeWeaponAttack: new fields.SchemaField({
				...attackData(),
			}),
			rangedSpellAttack: new fields.SchemaField({
				...attackData(),
			}),
			rangedWeaponAttack: new fields.SchemaField({
				...attackData(),
			}),
		},
		{ persisted: false },
	),
	death: new fields.SchemaField(
		{
			...d20RollModification(),
		},
		{ persisted: false },
	),
});

function initialSkillValue(key: string, initial: any) {
	initial.ability = CONFIG.A5E.skillDefaultAbilities[key] ?? 'int';
	return initial;
}

export const skills = () => ({
	skills: new MappingField(
		new fields.SchemaField({
			ability: new fields.StringField({ required: true, initial: '' }),
			proficient: new fields.NumberField({
				required: true,
				initial: 0,
				integer: true,
				min: 0,
				max: 2,
			}),
			specialties: new fields.ArrayField(new fields.StringField({ required: true, initial: '' }), {
				required: true,
				initial: [],
			}),
			bonuses: new fields.SchemaField({
				check: new fields.StringField({ required: true, initial: '' }),
				passive: new fields.NumberField({ required: true, initial: 0, integer: true }),
			}),
			mod: new fields.NumberField({
				persisted: false,
				required: true,
				nullable: false,
				initial: 0,
			}),
			deterministicBonus: new fields.NumberField({
				persisted: false,
				required: true,
				nullable: false,
				initial: 0,
			}),
			passive: new fields.NumberField({
				persisted: false,
				required: true,
				nullable: false,
				initial: 0,
			}),
			...d20RollModification(),
		}),
		{
			required: true,
			nullable: false,
			initialKeys: Object.keys(CONFIG.A5E.skills),
			initialValue: initialSkillValue,
		},
	),
});

export const spellBooks = () => ({
	spellBooks: new fields.TypedObjectField(new fields.SchemaField(spellBookSchema()), {
		required: true,
		nullable: false,
		validateKey: (key: string) => foundry.data.validators.isValidId(key),
		initial: () => {
			const _id = foundry.utils.randomID();
			return {
				[_id]: {
					...new fields.SchemaField(spellBookSchema()).getInitialValue(),
					_id,
					default: true,
				},
			};
		},
	}),
});

export const traits = () => ({
	traits: new fields.SchemaField({
		size: new fields.StringField({ required: true, initial: 'med' }),
		alignment: new fields.ArrayField(new fields.StringField({ required: true, initial: '' }), {
			required: true,
			initial: [],
		}),
		conditionImmunities: new fields.ArrayField(
			new fields.StringField({ required: true, initial: '' }),
			{ required: true, initial: [] },
		),
		conditionResistances: new fields.TypedObjectField(
			new fields.SchemaField({
				condition: new fields.StringField({ required: true, initial: '' }),
				custom: new fields.BooleanField({ required: true, initial: false }),
				...conditionResistanceRollModification(),
			}),
			{ required: true, initial: {} },
		),
		damageImmunities: new fields.ArrayField(
			new fields.StringField({ required: true, initial: '' }),
			{ required: true, initial: [] },
		),
		damageResistances: new fields.ArrayField(
			new fields.StringField({ required: true, initial: '' }),
			{ required: true, initial: [] },
		),
		damageVulnerabilities: new fields.ArrayField(
			new fields.StringField({ required: true, initial: '' }),
			{ required: true, initial: [] },
		),
	}),
});
