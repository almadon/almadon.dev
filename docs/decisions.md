# Decisions

Numbered, never reused. A reversed decision gets a new entry that supersedes the old one, and the old one stays.

## 1. Astro Starlight, not Zensical or Material for MkDocs

**2026-12-01.** **Chosen.** Starlight. **Why.** The maintainer wants to learn Astro, and Starlight renders CommonMark and GFM, which is what the source docs are written in. A test build with Zensical, which reads Python-Markdown, rendered GitHub alerts as plain quotes, merged lists and tables that follow a paragraph into it, and left Markdown inside `<details>` unrendered. Two settings fixed alerts and heading anchors, but the rest needed preprocessing. Zensical also cannot run MkDocs hooks or `gen-files`, and its 0.1 line is described as beta. **Cost.** A Node toolchain next to the maintainer's Python one, and a younger plugin ecosystem. Starlight does not rewrite relative `.md` links or understand GitHub alerts, so the sync does both (decision 3). **Rejected.** Material for MkDocs: it takes only critical and security fixes, and its changelog sets its end of life at 2027-05-05. **Revisit if** Starlight's plugins for the sidebar or link checking are abandoned.

## 2. The docs stay in their own repos, and a sync step gathers them

**2026-12-01.** **Chosen.** `scripts/sync-docs.mjs` clones each public repo from `projects.toml` and writes pages into a gitignored folder before every build. **Why.** One source of truth: a doc is edited where its code is, and a page here cannot drift from it. **Cost.** A build needs the network and every source repo to be reachable, and a change in a source repo shows up here only after a rebuild (decision 7). **Rejected.** Copying the docs into this repo, which drifts; git submodules, which pin a commit and need a bump to update; an Astro content loader, which is the more idiomatic Astro answer and was not tried because a plain script was quicker to test and reason about. **Revisit if** the maintainer wants to learn content loaders, which would replace the script, or if the number of projects makes cloning slow.

## 3. GitHub Markdown is converted at sync time, and the source repos are not changed

**2026-12-01.** **Chosen.** `scripts/lib/transform.mjs` parses each file, then edits the original text at positions the parser reports. It lifts the first `# Heading` into the title, rewrites links and images, converts alerts to asides, and swaps a diagram where decision 4 says so. Everything else stays byte for byte. **Why.** The source docs must keep reading well on GitHub, so the conversion belongs on this side. Editing by position leaves anything the script does not understand exactly as written. **Cost.** A conversion layer to maintain. It handles the constructs the current docs use (links, images, HTML `<img>` and `<a>`, alerts), not all of GitHub's. **Rejected.** Remark plugins inside Astro: not tried, because the script can stop the sync early on a broken link and can be tested without a build. **Revisit if** a source doc uses a construct the script mishandles, which the link check and the text comparison in [STATE.md](STATE.md) are meant to catch.

## 4. SVG diagrams are shown as Mermaid copies, with a checksum guard

**2026-12-01.** **Chosen.** Three SVG diagrams (Consigliere's layers and two-repos pictures, Novak's architecture) are replaced on the site by Mermaid files in `diagrams/`. **Why.** The SVGs choose light or dark from the operating system, so they ignore Starlight's toggle. Mermaid follows it. **Cost.** Two sources for each diagram. The guard records the SVG's checksum in `projects.toml` and the sync warns when it changes, but it only warns, so a stale copy can ship. Mermaid draws in the browser, so a diagram needs JavaScript. The colours are translucent versions of conformIT's palette, not the palette itself, and conformIT's visual style says Mermaid is for docs pages, which is where it is used. **Rejected.** Replacing the SVGs in the source repos with Mermaid: conformIT's visual-style standard prefers hand-written SVG there. An Astro component for the layers diagram: it would look better but cannot be used from a plain Markdown page. **Revisit if** the originals change often enough that the guard is noisy.

## 5. A project's overview page can replace its README

**2026-12-01.** **Chosen.** A `home` key in `projects.toml` names the page at a project's root. **Why.** Consigliere's README became a short summary, and its docs now have a fuller overview. The fallback to the README while the file is missing means the repo and this site can change in either order. **Cost.** A project has two front pages in the repo, the README and the overview, and they can disagree. **Rejected.** Always publishing the README: it would show the summary as the site's first page. **Revisit if** other projects want the same, which would make `home` a convention instead of a key.

## 6. A broken link stops the build, a stale diagram does not

