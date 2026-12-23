# Deploying

The site is published to GitHub Pages by `.github/workflows/deploy.yml`.
It is off until you turn it on: until then each push to `main` shows a
skipped "Deploy" run and nothing is published.

When it is on, each push to `main` (or a run started by hand from the
Actions tab) does this, in the same container image as the checks:

1. Stops at once if the `FORBIDDEN_TERMS` secret is missing.
2. `npm ci`, then `npm run check`: every test, as in CI.
3. `npm run build:prod`: empties `_site`, builds without drafts, and fails if
   a published page still has a bracketed placeholder or the words
   "placeholder" or "lorem".
4. Uploads `_site` and deploys it with the official Pages actions.

If any step fails, nothing is published and the live site stays as it was.

## Before the first deploy

The production build fails while any placeholder in `PLACEHOLDERS.md` is on a
published page (today: the email address, the RAG Pipeline Inspector DOI and
the corrections policy text). Supply those first.

## One-time settings in GitHub

All under the repository's **Settings**.

1. **Pages → Build and deployment → Source: GitHub Actions.** (Already done.)
   Do not add a `.nojekyll` file or choose "Deploy from a branch".
2. **Secrets and variables → Actions → Secrets → New repository secret**:
   name `FORBIDDEN_TERMS`, value one private term per line (names of places
   or organisations that must never appear on the site). The checks in CI
   use it too; the deploy refuses to run without it.
3. **Environments → github-pages** (created by the first Pages deploy, or
   create it): under *Deployment branches and tags*, allow `main` only.
4. **To turn deploys on: Secrets and variables → Actions → Variables → New
   repository variable**: name `PAGES_DEPLOY`, value `on`. The next push to
   `main` deploys; or open **Actions → Deploy → Run workflow**.
5. Check the site at https://solasamuel.github.io/ and that **Pages** shows
   the deployment.

To turn deploys off again, delete the variable or set it to anything other
than `on`. To take the site down, use **Pages → Unpublish site**.

## Adding a custom domain later

1. **Verify the domain first** (prevents someone else claiming it): your
   account's **Settings → Pages → Add a domain**, then add the TXT record
   GitHub shows at your DNS provider and press *Verify*.
2. **DNS records** at your DNS provider:
   - For a subdomain such as `www.example.com`: a `CNAME` record pointing to
     `solasamuel.github.io`.
   - For the bare domain `example.com`: `A` records to `185.199.108.153`,
     `185.199.109.153`, `185.199.110.153` and `185.199.111.153`, and `AAAA`
     records to `2606:50c0:8000::153`, `2606:50c0:8001::153`,
     `2606:50c0:8002::153` and `2606:50c0:8003::153`.
   - Using both is best: the bare domain with `A`/`AAAA`, and `www` with a
     `CNAME`; GitHub redirects one to the other.
3. **Repository Settings → Pages → Custom domain**: enter the domain and
   save. With deploys from GitHub Actions no `CNAME` file is needed in the
   site; GitHub keeps the setting itself.
4. When the DNS check passes, tick **Enforce HTTPS** (the certificate can
   take up to a day).
5. **Change the site to the new address** (a code change, tested like any
   other): `url` in `src/_data/site.yml`; redraw the preview cards with
   `npm run social-image` (a production build stops until you do); the address written after printed links in
   `src/assets/css/site.css`; and the tests that name
   `solasamuel.github.io` (`tests/build/site.test.js`, `links.test.js`,
   `feeds.test.js` and `tests/e2e/print.spec.js`). Feeds, the sitemap, canonical links and
   preview tags all follow `url`.

Do not buy or set up a domain without deciding on it first; dropping one
later leaves old links broken.
