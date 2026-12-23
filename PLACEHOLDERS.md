# Placeholders

Everything on the site that is still unknown. Each item appears in the source
as bracketed text such as `[corrections policy text to be supplied]`. A production build
(`npm run build:prod`) fails while any of these is on a published page;
draft posts are not published, so placeholders inside drafts do not block it.

Update this file whenever a placeholder is added or resolved.

## Blocking a production build

These sit on pages that are published.

| Placeholder | Where it appears | Needed |
| --- | --- | --- |
| `doi:[TO BE ISSUED]` (RAG Pipeline Inspector) | Work page cite block (projects data) | DOI once issued; none found in the repository |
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

## Resolved

Checked against GitHub on 22 Dec 2026.

| Was | Now |
| --- | --- |
| `[email to be supplied]` (Home contact strip, About contact) | Supplied on 23 Dec 2026, in `src/_data/site.yml` |
| CarbonStamp link | github.com/solasamuel/carbonstamp |
| GitBrief and DebugBuddy link | github.com/solasamuel/gitbrief and github.com/solasamuel/debugbuddy |
| claude-query on npm | github.com/solasamuel/claude-query-cli (npmjs.com is not on the external-link allowlist) |
| llmtap "Repository link on release" | github.com/solasamuel/llmtap (public); status still "Release pending" |
| n8n issue #28635, "Fixed…" | Pull request #29270, worded as a proposed fix, not merged |
| Hono pull request #1888 | Linked, worded as proposed, not merged |
