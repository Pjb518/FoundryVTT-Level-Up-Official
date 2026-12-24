export function applyConfigPathOverrides(assignments, configPathOverrides) {
	const overrides = Object.entries(configPathOverrides).sort(
		([firstPath], [secondPath]) => secondPath.length - firstPath.length,
	);
	const keptAssignments = [];
	const skippedPaths = [];

	for (const assignment of assignments) {
		const joinedPath = assignment.path.join('.');
		const override = overrides.find(
			([overridePath]) => joinedPath === overridePath || joinedPath.startsWith(`${overridePath}.`),
		);

		if (!override) {
			keptAssignments.push(assignment);
			continue;
		}

		const [overridePath, replacementPath] = override;
		if (replacementPath === null) {
			skippedPaths.push(joinedPath);
			continue;
		}

		const remainingPath = joinedPath.slice(overridePath.length).split('.').filter(Boolean);
		keptAssignments.push({
			...assignment,
			path: [...replacementPath.split('.'), ...remainingPath],
		});
	}

	return { assignments: keptAssignments, skippedPaths };
}
