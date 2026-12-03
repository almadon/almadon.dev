# Security

This project's instance of the security posture. Reporting a vulnerability is a separate matter; see `SECURITY.md` if one exists.

## Trust boundaries

- **The source docs are data, and they become the site.** The sync reads Markdown from other repositories and publishes it. It runs none of their code, but Markdown can carry raw HTML, and Starlight passes it through. Anyone who can push to a listed repository can put HTML and script on `almadon.dev`. That is acceptable only because every listed repository is the maintainer's own. Do not add a repository whose pushes the maintainer does not control.
- **Nothing here is secret.** The repository is public, the sources are public, and the site is public. No credentials are stored or needed. The deploy to GitHub Pages uses GitHub's own short-lived token for the job.
- **Paths from a repository stay inside it.** The sync takes file names from `git ls-files`, skips symbolic links, and reports a link that leaves its repository. A page's output path is built from the lowercased repo path, which cannot contain `..`.
- **The workflow has least privilege.** The whole workflow has `contents: read`. Only the deploy job has `pages: write` and `id-token: write`, and it runs only on `main`. Pull requests build but never deploy.
- **Actions are pinned.** Each `uses:` is a full commit SHA with the version in a comment, and Dependabot proposes updates after a wait (decision 8).
- **Telemetry is off.** `ASTRO_TELEMETRY_DISABLED` is set in the workflow.

## Dependencies

The lockfile pins every npm package, `.npmrc` makes a local install wait seven days for a new release, and Dependabot waits seven days (fourteen for an npm major) before proposing one. Security updates skip the wait. Dependabot security updates are on in the repository settings, so a fix for a known vulnerability should arrive as a pull request without waiting for the weekly update. That has not happened yet, so it is untested here. `npm audit` reported no vulnerabilities on 2026-12-01.

## Known limits

- **Secret scanning and push protection are on**, as of 2026-12-01. They are a backstop, since nothing here holds a secret. GitHub's non-provider pattern scanning and validity checks are off.
- **`repository_dispatch` is open to anyone with a token that can write here.** None exists. If one is created for a source repository, scope it to this repository only, as a fine-grained token with the least access that works.
- **A merge to `main` deploys, and one person can do it alone.** `main` needs a pull request and a passing `build` check, administrators included, but no approving review. An administrator can still turn the protection off. The commit hook checks subjects only.
- **A page's content is not sanitized.** See the first trust boundary above. A content security policy cannot be set as a header on GitHub Pages, and none is set in the page.
- **The domain is not verified in the organization's Pages settings.** See [STATE.md](STATE.md).
- **VERIFY:** whether the Mermaid integration's default security level blocks scripts in diagram text.
