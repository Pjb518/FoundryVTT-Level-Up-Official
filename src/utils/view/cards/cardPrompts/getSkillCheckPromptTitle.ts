
export function getSkillCheckPromptTitle(prompt) {
  const { skills } = CONFIG.A5E;

  return _loc("A5E.skillLabels.checks.skillSpecific", {
    skill: skills[prompt.skill],
  });
}
