import { listDescriptionFields } from '#validation/checks/descriptions/listDescriptionFields.mjs';

export function* listDescriptionStrings(document) {
	for (const { path, text } of listDescriptionFields(document)) {
		yield [path, text];
	}
}
