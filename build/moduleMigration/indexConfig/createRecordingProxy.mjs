import { isPlainObject } from '#moduleMigration/shared/isPlainObject.mjs';
import { snapshotRecordedValue } from '#moduleMigration/indexConfig/snapshotRecordedValue.mjs';

export function createRecordingProxy(keyPath, recording) {
	const target = {};
	const proxy = new Proxy(target, {
		get(object, key) {
			if (typeof key === 'symbol' || key in object) return object[key];
			object[key] = createRecordingProxy([...keyPath, key], recording);
			return object[key];
		},
		set(object, key, value) {
			const valuePath = [...keyPath, key];
			recording.assignments.push({
				path: valuePath,
				value: snapshotRecordedValue(value, recording.pathsByProxy),
			});

			if (isPlainObject(value) && !recording.pathsByProxy.has(value)) {
				const childProxy = createRecordingProxy(valuePath, recording);
				Object.assign(recording.targetsByProxy.get(childProxy), value);
				object[key] = childProxy;
			} else {
				object[key] = value;
			}
			return true;
		},
	});

	recording.pathsByProxy.set(proxy, keyPath);
	recording.targetsByProxy.set(proxy, target);
	return proxy;
}
