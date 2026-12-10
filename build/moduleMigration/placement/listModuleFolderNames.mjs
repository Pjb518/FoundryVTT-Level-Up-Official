export function listModuleFolderNames(folderId, moduleFolders) {
	const folderNames = [];
	let currentFolder = moduleFolders.get(folderId);
	while (currentFolder && folderNames.length < 20) {
		folderNames.push(currentFolder.name);
		currentFolder = moduleFolders.get(currentFolder.folder);
	}
	return folderNames;
}
