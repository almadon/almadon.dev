// Turns one GitHub-flavoured Markdown file into a Starlight page.
// Pure functions only (no disk or network), so they are easy to test.
//
// Edits are spliced into the original text using positions from the parsed tree, so
// everything the script does not change stays exactly as it was written. Code blocks
// and inline code are never touched, because the parser does not see links in them.

import { posix } from 'node:path';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { SKIP, visit } from 'unist-util-visit';

const parser = unified().use(remarkParse).use(remarkGfm);

const IMAGE = /\.(svg|png|jpe?g|gif|webp|avif|ico)$/i;

// GitHub alert type -> [Starlight aside type, title when it differs from Starlight's own]
const ALERTS = {
	NOTE: ['note'],
	TIP: ['tip'],
	IMPORTANT: ['note', 'Important'],
	WARNING: ['caution', 'Warning'],
	CAUTION: ['danger', 'Caution'],
};

/** The site route for a source file: lowercase, with README.md standing for its folder. */
export function routeFor(slug, file) {
	const parts = file.replace(/\.md$/i, '').toLowerCase().split('/');
	if (['readme', 'index'].includes(parts.at(-1))) parts.pop();
	return [slug, ...parts].join('/');
}

/**
 * Where the generated Markdown goes, relative to src/content/docs. Folders that hold other
 * pages need `index.md`; for a plain page the file name gives the route.
 */
export function outputPathFor(slug, file) {
	const route = routeFor(slug, file);
	return /(^|\/)(readme|index)\.md$/i.test(file) ? `${route}/index.md` : `${route}.md`;
}

function plainText(node) {
	if (node.type === 'html') return '';
	if ('value' in node) return node.value;
	return (node.children ?? []).map(plainText).join('');
}

/**
 * Decide what a link should point to on the site.
 *
 * ctx.project    { repo, ref }
 * ctx.file       path of the file being converted, relative to its repo root
 * ctx.published  Map of "owner/repo" (lowercase) -> Map of file path -> route
 * ctx.kindOf     (path) => 'file' | 'dir' | undefined, for this repo
 * ctx.asset      (path) => URL; called for each image the site must serve itself
 * ctx.problem    (message) => void
 */
