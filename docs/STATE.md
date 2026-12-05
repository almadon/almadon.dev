# State

What is true right now, including what does not work. This file has an expiry: delete it when it stops being edited, rather than let it become a misleading history. Last reviewed 2026-12-05.

## Works

- The site is live at [almadon.dev](https://almadon.dev) over HTTPS, with HTTPS enforced. It publishes 122 pages from four projects: Consigliere (with its fleet template nested inside it), Novak and conformIT.
- A push to `main` and a manual run of the **Deploy** workflow both deploy. Both were run on 2026-12-01 and succeeded. Scheduled runs on 2026-12-02 and 2026-12-03 succeeded too.
- `main` is protected as of 2026-12-03: a change needs a pull request and a passing `build` check, administrators included, and force pushes and deletion are off. Read back from GitHub's API; no push has been tried against it.
- A broken internal link or `#anchor` fails the build; this was tried on purpose with a broken anchor. A missing link target in a source doc fails the sync, which the tests cover but nothing has tried against a real source repo.
- Every piece of text in the source docs appears on the rendered pages (a scripted comparison on 2026-12-01 found none missing), and the diagrams draw in light and dark mode.
- `--local` previews a checkout on disk, including uncommitted edits.
- The `home` key makes a project's overview replace its README, and falls back to the README while the repo has no such file. Both states were built.

## Known gaps

- **The scheduled rebuild runs less often than asked.** The workflow asks for every six hours. The runs listed on 2026-12-05 were roughly twelve hours apart on 2026-12-04 and 2026-12-05, and further apart before that. The cause is not known. For a change that should appear soon, run the workflow by hand.
- **The domain is not verified in the organization's Pages settings.** The `TXT` record was not in DNS when last checked. The repository holds the custom domain, but verification is what stops someone else claiming it if Pages is ever turned off here.
- **Nobody else has to approve a change.** The pull request needs no approving review, because there is one maintainer.
- **Two secret-scanning extras are off.** Vulnerability alerts, Dependabot security updates, secret scanning and push protection were turned on at the maintainer's request on 2026-12-01 and read back as enabled. GitHub's scanning for non-provider patterns and its validity checks are still off. Nothing has yet been caught or fixed by these, so they are untested here.
- **No audit workflow, and not all of conformIT's workflow templates.** The audit workflow needs a private reporting repository and a token. CodeQL, zizmor and dependency review from `templates/.github/workflows/` are not adopted.
- **Three audit tools did not run locally.** `semgrep`, `osv-scanner` and `zizmor` were not on the PATH when the audit was run, so its static analysis, known-vulnerability and workflow-security checks did not run. `npm audit` reported no vulnerabilities. The audit's result on 2026-12-05 was 27 passes, 4 warnings and no failures: these three, and one because it cannot read classic branch protection (force pushes and deletion were confirmed off through GitHub's API on 2026-12-03).
- **No source repository asks for a rebuild.** The `repository_dispatch` trigger exists, but nothing sends it.
- **Accessibility is untested.** The site follows Starlight's defaults, which have not been assessed against conformIT's floor.

## Unverified

- Whether Mermaid diagrams draw correctly in Firefox and Safari. They were checked in the Claude app's built-in browser only.
- Whether the Mermaid integration's security level blocks scripts in diagram text. The diagram files are written here, so this matters only if a source repo ever supplies one. **VERIFY**
- The layout on a phone was looked at for one page.
- Whether `npm ci` ignores `min-release-age`, as conformIT's notes report. **VERIFY**

## What earlier notes got wrong

- Decision 8 says a new major of an action waits a further week by hand. The first one, `setup-node` 7, was merged on 2026-12-03, two days after it was proposed. Nothing enforces the hold.
- The first drafts of the Mermaid diagrams misdrew two of the three: Novak's console appeared to make tool calls, and Consigliere's platform layer lost the names of its services. They were found by looking at screenshots and corrected before the first push.
- The first Dependabot settings had no cooldown, although conformIT asks for one. Corrected the same day (decision 8).
- The README said the six-hour schedule keeps the site current. It has not been shown to, and the README now says so.
