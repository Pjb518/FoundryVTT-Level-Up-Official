import type { MustBeValidUuid } from 'fvtt-types/utils';
import * as R from 'remeda';

import FDoc = foundry.abstract.Document;

declare const __Unset: unique symbol;
type __UnsetDocument = FDoc.Any & { [__Unset]: true };
declare const AnyDocumentClass: FDoc.AnyConstructor;
declare abstract class InvalidUuid extends AnyDocumentClass {}

type FromUuidValidate<ConcreteDocument extends FDoc.Any, Uuid extends string> = string extends Uuid
	? string
	: MustBeValidUuid<Uuid, ConcreteDocument['documentName']>;

type FromUuid<Uuid extends string> = Uuid extends `${string}.${string}.${infer Rest}`
	? FromUuid<Rest>
	: Uuid extends `${infer DocumentType extends FDoc.Type}.${string}`
		? FDoc.StoredForName<DocumentType>
		: InvalidUuid;

async function fromUuids<
	ConcreteDocument extends FDoc.Any = __UnsetDocument,
	const Uuid extends string = string,
>(
	uuids: FromUuidValidate<ConcreteDocument, Uuid>[],
	options?: Parameters<typeof foundry.utils.fromUuid>[1],
): Promise<__UnsetDocument extends ConcreteDocument ? FromUuid<Uuid>[] : ConcreteDocument[]> {
	const resolveUuids = R.unique(uuids).flatMap(
		// @ts-expect-error
		(u) => foundry.utils.parseUuid(u, options)?.uuid ?? [],
	);

	const packEmbeddedLinks = resolveUuids.filter((u) => {
		// @ts-expect-error
		const parsed = foundry.utils.parseUuid(u, options);
		return (
			parsed?.collection instanceof foundry.documents.collections.CompendiumCollection &&
			parsed.embedded.length > 0
		);
	});

	const packEmbeddedDocs = (await Promise.all(packEmbeddedLinks.map((u) => fromUuid(u)))).filter(
		R.isTruthy,
	);

	const documentsAndIndexData = resolveUuids
		.filter((u) => !packEmbeddedLinks.includes(u))
		.map((u) => fromUuidSync(u))
		.filter(R.isTruthy);

	const worldDocsAndCacheHits = documentsAndIndexData.filter(
		(d): d is ConcreteDocument => d instanceof foundry.abstract.Document,
	);

	const indexEntries = documentsAndIndexData.filter(
		(d): d is ConcreteDocument => !(d instanceof foundry.abstract.Document),
	);

	const packs = R.unique(indexEntries.flatMap((e) => game.packs.get(e.pack ?? '') ?? []));
	const packDocs = (
		await Promise.all(
			packs.map(async (p) => {
				const ids = indexEntries.filter((e) => e.pack === p.metadata.id).map((e) => e._id);
				return p.getDocuments({ _id__in: ids });
			}),
		)
	).flat();

	// @ts-expect-error
	return R.sortBy([...packEmbeddedDocs, ...worldDocsAndCacheHits, ...packDocs], (d) =>
		// @ts-expect-error
		uuids.indexOf(d.uuid ?? ''),
	);
}

export { fromUuids };
