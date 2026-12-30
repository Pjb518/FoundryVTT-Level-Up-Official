export default async function updateDocumentDataFromField(
	document: any,
	key: string,
	value: any,
): Promise<void> {
	await document.update({ [key]: value });
}
