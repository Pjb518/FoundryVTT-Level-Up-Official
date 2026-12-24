# The old enricher syntax stays readable

Enrichers move from `[[/save ability=dex dc=15]]` to `@Save[dex|dc:15]{label}`, which is quicker to type. We convert our own packs and everything the system writes, but leave world data alone. The old form is still read, permanently: it is translated into the new form before anything else sees it, so only one function knows it exists.

## Considered options

- **Keep the old syntax.** Rejected: it is slow to type, and labels needed quoting rules that broke on apostrophes.
- **Migrate worlds and drop the old syntax.** Rejected: enrichers can sit in any text a user has written, including journals, chat messages and modules we can't reach. Rewriting that text risks damaging it, and any link we missed would stop working.

## Consequences

- The translation function looks like dead code from inside this repo, since no pack uses the old form. It must not be removed on that basis.
- New enrichers only support the new syntax.
- Pack validation reports the old form as an error, so it can't creep back in.
