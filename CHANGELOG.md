# Changelog

What changed and why, including reverts. The site is not released or versioned: every merge to `main` deploys, so entries are grouped by date (decision 12). Dates are absolute. Each entry has a type of change, a linked commit and the reason, as in conformIT's [changelog standard](https://github.com/almadon/conformIT/blob/main/docs/changelog-and-versioning.md).

## 2026-12-29

- **Changed**: Consigliere's front page on the site is now its README, as for the other projects, instead of `docs/overview.md`, so the site and GitHub no longer show two separately edited pages. A README with no H1 takes the project's name as its title. The layers diagram was brought back in line with `layers.svg`. ([#9](https://github.com/almadon/almadon.dev/pull/9))

## 2026-12-05

- **Docs**: Added the changelog entries that were missing for the changes of 2026-12-01 and 2026-12-03, and recorded that the site has no releases or version numbers, since it deploys on merge. ([#3](https://github.com/almadon/almadon.dev/pull/3), decision 12)

## 2026-12-03

*Added on 2026-12-05 from the commit and pull request record.*

- **Changed**: Updated the `actions/setup-node` GitHub Action from 6.5.0 to 7.1.0 in the deploy workflow, a routine major update proposed by Dependabot and not a security fix. It was merged before the extra week that decision 8 asks for on a new major of an action. The deploy that followed succeeded. ([#1](https://github.com/almadon/almadon.dev/pull/1))

- **Security**: `main` now requires a pull request and a passing `build` check, administrators included, so a change has to build before it can deploy. This is a hardening; there is no advisory and no version affected. ([#2](https://github.com/almadon/almadon.dev/pull/2), decision 11)

## 2026-12-01

- **Security**: Turned on Dependabot security updates, secret scanning and push protection in the repository settings, at the maintainer's request, as a backstop. There is no advisory and no version affected. Added to this file on 2026-12-05 from the commit record. ([`23de139`](https://github.com/almadon/almadon.dev/commit/23de139))

- **Docs**: Brought the repository up to the conformIT standard after its first audit failed six checks: an MIT licence, this changelog, the state, decision, architecture, security and credits documents, a README in the standard's order with a diagram, a project-specific `AGENTS.md`, the commit hooks, and `min-release-age=7` in `.npmrc`. Nothing about how the site is built or what it shows changed. ([`e146624`](https://github.com/almadon/almadon.dev/commit/e146624))

- **Security**: Dependabot now waits before proposing a release, seven days for most updates and fourteen for a new npm major, as conformIT asks. The first settings had no cooldown, so they relied on Dependabot's default of three days. A new major of a GitHub Action waits seven days here and the reviewer holds it another week, because Actions cannot express a longer wait. No vulnerability is involved. ([`d4672c5`](https://github.com/almadon/almadon.dev/commit/d4672c5), decision 8)

- **Added**: A `home` key in `projects.toml` lets a project's overview page replace its README at the project's root, falling back to the README while the repo has no such file. Consigliere's README became a short summary, and this lets the site open on its fuller overview. ([`9f02ec4`](https://github.com/almadon/almadon.dev/commit/9f02ec4), decision 5)

- **Added**: The first version of the site: pages synced from Consigliere, its fleet template, Novak and conformIT, a Starlight sidebar per project, three SVG diagrams shown as Mermaid so they follow the light and dark toggle, and deployment to GitHub Pages at almadon.dev. The first Mermaid drafts misdrew two of the diagrams, which were corrected before the first push. ([`0adbeef`](https://github.com/almadon/almadon.dev/commit/0adbeef), decisions 1 to 4, 6 and 7)