export function resolveLink(url, ctx, { image = false } = {}) {
	const { project, file } = ctx;
	const own = ctx.published.get(project.repo.toLowerCase());

	// A full GitHub URL to a file that is also published here stays on the site.
	const github = url.match(
		/^https:\/\/github\.com\/([^/]+\/[^/#?]+)\/(?:blob|tree)\/(?:main|HEAD)\/([^#?]+)(#.*)?$/i,
	);
	if (github) {
		const pages = ctx.published.get(github[1].toLowerCase());
		const path = github[2].replace(/\/$/, '');
		const route = pages?.get(path) ?? pages?.get(`${path}/README.md`);
		return route && !image ? `/${route}/${github[3] ?? ''}` : url;
	}

	if (/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(url)) return url;

	const [, rawPath, suffix = ''] = url.match(/^([^#?]*)(.*)$/);
	if (!rawPath) return url;
	let decoded = rawPath;
	try {
		decoded = decodeURI(rawPath);
	} catch {
		// Keep the path as written.
	}
	// As on GitHub, a leading slash means the repo root.
	const joined = decoded.startsWith('/')
		? decoded.slice(1)
		: posix.join(posix.dirname(file), decoded);
	const path = posix.normalize(joined || '.').replace(/\/$/, '');

	if (path === '..' || path.startsWith('../')) {
		ctx.problem(`link leaves the repo: ${url}`);
		return url;
	}

	if (!image) {
		const route = own.get(path) ?? own.get(posix.join(path, 'README.md'));
		if (route) return `/${route}/${suffix}`;
	}

	const kind = path === '.' ? 'dir' : ctx.kindOf(path);
	if (!kind) {
		ctx.problem(`link target does not exist: ${url}`);
		return url;
	}
	if (image && kind === 'file' && IMAGE.test(path)) return ctx.asset(path);

	// Code, licences, folders and unpublished docs are read on GitHub.
	const view = kind === 'dir' ? 'tree' : 'blob';
	const target = path === '.' ? '' : `/${encodeURI(path)}`;
	return `https://github.com/${project.repo}/${view}/${project.ref}${target}${suffix}`;
}

function rewriteHtml(html, ctx) {
	return html.replace(
		/(<(?:a|img|source)\b[^>]*?\s(href|src|srcset)=)(["'])(.*?)\3/gis,
		(_, start, attr, quote, url) =>
			start + quote + resolveLink(url, ctx, { image: attr.toLowerCase() !== 'href' }) + quote,
	);
}

/** The repo path a relative image URL points at. */
function repoPath(url, file) {
	if (/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(url)) return;
	const path = url.split(/[?#]/)[0];
	return posix.normalize(path.startsWith('/') ? path.slice(1) : posix.join(posix.dirname(file), path));
}

/**
 * If a top-level block is nothing but an image that has a Mermaid replacement, return the
 * replacement. Covers `![alt](x.svg)` and the HTML form `<p align="center"><img src="x.svg"></p>`.
 */
function diagramFor(node, source, ctx) {
	let url;
	if (node.type === 'paragraph' && node.children.length === 1 && node.children[0].type === 'image') {
		url = node.children[0].url;
	} else if (node.type === 'html') {
		const html = source.slice(node.position.start.offset, node.position.end.offset);
		url = html.match(/^\s*(?:<p\b[^>]*>\s*)?<img\b[^>]*?\ssrc=(["'])(.*?)\1[^>]*>\s*(?:<\/p>)?\s*$/i)?.[2];
	}
	const path = url && repoPath(url, ctx.file);
	return path ? ctx.diagram?.(path) : undefined;
}

/** Rewrite `> [!WARNING]` blocks as Starlight asides. */
function alertEdit(node, source) {
	const raw = source.slice(node.position.start.offset, node.position.end.offset);
	const marker = raw.match(/^>[ \t]*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*(\r?\n|$)/i);
	if (!marker) return;
	const [type, title] = ALERTS[marker[1].toUpperCase()];
	// Anything before ">" on the first line (list indentation) is repeated on every line.
	const indent = ' '.repeat(node.position.start.column - 1);
	const body = raw
		.slice(marker[0].length)
		.split('\n')
		.map((line) => indent + line.replace(/^[ \t]*> ?/, ''));
	return [
		{
			start: node.position.start.offset,
			end: node.position.start.offset + marker[0].length,
			text: `:::${type}${title ? `[${title}]` : ''}\n`,
		},
		{
			start: node.position.start.offset + marker[0].length,
			end: node.position.end.offset,
			text: `${body.join('\n')}\n${indent}:::`,
		},
	];
}

/**
 * Apply non-overlapping and nested edits. Link edits can sit inside an alert, so
 * alerts are converted in a second pass over the already rewritten text.
 */
function splice(source, edits) {
	let out = source;
	for (const edit of [...edits].sort((a, b) => b.start - a.start)) {
		out = out.slice(0, edit.start) + edit.text + out.slice(edit.end);
	}
	return out;
}

export function transform(markdown, ctx) {
	let source = markdown.replace(/\r\n/g, '\n').replace(/^---\n[\s\S]*?\n---\n/, '');
	let tree = parser.parse(source);
	let title;
	const edits = [];

	// Starlight prints the title itself, so lift the first H1 out of the body.
	const heading = tree.children.find((n) => n.type === 'heading' && n.depth === 1);
	if (heading) {
		title = plainText(heading).trim();
		edits.push({ start: heading.position.start.offset, end: heading.position.end.offset, text: '' });
	}

	const replaced = new Set();
	for (const node of tree.children) {
		const diagram = diagramFor(node, source, ctx);
		if (!diagram) continue;
		replaced.add(node);
		const { start, end } = node.position;
		edits.push({ start: start.offset, end: end.offset, text: `\`\`\`mermaid\n${diagram.trim()}\n\`\`\`` });
	}

	visit(tree, (node) => {
		if (replaced.has(node)) return SKIP;
		if (!node.position) return;
		const start = node.position.start.offset;
		const end = node.position.end.offset;
		if (heading && start >= heading.position.start.offset && end <= heading.position.end.offset) {
			return;
		}
		if (node.type === 'html') {
			const html = source.slice(start, end);
			const text = rewriteHtml(html, ctx);
			if (text !== html) edits.push({ start, end, text });
		}
		if (!['link', 'image', 'definition'].includes(node.type)) return;
		const url = resolveLink(node.url, ctx, { image: node.type === 'image' });
		if (url === node.url) return;
		// Replace only the destination. It follows the label, so search from the end:
		// this leaves nested constructs, such as an image inside a link, to their own edit.
		const raw = source.slice(start, end);
		const marker = node.type === 'definition' ? ']:' : '](';
		const from = raw.lastIndexOf(marker);
		const at = from === -1 ? -1 : raw.indexOf(node.url, from);
		if (at === -1) {
			if (!/^[a-z]+:/i.test(node.url)) ctx.problem(`could not rewrite link: ${node.url}`);
			return;
		}
		edits.push({ start: start + at, end: start + at + node.url.length, text: url });
	});
	source = splice(source, edits);

	tree = parser.parse(source);
	const alerts = [];
	visit(tree, 'blockquote', (node) => {
		alerts.push(...(alertEdit(node, source) ?? []));
	});
	source = splice(source, alerts);

	return { title, body: source.replace(/^\n+/, '') };
}
