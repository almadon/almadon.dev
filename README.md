# almadon.dev

**The documentation site for almadon projects: pages synced from each project's own repository, built with Astro and Starlight.**

> **Status: in testing.** The site is live at [almadon.dev](https://almadon.dev). The sync has only run against the projects in `projects.toml`, and the scheduled rebuild runs less often than its six-hour setting (see [docs/STATE.md](docs/STATE.md)).
> This project comes with no warranty or guarantee of fitness for any purpose. Use it at your own risk.
>
> **LLM use.** Built and maintained with AI assistance (Claude Code). Design decisions and reviews are by a human; generated code is reviewed before it is merged. See [AGENTS.md](AGENTS.md).

<p align="center">
  <img src="docs/images/overview.svg" alt="Four layers: project repositories and the project list feed a sync step that fetches and converts their Markdown, Starlight builds the pages and checks every link, and GitHub Pages publishes the result at almadon.dev." width="860">
</p>

## What it does

A script reads `projects.toml`, fetches each listed repository from GitHub, and turns its Markdown files into Starlight pages: titles come from the first heading, links between files become site links, and GitHub's `> [!WARNING]` blocks become asides. Starlight then builds the site, and a link checker fails the build on a broken link or `#anchor`. The docs themselves stay in their own repos and are never copied by hand.

## Use cases

**Reach for it when** you have several repositories whose docs are plain Markdown that already reads well on GitHub, and you want one searchable site with a sidebar per project and an edit link back to each source file.

**Look elsewhere when** the docs need features the sync does not understand (MDX components in the source, versioned releases, several languages), or when one repository holds everything and Starlight alone is enough.

## Getting started

Needs Node 22.23.4 or later (CI uses the version in `.nvmrc`).

```bash
npm install
npm run dev       # sync from GitHub, then serve with live reload
npm run build     # sync, build into dist/, and check every internal link
npm run preview   # serve dist/
```

In a new clone, turn on the commit check once with `git config core.hooksPath .githooks`.

## Usage

To preview doc edits before pushing them, point a project at a checkout on disk. This includes uncommitted changes:

```bash
npm run sync -- --local consigliere=../consigliere/consigliere
npx astro dev
```

Run `npx astro dev` here, because `npm run dev` syncs from GitHub again first. The sync does not watch your checkout, so run it again after each edit.

To add a project, add a `[[project]]` block to `projects.toml` and a card to `src/content/docs/index.mdx`. The repository must be public. [Adding a project](docs/projects.md) goes through each key.

## Configuration

Everything about what is published lives in `projects.toml`; the comments at its top explain each key. The site's own settings (title, plugins, theme) are in `astro.config.mjs`. Nothing here is secret, and nothing needs an environment variable.

## How it works

The sync writes generated pages into `src/content/docs/<project>/`, copies the images they use into `public/_repo/`, and writes the sidebar to `src/generated/topics.json`, all gitignored. Where a source repo draws a diagram as SVG, the site shows a Mermaid copy kept in `diagrams/`, so it follows the light and dark toggle. [Architecture](docs/architecture.md) has the details and the reasons behind them.

## Documentation

| Read | For |
|---|---|
| [Where this got to](docs/STATE.md) | What works, what does not, and what is unverified |
| [Architecture](docs/architecture.md) | How the pieces fit, and what would justify replacing one |
| [Adding a project](docs/projects.md) | The keys in `projects.toml` |
| [Deploying](docs/deploying.md) | GitHub Pages, the domain and the workflow |
| [Decisions](docs/decisions.md) | Every significant choice, with its cost |
| [Security](docs/security.md) | What the site trusts and what it exposes |
| [Credits](docs/credits.md) | What it is built from, and the licences |
| [Commit style](docs/commit-style.md) | The scopes used in commit subjects |
| [Changelog](CHANGELOG.md) | What changed and why |

## Development

```bash
npm test                                       # the Markdown conversion
npm run build                                  # also checks every internal link
bash ../conformIT/scripts/conform.sh audit .   # the conformIT self-audit
```

The conversion is in `scripts/lib/transform.mjs` and has no disk or network access, so a test needs no setup. Changes follow the [conformIT](https://github.com/almadon/conformIT) engineering standard; conventions for people and agents are in [AGENTS.md](AGENTS.md).

## License

[MIT](LICENSE)
