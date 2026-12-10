export function createInertProxy() {
	const inertFunction = () => inertProxy;
	const inertProxy = new Proxy(inertFunction, {
		get: (_target, key) => (key === Symbol.toPrimitive ? () => '' : inertProxy),
		set: () => true,
		apply: () => inertProxy,
		construct: () => inertProxy,
	});
	return inertProxy;
}
