export function* listExertionConsumers(item, pathPrefix) {
	for (const [actionId, action] of Object.entries(item?.system?.actions ?? {})) {
		for (const [consumerId, consumer] of Object.entries(action?.consumers ?? {})) {
			if (consumer?.type !== 'resource' || consumer.resource !== 'exertion') continue;
			yield {
				action,
				actionId,
				consumer,
				path: `${pathPrefix}system.actions.${actionId}.consumers.${consumerId}.quantity`,
			};
		}
	}
}
