# Deploying

The site is deployed by `.github/workflows/deploy.yml` to GitHub Pages. The workflow builds on pull requests, and builds and deploys on a push to `main`, on a manual run, on a schedule (every six hours) and on a `repository_dispatch` event of type `docs-updated`. The docs live in other repositories, so the schedule and the manual run are what bring in their changes.

## First-time setup

These are repository and organization settings, so they are not in the files.

1. Create the repository and push `main`.
2. In **Settings > Pages**, set the source to **GitHub Actions** and the custom domain to `almadon.dev`.
3. Verify the domain in the organization's Pages settings, so nobody else can claim it. GitHub gives a `TXT` record named `_github-pages-challenge-almadon.almadon.dev`; keep it in DNS afterwards.
4. At the DNS provider, point `almadon.dev` at GitHub Pages with four `A` records (and optionally the `AAAA` records) from [GitHub's custom domain guide](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site). Optionally add a `CNAME` from `www` to `almadon.github.io`.
5. Turn on **Enforce HTTPS** once GitHub has issued the certificate. `.dev` only works over HTTPS in browsers, but other clients do not know that.
6. Protect `main`: require a pull request (no approvals) and the `build` status check, include administrators, and leave force pushes and deletion off.

## Updating the site now

After changing docs in a source repository, run the **Deploy** workflow from the Actions tab, or:

```bash
gh workflow run deploy.yml --repo almadon/almadon.dev
```

## Instant updates

A source repository can ask for a rebuild by sending a `repository_dispatch` event of type `docs-updated` to this repository. That needs a token with write access here, stored as a secret in the source repository. None is set up (see [STATE.md](STATE.md)). GitHub also turns off scheduled workflows in a public repository after 60 days without activity, so a quiet repository needs an occasional commit or a manual run to keep the schedule alive.
