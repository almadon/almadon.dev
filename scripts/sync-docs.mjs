// Collects the docs listed in projects.toml and writes them where Starlight reads them.
//
//   node scripts/sync-docs.mjs
//   node scripts/sync-docs.mjs --local consigliere=../consigliere/consigliere
//
// By default each repo is fetched from GitHub. --local <slug>=<path> reads a checkout on
// disk instead, including uncommitted edits, to preview docs before pushing them.
//
// Writes (all generated, all gitignored):
//   src/content/docs/<slug>/   pages
//   public/_repo/<slug>/       images the pages use (except those redrawn in Mermaid)
//   src/generated/topics.json  sidebar, read by astro.config.mjs

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readFileSync, rmSync, copyFileSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { parse } from 'smol-toml';
import { outputPathFor, routeFor, transform } from './lib/transform.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const contentDir = join(root, 'src/content/docs');
const assetDir = join(root, 'public/_repo');
const cacheDir = join(root, '.cache/repos');

const { values } = parseArgs({ options: { local: { type: 'string', multiple: true, default: [] } } });
const { project: projects } = parse(readFileSync(join(root, 'projects.toml'), 'utf8'));

const locals = new Map(
	values.local.map((entry) => {
		const [slug, ...path] = entry.split('=');
		if (!projects.some((p) => p.slug === slug) || path.length === 0) {
			throw new Error(`--local expects <slug>=<path> with a slug from projects.toml, got "${entry}"`);
		}
		return [slug, resolve(path.join('='))];
	}),
);

const git = (cwd, ...args) =>
	execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

function checkout(project) {
	if (locals.has(project.slug)) return locals.get(project.slug);
	const dir = join(cacheDir, project.repo.replace('/', '__'));
	if (!existsSync(join(dir, '.git'))) {
		mkdirSync(cacheDir, { recursive: true });
		// Full history without old file contents: needed for "last updated" dates.
		execFileSync(
			'git',
			['clone', '--quiet', '--filter=blob:none', '--no-checkout', `https://github.com/${project.repo}.git`, dir],
			{ stdio: 'inherit' },
		);
	}
	git(dir, 'fetch', '--quiet', 'origin', project.ref);
	git(dir, 'checkout', '--quiet', '--force', '--detach', 'FETCH_HEAD');
	return dir;
}

// First pass: find every file and its route, so links can cross projects.
const published = new Map();
const homes = new Map();
const sources = projects.map((project) => {
	const dir = checkout(project);
	const files = git(dir, 'ls-files', '-z', '--cached', '--others', '--exclude-standard')
		.split('\0')
		// Symlinks are skipped so a repo cannot publish a file from outside itself.
		.filter((f) => f && existsSync(join(dir, f)) && lstatSync(join(dir, f)).isFile());
	const matches = (globs, file) => globs.some((g) => posix.matchesGlob(file, g));
	// `home` takes the README's place at the project's root. Until the repo has that file,
	// the README stays, so this site and the repo can change in either order.
	const home = project.home && files.includes(project.home) ? project.home : 'README.md';
	const docs = files
		.filter((f) => matches(project.include, f) && !matches(project.exclude ?? [], f))
		.filter((f) => f !== 'README.md' || home === 'README.md')
		.sort();
	const routes = new Map(docs.map((f) => [f, f === home ? project.slug : routeFor(project.slug, f)]));
	homes.set(project.slug, home);
	published.set(project.repo.toLowerCase(), routes);

	const folders = new Set();
	for (const file of files) {
		for (let d = posix.dirname(file); d !== '.'; d = posix.dirname(d)) folders.add(d);
	}
	const known = new Set(files);
	const kindOf = (path) => (known.has(path) ? 'file' : folders.has(path) ? 'dir' : undefined);
	return { project, dir, docs, routes, kindOf };
});

// Parents come before children so that removing a parent folder cannot delete a child's pages.
for (const { project } of sources.filter((s) => !s.project.parent)) {
	rmSync(join(contentDir, project.slug), { recursive: true, force: true });
}
rmSync(assetDir, { recursive: true, force: true });

// A Mermaid copy of a diagram can fall behind its original, so each one records the
// checksum of the SVG it was drawn from.
function diagramLoader(project, dir) {
	return (path) => {
		const entry = project.diagrams?.[path];
		if (!entry) return;
		const hash = createHash('sha256').update(readFileSync(join(dir, path))).digest('hex');
		if (!hash.startsWith(entry.sha256)) {
			stale.add(`${project.slug}: ${path} changed since ${entry.mermaid} was drawn. Update the diagram, then set sha256 = "${hash.slice(0, 12)}".`);
		}
		used.add(`${project.slug}:${path}`);
		return readFileSync(join(root, entry.mermaid), 'utf8');
	};
}

