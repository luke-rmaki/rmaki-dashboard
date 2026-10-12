import assert from 'node:assert/strict';
import test from 'node:test';
import { find_css_token_violations } from './check-css-tokens.mjs';

test('accepts centralized variable references and agreed layout exemptions', () => {
	const source = `
		<style>
			.card {
				color: var(--color-text);
				padding: var(--space-4);
				width: 100%;
				min-height: 100vh;
				margin: 0;
			}
			@media (min-width: 48rem) { .card { width: auto; } }
		</style>
	`;

	assert.deepEqual(find_css_token_violations(source, 'Card.svelte'), []);
});

test('rejects raw component colors and fixed sizes', () => {
	const source = `.card { color: #fff; border: 1px solid var(--color-border); line-height: 1.5; }`;
	const violations = find_css_token_violations(source, 'card.css');

	assert.equal(violations.length, 3);
	assert.deepEqual(
		violations.map((violation) => violation.reason),
		['raw color', 'raw fixed size', 'raw line height']
	);
});

test('allows raw values only inside the token definition file', () => {
	const source = `:root { --color-text: #123456; --space-4: 1rem; }`;

	assert.deepEqual(find_css_token_violations(source, 'tokens.css'), []);
});
