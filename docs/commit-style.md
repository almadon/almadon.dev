# Commit style

Conventional Commits, as in conformIT's [commit-and-history.md](https://github.com/almadon/conformIT/blob/main/docs/commit-and-history.md). The `commit-msg` hook in `.githooks/` checks the subject. This page only adds the scopes this project uses.

| Scope | For |
|---|---|
| `sync` | `scripts/sync-docs.mjs` and the way repos are fetched and arranged |
| `transform` | `scripts/lib/transform.mjs`, the conversion of one file |
| `site` | `astro.config.mjs`, styles and the home page |
| `projects` | `projects.toml`: adding a project or changing the sidebar |
| `diagrams` | The Mermaid files and the SVG diagram in `docs/images/` |
| `deploy` | The workflow and anything about GitHub Pages |
| `deps` | Dependencies and the updater's settings |
| `security` | Anything that changes what the site trusts or exposes |

`security` and `deps` are on the list because `git log --grep` on them answers "what has touched the trust model" quickly. A change with no obvious scope needs none.
