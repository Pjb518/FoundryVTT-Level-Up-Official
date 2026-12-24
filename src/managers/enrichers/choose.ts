// Parked until the choose enricher returns, so this file is not listed with the other enrichers.
//
// {
// 	// [[/choose label="Some label" argString]]
// 	pattern: /\[\[\/choose flavor=(?:"([^"]+)"|([^"\s]+))(.*)\]\]/gi,
// 	enricher: this.parseChooseInput.bind(this),
// },
// document.body.addEventListener('click', this.onChoose.bind(this));
//
// async parseChooseInput(
// 	_match: RegExpMatchArray,
// 	_options?: TextEditor.EnrichmentOptions,
// ): Promise<HTMLElement | null> {
// 	// eslint-disable-next-line no-useless-escape
// 	// const argRegex = /(\[(?<weight>\d+)\])?(?<type>uuid|text)=((?<value>[\d\w\-\.]+)|"(?<value>[\d\w\-\. ]+)")/gi;
// 	// const args = [...argString.matchAll(argRegex)];
//
// 	// return this.#enrichChoose(label, args, options);
// 	return document.createElement('span');
// }
//
// async #enrichChoose(
// 	label: string,
// 	args: RegExpExecArray[],
// 	// eslint-disable-next-line @typescript-eslint/no-unused-vars
// 	_options?: TextEditor.EnrichmentOptions,
// ): Promise<HTMLElement | null> {
// 	const results: string[] = [];
// 	const icons: string[] = [];
//
// 	// weighting
// 	for (const arg of args) {
// 		let value = '';
// 		if (arg.groups?.type === 'uuid') {
// 			value = `@UUID[${arg.groups?.value}]`;
// 			// eslint-disable-next-line no-await-in-loop
// 			const item = (await fromUuid(arg.groups?.value)) as Item.Implementation;
// 			icons.push(item?.img as string);
// 		} else {
// 			value = `${arg.groups?.value}`;
// 			icons.push('');
// 		}
// 		const weight = arg.groups?.weight ? Number.parseInt(arg.groups.weight, 10) : 1;
// 		for (let i = 0; i < weight; i += 1) {
// 			results.push(value);
// 		}
// 	}
//
// 	const span = document.createElement('span');
// 	span.classList.add('a5e-enricher');
// 	span.classList.add('a5e-enricher--choose');
// 	span.dataset.results = results.join('|');
// 	span.dataset.icons = icons.join('|');
// 	span.innerHTML = `<i class="icon fas fa-th-list"></i>${label}`;
// 	return span;
// }
//
// async onChoose(event: MouseEvent): Promise<void> {
// 	const target = (event.target as HTMLElement | null)?.closest(
// 		'.a5e-enricher--choose',
// 	) as HTMLElement | null;
//
// 	if (!target) return;
// 	event.stopPropagation();
//
// 	const { dataset } = target;
//
// 	const results = dataset.results?.split('|');
// 	// eslint-disable-next-line @typescript-eslint/no-unused-vars
// 	if (!results) return;
//
// 	const roll = new Roll(`1d${results.length}`);
// 	await roll.evaluate();
//
// 	const result = results[(roll.total as number) - 1];
//
// 	await roll.toMessage();
// 	const messageData = {
// 		author: game.user?.id,
// 		// speaker: ChatMessage.getSpeaker(),
// 		// sound: CONFIG.sounds.dice,
// 		content: `${result}`,
// 	};
//
// 	await ChatMessage.create(messageData);
// }
// }
