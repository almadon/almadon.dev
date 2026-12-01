# Architecture

How the pieces fit, and why each is where it is. The picture at the top of the [README](../README.md) shows the four layers; this is the reasoning behind them.

## The pipeline

A build runs four steps, and `npm run build` does the first three:

1. **Sync.** `scripts/sync-docs.mjs` reads `projects.toml`, fetches each repository, converts its Markdown and writes pages and a sidebar.
2. **Build.** Astro and Starlight turn the pages into static HTML, with search and a sidebar per project.
3. **Check.** `starlight-links-validator` fails the build on a broken internal link or `#anchor`.
4. **Publish.** The workflow uploads `dist/` and deploys it to GitHub Pages.

Why a sync step at all: Zensical and Starlight both read files from the project they live in, and the docs live in other repositories. A script that gathers them is the smallest thing that works, and the rest of the site is ordinary Starlight. Decision 2 has the alternatives.

## The sync

The script makes two passes over every project. The first lists each repository's files with `git ls-files`, which skips anything the repo ignores and, for a local checkout, includes uncommitted files. It matches them against `include` and `exclude`, and gives every published file a route: lowercase, with `README.md` standing for its folder. That map covers all projects before any page is written, so a link from one project to another can be rewritten too. A full GitHub URL such as `github.com/almadon/conformIT/blob/main/docs/security-posture.md` becomes a link to the site if that file is published.

The second pass converts and writes each page. Each page gets an `editUrl` that points at the source file on GitHub and a `lastUpdated` date taken from the last commit that touched it. Images the pages use are copied to `public/_repo/`, because the pages need absolute URLs for them.

The sidebar comes from the `nav` lists. A file that is published but in no group lands in "More", so a new document shows up where someone will see it. The result is written to `src/generated/topics.json`, which `astro.config.mjs` reads.

A `home` file takes the README's place as the project's root page. If the repository does not have that file yet, the README is used. The check happens against the repository's actual files, so the site and a source repo can change in either order.

## The conversion

`scripts/lib/transform.mjs` parses a file with `remark` to find links, images, HTML and alert blocks, then edits the original text at the positions the parser reports. It does not re-serialize the document. This means anything the script does not understand stays exactly as written, and code blocks and inline code are never touched, because the parser does not see links inside them. Decision 3 has the cost.

It does four things:

- **Title.** The first `# Heading` becomes the page title and is removed from the body, since Starlight prints the title itself.
- **Links.** A link to a published file becomes a site link, keeping its anchor. A link to anything else in the repository, such as code, a licence or a folder, becomes a GitHub link. A link to a file that does not exist, or that leaves the repository, is a problem the sync reports and stops on.
- **Images.** An image in the repository is copied and linked by its new path.
- **Alerts.** `> [!WARNING]` and the other GitHub alert types become Starlight asides.

It has no access to the disk or the network, which is why `tests/transform.test.mjs` needs no setup.

## Diagrams

Where `projects.toml` names a `diagrams` entry, a block that is nothing but that image, in Markdown or as an HTML `<img>`, is replaced by the Mermaid file's text in a code fence. `astro-mermaid` draws it in the browser and follows Starlight's light and dark toggle. The entry records a checksum of the SVG it was drawn from, and the sync warns when the SVG changes. The README graphic of this repo is an ordinary SVG in `docs/images/`, as conformIT's visual style asks.

## Where state lives

| State | Where |
|---|---|
| The site's pages | The source repos, in Git |
| What is published, and its order | `projects.toml` |
| Fetched repositories | `.cache/repos/`, gitignored, rebuilt by the sync |
| Generated pages, images and sidebar | `src/content/docs/<project>/`, `public/_repo/`, `src/generated/`, gitignored |
| Mermaid copies of diagrams | `diagrams/` |
| The published site | The `github-pages` environment, replaced on each deploy |

Nothing needs a database, a secret or a server.

## What this is deliberately not

Not an editor: pages are changed in their own repos. Not a versioned documentation site: it publishes the `ref` of each project and nothing older. Not a place for MDX components in the source docs, which GitHub would show as raw text.

## Replacing a part

| Part | Chosen because | Would justify replacing it |
|---|---|---|
| Starlight | Reads GitHub Markdown as written, with good defaults and search | Abandonment, or a need it cannot meet such as several languages with versions |
| The sync script | Small, testable, and the source repos stay plain | More projects than a script comfortably handles, or the wish to use Astro's content loaders |
| `starlight-sidebar-topics` | One sidebar per project with a switcher | A Starlight feature that replaces it |
| Mermaid for diagrams | Follows the theme toggle | A diagram it cannot draw well, in which case an SVG with its own light and dark styles is the fallback |
| GitHub Pages | Free, no server, deploys from Actions | A need for headers, redirects or access control that Pages cannot give |
