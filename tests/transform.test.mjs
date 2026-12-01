import assert from 'node:assert/strict';
import { test } from 'node:test';
import { outputPathFor, routeFor, transform } from '../scripts/lib/transform.mjs';

function convert(markdown, file = 'docs/page.md', extra = {}) {
	const problems = [];
	const published = new Map([
		['o/app', new Map(
			['README.md', 'docs/page.md', 'docs/STATE.md', 'roles/x/README.md'].map((f) => [f, routeFor('app', f)]),
		)],
		['o/other', new Map([['docs/guide.md', 'other/docs/guide']])],
	]);
	const files = { LICENSE: 'file', 'docs/img.svg': 'file', 'src': 'dir', 'src/a.py': 'file', 'roles/x': 'dir' };
	const result = transform(markdown, {
		project: { repo: 'o/app', ref: 'main' },
		file,
		published,
		kindOf: (path) => files[path],
		asset: (path) => `/_repo/app/${path}`,
		problem: (message) => problems.push(message),
		...extra,
	});
	return { ...result, problems };
}

test('routes are lowercase and README stands for its folder', () => {
	assert.equal(routeFor('app', 'README.md'), 'app');
	assert.equal(routeFor('app', 'docs/STATE.md'), 'app/docs/state');
	assert.equal(outputPathFor('app', 'roles/x/README.md'), 'app/roles/x/index.md');
	assert.equal(outputPathFor('app', 'docs/STATE.md'), 'app/docs/state.md');
});

test('the first H1 becomes the title, without Markdown syntax', () => {
	const { title, body } = convert('# The `tool` [guide](../README.md)\n\nText.\n');
	assert.equal(title, 'The tool guide');
	assert.equal(body, 'Text.\n');
});

test('links between published files become site routes, keeping anchors', () => {
	const { body, problems } = convert('[a](STATE.md#x) [b](../README.md) [c](../roles/x/)\n');
	assert.equal(body, '[a](/app/docs/state/#x) [b](/app/) [c](/app/roles/x/)\n');
	assert.deepEqual(problems, []);
});

test('links to unpublished files and folders go to GitHub', () => {
	const { body } = convert('[l](../LICENSE) [s](../src/) [p](../src/a.py#L3)\n');
	assert.equal(
		body,
		'[l](https://github.com/o/app/blob/main/LICENSE) [s](https://github.com/o/app/tree/main/src) [p](https://github.com/o/app/blob/main/src/a.py#L3)\n',
	);
});

test('GitHub URLs to another published project stay on the site', () => {
	const url = 'https://github.com/o/other/blob/main/docs/guide.md#part';
	assert.equal(convert(`[g](${url})\n`).body, '[g](/other/docs/guide/#part)\n');
	assert.equal(convert('[r](https://github.com/o/other)\n').body, '[r](https://github.com/o/other)\n');
});

test('missing targets and paths that leave the repo are reported', () => {
	assert.equal(convert('[a](nope.md)\n').problems.length, 1);
	assert.equal(convert('[a](../../elsewhere/x.md)\n').problems.length, 1);
});

test('code is left exactly as written', () => {
	const markdown = '`[a](STATE.md)`\n\n```md\n[a](STATE.md)\n> [!NOTE]\n> x\n```\n';
	assert.equal(convert(markdown).body, markdown);
});

test('images and reference links are rewritten, in Markdown and HTML', () => {
	const { body } = convert('[![i](img.svg)](STATE.md)\n\n<img src="img.svg">\n\n[r]: STATE.md\n');
	assert.equal(
		body,
		'[![i](/_repo/app/docs/img.svg)](/app/docs/state/)\n\n<img src="/_repo/app/docs/img.svg">\n\n[r]: /app/docs/state/\n',
	);
});

test('GitHub alerts become asides, including their links and lists', () => {
	const { body } = convert('> [!WARNING]\n> Read [this](STATE.md).\n>\n> - one\n\nAfter.\n');
	assert.equal(body, ':::caution[Warning]\nRead [this](/app/docs/state/).\n\n- one\n:::\n\nAfter.\n');
});

test('an alert nested in a list keeps its indentation', () => {
	const { body } = convert('- item\n\n  > [!NOTE]\n  > text\n');
	assert.equal(body, '- item\n\n  :::note\n  text\n  :::\n');
});

test('ordinary blockquotes are untouched', () => {
	assert.equal(convert('> **Status.** x\n').body, '> **Status.** x\n');
});

test('an image with a Mermaid replacement is swapped, in either form', () => {
	const diagram = (path) => (path === 'docs/img.svg' ? 'flowchart TB\n  a --> b\n' : undefined);
	const expected = '```mermaid\nflowchart TB\n  a --> b\n```\n';
	for (const markdown of ['![i](img.svg)\n', '<p align="center">\n  <img src="img.svg" alt="i">\n</p>\n']) {
		assert.equal(convert(markdown, 'docs/page.md', { diagram }).body, expected);
	}
});
