# Placeholders

Everything on the site that is still unknown. Each item appears in the source
as bracketed text such as `[email to be supplied]`. A production build
(`npm run build:prod`) fails while any of these is on a published page;
draft posts are not published, so placeholders inside drafts do not block it.

Update this file whenever a placeholder is added or resolved.

## Blocking a production build

These sit on pages that will be published.

| Placeholder | Where it will appear | Needed |
| --- | --- | --- |
| `[email to be supplied]` | Home contact strip, About contact (site data) | Contact email address |
| `[link to be supplied]` (CarbonStamp) | Work page (projects data) | Public repository or listing URL |
| `[link to be supplied]` (GitBrief and DebugBuddy) | Work page (projects data) | Public repository URL(s) |
| `doi:[TO BE ISSUED]` (RAG Pipeline Inspector) | Work page cite block (projects data) | DOI once issued |
| `[link to be supplied]` (n8n issue #28635) | Home "Also built", Work page | Confirm the issue URL |
| `[link to be supplied]` (Hono pull request #1888) | Home "Also built", Work page | Confirm the pull request URL |
| `[link to be supplied]` (claude-query on npm) | Work page | Confirm the npm URL and allow npmjs.com as an external host |
| `[corrections policy text to be supplied]` | /corrections/ | The Corrections page text; the design gives only its template |

## Inside the draft benchmark post (not published until the draft flag is removed)

| Placeholder | Needed |
| --- | --- |
| Publication date (design shows 9 Jan 2027, marked placeholder) | Real publication date |
| `doi:10.5281/zenodo.[TO BE ISSUED]` | DOI once issued |
| `[link to be supplied]` (hardware note reference) | URL of the hardware note |

## Not placeholders, but needed for a check

| Item | Where | Needed |
| --- | --- | --- |
| Private forbidden terms | `.forbidden-terms` locally (git-ignored) and the `FORBIDDEN_TERMS` CI secret | Terms the privacy test must catch but the public repo must not contain |
