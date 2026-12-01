# Changelog

What changed and why, including reverts. Dates are absolute.

## 2026-12-01

- **Brought up to the conformIT standard.** Added the MIT `LICENSE`, this changelog, the state, decision, architecture, security and credits documents, a README in the standard's order with a diagram, a project-specific `AGENTS.md`, the commit hooks, and `min-release-age=7` in `.npmrc`. No change to how the site is built or what it shows.

- **Dependabot waits before proposing a release (decision 8).** Seven days, fourteen for a new npm major. A new major of an action waits seven days here, and the reviewer holds it another week.

- **A project's overview can replace its README (decision 5).** The `home` key in `projects.toml`. Consigliere uses it for `docs/overview.md`.

- **First version of the site (decisions 1 to 4, 6, 7).** Pages synced from Consigliere, its fleet template, Novak and conformIT; Starlight with a sidebar per project; three SVG diagrams shown as Mermaid; deployed to GitHub Pages at `almadon.dev`. The first Mermaid drafts misdrew two of the diagrams, which were corrected before the site was shared.