**2026-12-01.** **Chosen.** The sync exits with an error when a source doc links to a missing file or out of its repo. The build fails on a broken internal link or `#anchor` through `starlight-links-validator`. A diagram whose original changed, and a sidebar entry that names an unpublished file, are warnings. **Why.** A broken link ships a broken page, and a failed deploy leaves the live site as it was. A stale diagram is wrong in a smaller way, and blocking every other update for it would cost more. **Cost.** One broken link in one repo stops updates for all of them until it is fixed. **Rejected.** Making each project's failure local: more code, and not needed with four projects. **Revisit if** a source repo's mistake blocks the site often.

## 7. GitHub Pages from Actions, rebuilt on a schedule

**2026-12-01.** **Chosen.** The workflow in `.github/workflows/deploy.yml` builds and deploys on a push, a manual run, a `repository_dispatch` event, and every six hours. **Why.** Pages needs no server and no deploy key, and the docs change in other repos, so something other than a push here has to rebuild. **Cost.** Changes can take up to six hours to appear, and no scheduled run has been seen yet (see [STATE.md](STATE.md)). Nothing sends the dispatch event. **Rejected.** Self-hosting on the fleet, as the other sites are deployed (a Forgejo workflow that copies files over SSH): it adds a host to keep running for a static site. **Revisit if** the lag matters, in which case the source repos should send the event.

## 8. Dependabot waits before proposing a release

**2026-12-01.** **Chosen.** npm: 7 days, 14 for a new major. Actions: 7 days. `.npmrc` sets `min-release-age=7`, so a local install also avoids brand-new releases. **Why.** conformIT's policy, and most bad releases are pulled within days. **Cost.** A fix that is not tagged as security waits a week. GitHub Actions cannot express a longer wait for majors, so the reviewer holds a new major of an action for another week by hand. The first version of the file had no cooldown, so it relied on Dependabot's own default of three days, which is shorter than conformIT asks for. **Rejected.** A 14-day wait on all Actions updates. **Revisit if** the review of majors is forgotten, or the setting is rejected by GitHub (check the repository's Dependabot page).

## 9. Which of conformIT's conditional documents are written

**2026-12-01.** **Chosen.** `architecture.md`, `security.md` and `credits.md` are written, short but real. `ownership.md` is not written. **Why.** conformIT's rule is that `ownership.md` applies when a project manages anything that is running. This one has no running service of its own: it builds static files and hands them to GitHub Pages, and the settings it relies on are listed in [deploying.md](deploying.md). **Cost.** The repository settings that matter (Pages, security features, branch rules) have no owner column, so [STATE.md](STATE.md) is the only place that says what is set. **Revisit if** the project starts to manage something with state, such as a self-hosted copy of the site.

## 10. Public repository, MIT licence

**2026-12-01.** **Chosen.** The repository is public under the MIT licence, the same terms as the projects it documents. **Why.** Nothing in it is private: the sources are public repos and the site is public. The licence was missing from the first commit, which the audit rightly failed. **Cost.** Anyone may reuse the sync script as it is, with no warranty. **Revisit if** the repo ever holds content that is not the maintainer's to license.

## 11. Changes reach `main` through a pull request

**2026-12-03.** **Chosen.** `main` requires a pull request and the `build` check, for administrators too, with no required approvals. Force pushes and deletion are off. **Why.** A change to `main` deploys, so it should have built first. **Cost.** A one-line doc fix now takes a branch and a pull request. A broken source repo fails `build`, which also blocks unrelated pull requests until it is fixed. **Rejected.** Requiring an approval: with one maintainer it could never be given on their own pull request. Leaving administrators exempt: the maintainer is the one who would skip it. Requiring branches to be up to date: more rebuilding for little gain here. **Revisit if** a second person works on the repo (then require a review), or if the rule blocks an urgent fix.

## 12. No releases or version numbers

**2026-12-05.** **Chosen.** The site cuts no releases and creates no tags. `CHANGELOG.md` is grouped by date. **Why.** conformIT makes releases optional where nobody installs by version, and this is a website: every merge to `main` deploys, and readers only ever get the current one. **Cost.** There is no named point to refer to or roll back to; a commit hash does that job. The `version` field in `package.json` means nothing. **Rejected.** Date-versioned releases: a step to remember that no reader would use. **Revisit if** someone else starts to reuse the sync script and needs to pin it.
