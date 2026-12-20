export function hasItemUsesConsumer(action) {
	return Object.values(action?.consumers ?? {}).some((consumer) => consumer?.type === 'itemUses');
}
