export default class DataProxy {
	constructor(data) {
		// oxlint-disable-next-line no-constructor-return -- Callers construct this to get the proxy
		return new Proxy(this, {
			get(target, prop, receiver) {
				if (prop in target) {
					return Reflect.get(target, prop, receiver);
				}
				return data[prop];
			},
		});
	}
}
