import fs from 'node:fs';

export function createEditedFiles() {
	const originalTexts = new Map();
	const currentTexts = new Map();

	const read = (filePath) => {
		if (!currentTexts.has(filePath)) {
			const text = fs.readFileSync(filePath, { encoding: 'utf-8' });
			originalTexts.set(filePath, text);
			currentTexts.set(filePath, text);
		}
		return currentTexts.get(filePath);
	};

	const write = (filePath, text) => {
		read(filePath);
		currentTexts.set(filePath, text);
	};

	const listChangedFiles = () =>
		[...currentTexts.keys()].filter(
			(filePath) => currentTexts.get(filePath) !== originalTexts.get(filePath),
		);

	const saveChangedFiles = () => {
		for (const filePath of listChangedFiles()) {
			fs.writeFileSync(filePath, currentTexts.get(filePath), { encoding: 'utf-8' });
		}
	};

	return { read, write, listChangedFiles, saveChangedFiles };
}