const stale = new Set();
const used = new Set();
const problems = [];
const pages = new Map(); // slug -> Map(file -> { route, title })

for (const { project, dir, docs, routes, kindOf } of sources) {
	const written = new Map();
	pages.set(project.slug, written);

	for (const file of docs) {
		const { title, body } = transform(readFileSync(join(dir, file), 'utf8'), {
			project,
			file,
			published,
			kindOf,
			diagram: diagramLoader(project, dir),
			problem: (message) => problems.push(`${project.repo}/${file}: ${message}`),
			asset: (path) => {
				const target = join(assetDir, project.slug, path);
				mkdirSync(dirname(target), { recursive: true });
				copyFileSync(join(dir, path), target);
				return `/_repo/${project.slug}/${encodeURI(path)}`;
			},
		});
		// A README with no H1 (a banner image instead) is the project's front page: use the project's name.
		const pageTitle = title || (file === homes.get(project.slug) ? project.label : posix.basename(file, '.md'));
		const date = git(dir, 'log', '-1', '--format=%cI', '--', file).trim();
		const frontmatter = [
			'---',
			// JSON strings are valid YAML, which keeps quoting correct.
			`title: ${JSON.stringify(pageTitle)}`,
			`editUrl: ${JSON.stringify(`https://github.com/${project.repo}/edit/${project.ref}/${encodeURI(file)}`)}`,
			...(date ? [`lastUpdated: ${date}`] : []),
			'---',
		].join('\n');

		const out = join(
			contentDir,
			file === homes.get(project.slug) ? `${project.slug}/index.md` : outputPathFor(project.slug, file),
		);
		if (existsSync(out)) {
			problems.push(`${project.repo}/${file}: another file already produces the page ${routes.get(file)}`);
			continue;
		}
		mkdirSync(dirname(out), { recursive: true });
		writeFileSync(out, `${frontmatter}\n\n${body}`);
		written.set(file, { route: routes.get(file), title: pageTitle });
	}
}

function sidebarFor(project) {
	const remaining = new Map(pages.get(project.slug));
	const take = (entry) => {
		let { path, label } = typeof entry === 'string' ? { path: entry } : entry;
		if (path === '@home') path = homes.get(project.slug);
		const found = [...remaining.keys()].filter((file) => posix.matchesGlob(file, path));
		if (found.length === 0 && !path.includes('*') && !pages.get(project.slug).has(path)) {
			console.warn(`warning: ${project.slug}: nav lists ${path}, which is not published`);
		}
		return found.map((file) => {
			const page = remaining.get(file);
			remaining.delete(file);
			return { slug: page.route, label: label ?? page.title };
		});
	};

	const items = [];
	for (const group of project.nav ?? []) {
		const entries = group.pages.flatMap(take);
		if (entries.length === 0) continue;
		if (group.label) {
			items.push({ label: group.label, collapsed: group.collapsed ?? false, items: entries });
		} else {
			items.push(...entries);
		}
	}
	const rest = [...remaining.keys()].flatMap(take);
	if (rest.length > 0) items.push({ label: 'More', collapsed: false, items: rest });

	for (const child of projects.filter((p) => p.parent === project.slug)) {
		items.push({ label: child.label, collapsed: true, items: sidebarFor(child) });
	}
	return items;
}

const topics = projects
	.filter((p) => !p.parent)
	.map((p) => ({ id: p.slug, label: p.label, icon: p.icon, link: `/${p.slug}/`, items: sidebarFor(p) }));

mkdirSync(join(root, 'src/generated'), { recursive: true });
writeFileSync(join(root, 'src/generated/topics.json'), `${JSON.stringify(topics, null, '\t')}\n`);

for (const [slug, written] of pages) {
	console.log(`${slug}: ${written.size} pages${locals.has(slug) ? ` (local: ${locals.get(slug)})` : ''}`);
}
for (const { project } of sources) {
	for (const path of Object.keys(project.diagrams ?? {})) {
		if (!used.has(`${project.slug}:${path}`)) {
			stale.add(`${project.slug}: no page shows ${path} any more, so its Mermaid replacement is unused.`);
		}
	}
}
// A warning, not a failure: an outdated diagram should not block every other docs update.
for (const message of stale) console.warn(`${process.env.CI ? '::warning::' : 'warning: '}${message}`);

if (problems.length > 0) {
	console.error(`\n${problems.length} problem(s) in the source docs:\n  ${problems.join('\n  ')}`);
	process.exit(1);
}
