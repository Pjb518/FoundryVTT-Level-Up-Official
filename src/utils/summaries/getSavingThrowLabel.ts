import type { Action } from "types/action";


export default function getSavingThrowLabel(action: Action) {
  if (foundry.utils.isEmpty(action)) return "";

  const prompts = action?.prompts;
  if (foundry.utils.isEmpty(prompts) || Object.keys(prompts).length > 1)
    return null;

  const savingThrowLabel = Object.values(prompts ?? {})
    .reduce((acc, prompt) => {
      if (prompt.type !== "savingThrow") return acc;

      // @ts-expect-error
      const onSave = prompt.onSave;
      // @ts-expect-error
      const ability = prompt.ability;

      if (onSave)
        acc.push(`${_loc(CONFIG.A5E.abilities[ability])} (${onSave})`);
      else acc.push(`${_loc(CONFIG.A5E.abilities[ability])}`);

      return acc;
    }, [] as string[])
    .join(", ");

  return savingThrowLabel;
}
