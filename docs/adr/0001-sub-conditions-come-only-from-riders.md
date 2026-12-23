# Sub-conditions come only from riders

Effects could add conditions in two ways: a change (`flags.a5e.effects.statusConditions`) that only flagged a status, and riders, which create real condition effects. We remove the change and keep riders, so a condition always carries its own mechanics, respects condition immunity and leaves with the effect that brought it.

## Considered options

- **Keep both.** Rejected: the same sentence in the rules could be authored two ways with different results.
- **Allow riders on passive effects**, so they could replace the change there too. Rejected: riders are created and deleted with their effect, while passive effects arrive with items and are suppressed by item state. A passive effect that needs a status uses the core `statuses` list, which shows the status without the condition's changes.

## Consequences

- Disabling an effect no longer clears its conditions. Removing it does.
- Existing status changes, in packs and worlds, have to be migrated.
- A rule where one condition brings another that stays after it ends, such as unconscious bringing prone, is not a sub-condition. The system applies it when the first condition is gained, not as a rider.
