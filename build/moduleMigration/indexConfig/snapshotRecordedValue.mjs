export function snapshotRecordedValue(value, pathsByProxy) {
	if (pathsByProxy.has(value)) return { configReference: pathsByProxy.get(value) };
	if (Array.isArray(value)) return value.map((item) => snapshotRecordedValue(item, pathsByProxy));
	if (value === null || typeof value !== 'object') return value;

	return Object.fromEntries(
		Object.entries(value).map(([key, child]) => [key, snapshotRecordedValue(child, pathsByProxy)]),
	);
}
