import fs from 'node:fs';
import path from 'node:path';

import { globSync } from 'glob';

import systemJSON from '../../public/system.json' with { type: 'json' };
import LevelDatabase from './LevelDB.mjs';
import parseJSONFiles from './parseJSONFiles.mjs';

export default class Pack {
	static #PACK_DEST = path.resolve(process.cwd(), 'public/packs');

	static #packsMetadata = systemJSON.packs;

	/**
	 * @param {string} dirName
	 * @param {Map<string, { text: string, json: any }>} files parsed files keyed by path
	 */
	constructor(dirName, files) {
		const metadata = Pack.#packsMetadata.find(
			(p) => path.basename(p.path).split('.')[0] === path.basename(dirName),
		);

		if (!metadata) throw Error(`[ERROR] - Pack ${dirName} isn't setup in system.json.`);

		/** @type {string} */
		this.systemId = metadata.system;
		/** @type {string} */
		this.packId = metadata.name;
		/** @type {string} */
		this.documentType = metadata.type;

		/** @type {string} */
		this.dirPath = dirName;
		/** @type {string} */
		this.dirName = path.basename(dirName);
		/** @type {Map<string, any>} */
		this.data = new Map([...files].map(([file, { json }]) => [file, json]));
		/** @type {Map<string, string>} */
		this.texts = new Map([...files].map(([file, { text }]) => [file, text]));
	}

	// Writes a file only when its cleaned content differs from the text read from disk
	cleanAndValidate() {
		for (const [file, source] of this.data) {
			this.#cleanDocument(source);

			const text = `${JSON.stringify(source, null, '\t')}\n`;
			if (text !== this.texts.get(file)) fs.writeFileSync(file, text, { encoding: 'utf-8' });
		}
	}

	#cleanDocument(source) {
		// Clean Flags
		if (!source.flags) source.flags = {};
		delete source.flags?.exportSource;
		delete source.flags?.importSource;

		Object.entries(source.flags).forEach(([flagId, flag]) => {
			if (!['core', 'a5e'].includes(flagId)) delete source.flags[flagId];

			if (Object.keys(flag).length === 0) delete source.flags[flagId];
		});

		// TODO: Make this more robust in the future
		if (this.documentType !== 'RollTable') source.folder = null;

		// Reset ownership data
		if (source.ownership) delete source.ownership;

		// Remove schemaVersion
		if (source.system?.schemaVersion) delete source.system.schemaVersion;

		// Update _stats data
		// const stats = {
		//   coreVersion: systemJSON.compatibility.minimum,
		//   systemId: systemJSON.id,
		//   systemVersion: systemJSON.version
		// };
		// source._stats = stats;

		// TODO: Update migration data

		// Recurse for sub documents
		if (Array.isArray(source?.effects)) source.effects.forEach((e) => this.#cleanDocument(e));
		if (Array.isArray(source?.items)) source.items.forEach((i) => this.#cleanDocument(i));
	}

	async saveAsPack() {
		if (!fs.lstatSync(Pack.#PACK_DEST, { throwIfNoEntry: false })?.isDirectory()) {
			fs.mkdirSync(Pack.#PACK_DEST);
		}

		const outDir = path.join(Pack.#PACK_DEST, this.dirName);
		if (fs.lstatSync(outDir, { throwIfNoEntry: false })?.isDirectory()) {
			fs.rmSync(outDir, { recursive: true });
		}

		this.cleanAndValidate();

		const db = new LevelDatabase(outDir, { packName: this.dirName });
		await db.createPack([...this.data.values()]);
		const count = this.data.size;

		console.log(`[INFO] - Pack "${this.packId}" with ${count} documents built successfully.`);

		return count;
	}

	saveAsJSON() {}

	// Parses all packs in one pass, so a broken file fails before any id is written
	static loadJSONFiles(dirPaths) {
		const globbed = dirPaths.map((dirPath) => [dirPath, globSync(`${dirPath}/**/*.json`)]);
		const parsed = parseJSONFiles(globbed.flatMap(([, files]) => files));

		return globbed.map(([dirPath, files]) => {
			const packFiles = files
				.map((file) => [file, parsed.get(file)])
				.filter(([, { json }]) => json);

			return new Pack(dirPath, new Map(packFiles));
		});
	}
}
