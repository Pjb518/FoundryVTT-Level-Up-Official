import path from 'node:path';

export function readPackInfoByFolder(systemJson) {
	return new Map(
		(systemJson.packs ?? []).map((pack) => {
			const folder = path.basename(pack.path).split('.')[0];
			return [folder, { name: pack.name, folder, type: pack.type }];
		}),
	);
}
