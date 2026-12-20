import { dieModifiers } from '#validation/checks/formulas/dieModifiers.mjs';
import { FormulaSyntaxError } from '#validation/checks/formulas/FormulaSyntaxError.mjs';
import { mathFunctionNames } from '#validation/checks/formulas/mathFunctionNames.mjs';

export function parseFormula(text) {
	let position = 0;

	const remainingText = () => text.slice(position);
	const skipWhitespace = () => {
		while (position < text.length && /\s/.test(text[position])) position += 1;
	};
	const peekCharacter = () => {
		skipWhitespace();
		return text[position];
	};
	const fail = (message) => {
		throw new FormulaSyntaxError(message);
	};
	const describePosition = () =>
		position >= text.length ? 'the end' : `"${text.slice(position, position + 10)}"`;
	const expectCharacter = (character, problem) => {
		if (peekCharacter() !== character) fail(`${problem} near ${describePosition()}`);
		position += 1;
	};

	function readNumber() {
		const numberMatch = remainingText().match(/^\d+(\.\d+)?|^\.\d+/);
		if (!numberMatch) return false;
		position += numberMatch[0].length;
		return true;
	}

	function readModifiers() {
		for (;;) {
			const modifierMatch = remainingText().match(/^([a-z]+)(?:[<>=]{1,2})?(\d+)?/i);
			if (!modifierMatch) return;
			if (!dieModifiers.has(modifierMatch[1].toLowerCase())) {
				fail(`unknown die modifier "${modifierMatch[1]}" near ${describePosition()}`);
			}
			position += modifierMatch[0].length;
		}
	}

	const startsDie = () => /^d(\d|%|[fc](?![a-z])|\()/i.test(remainingText());

	function readDieFaces() {
		position += 1;
		if (readNumber()) return readModifiers();
		if (/[%fc]/i.test(text[position] ?? '')) {
			position += 1;
			return readModifiers();
		}
		if (text[position] === '(') {
			position += 1;
			readExpression();
			expectCharacter(')', 'missing ")"');
			return readModifiers();
		}
		fail(`a die needs a number of faces near ${describePosition()}`);
	}

	function readFlavor() {
		if (peekCharacter() !== '[') return;
		const flavorEnd = text.indexOf(']', position);
		if (flavorEnd === -1) fail('unclosed "[" flavor text');
		position = flavorEnd + 1;
	}

	function readArguments(closingProblem) {
		if (peekCharacter() !== ')') {
			readExpression();
			while (peekCharacter() === ',') {
				position += 1;
				readExpression();
			}
		}
		expectCharacter(')', closingProblem);
	}

	function readFunctionCall(functionName) {
		position += functionName.length;
		if (!mathFunctionNames.has(functionName) || text[position] !== '(') {
			fail(`"${functionName}" is not a number, die or function`);
		}
		position += 1;
		readArguments(`missing ")" after ${functionName}(`);
		if (startsDie()) {
			fail(
				`a function can't set the number of dice; wrap it in parentheses, as in "(${functionName}(...))d6"`,
			);
		}
	}

	function readDicePool() {
		position += 1;
		readExpression();
		while (peekCharacter() === ',') {
			position += 1;
			readExpression();
		}
		expectCharacter('}', 'missing "}"');
		readModifiers();
	}

	function readPrimary() {
		const character = peekCharacter();
		if (character === undefined) fail('it ends where a value is expected');
		if (/[\d.]/.test(character)) {
			if (!readNumber()) fail(`unexpected "${character}"`);
			if (startsDie()) readDieFaces();
			return;
		}
		if (startsDie()) return readDieFaces();
		if (character === '(') {
			position += 1;
			readExpression();
			expectCharacter(')', 'missing ")"');
			if (startsDie()) readDieFaces();
			return;
		}
		if (character === '{') return readDicePool();
		const functionName = remainingText().match(/^[a-z_]\w*/i)?.[0];
		if (functionName) return readFunctionCall(functionName);
		fail(`unexpected "${character}"`);
	}

	function readSignedTerm() {
		while (peekCharacter() === '+' || peekCharacter() === '-') position += 1;
		readPrimary();
		readFlavor();
	}

	function readExpression() {
		readSignedTerm();
		for (;;) {
			skipWhitespace();
			const operator = remainingText().match(/^(\*\*|[-+*/%])/)?.[0];
			if (!operator) return;
			position += operator.length;
			readSignedTerm();
		}
	}

	readExpression();
	skipWhitespace();
	if (position < text.length) {
		if (text[position] === ')') fail('there is an extra ")"');
		fail(`unexpected ${describePosition()}`);
	}
}
