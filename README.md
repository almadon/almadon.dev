# almadon.dev

Documentation for almadon projects, built with [Astro](https://docs.astro.build) and
[Starlight](https://starlight.astro.build). The docs stay in each project's own repo. This
repo decides which files to publish and how to arrange them.

## Run it

Needs Node 22.23.4 or later (CI uses the version in `.nvmrc`).

```bash
npm install
npm run dev       # sync from GitHub, then serve with live reload
npm run build     # sync, build into dist/, and check every internal link
npm run preview   # serve dist/
npm test          # tests for the Markdown conversion
```

To preview doc edits before pushing them, point a project at a checkout on disk. This
includes uncommitted changes:

```bash
npm run sync -- --local consigliere=../consigliere/consigliere
```

```bash
npx astro dev
```

Use `npx astro dev` here, because `npm run dev` syncs from GitHub again first. The sync does
not watch your checkout, so run it again after each edit.

## How it fits together

```
projects.toml  ─┐
repo Markdown  ─┼─ scripts/sync-docs.mjs ─> src/content/docs/<project>/ ─> Starlight ─> dist/
diagrams/*.mmd ─┘                           src/generated/topics.json (sidebar)
```

| Path | What it is |
|---|---|
| `projects.toml` | Which repos and files are published, and the sidebar. **Start here.** |
| `scripts/sync-docs.mjs` | Fetches repos, writes pages and the sidebar |
| `scripts/lib/transform.mjs` | Converts one GitHub Markdown file into a Starlight page |
| `diagrams/` | Mermaid versions of SVG diagrams in the source repos |
| `src/content/docs/index.mdx` | The home page, the only page written here |
| `astro.config.mjs` | Starlight and its plugins |

Everything else under `src/content/docs/` is generated and gitignored. Do not edit it.

The sync changes only what has to change:

- The first `# Heading` becomes the page title.
- Links between published files become site links. Links to code, folders and other
  unpublished files point to GitHub. Images are copied into the site.
- `> [!WARNING]` and the other GitHub alerts become Starlight asides.
- A project's `home` page, if set, stands at its root in place of the README.
- Each page gets an **Edit page** link to its source file and the date of its last commit.

A link in a source doc that points nowhere stops the sync. A bad `#anchor` stops the build.
Either way the live site stays as it was.

## Add a project

Add a `[[project]]` block to `projects.toml` (the comments at the top explain each key), then
add a card to `src/content/docs/index.mdx`. The repo must be public.

## Diagrams

The source repos keep their hand-written SVGs. The site swaps in a Mermaid copy that follows
its light/dark toggle. When an original changes, the sync prints a warning with the new
checksum. Update the `.mmd` file, then the `sha256` in `projects.toml`.

## Deploying to GitHub Pages

`.github/workflows/deploy.yml` builds on pull requests, and builds and deploys on pushes to
`main`, every six hours, and on request. First-time setup:

1. Create the GitHub repo and push `main`.
2. In **Settings > Pages**, set the source to **GitHub Actions** and the custom domain to
   `almadon.dev`.
3. Verify the domain in the organization's Pages settings, so nobody else can claim it.
4. At your DNS provider, replace the current `A` records for `almadon.dev` with the ones in
   [GitHub's custom domain guide](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site).
   `.dev` only works over HTTPS, so turn on **Enforce HTTPS** once GitHub has issued the
   certificate.

GitHub turns off scheduled workflows in a public repo after 60 days without activity. For
updates as soon as docs change, a source repo can send a `repository_dispatch` event of type
`docs-updated` to this repo. That needs a token with write access to this repo, stored as a
secret in the source repo.
