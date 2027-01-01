---
name: make-pr
description: Implement a Circus Site Platform GitHub issue, or one specific issue comment, on a dedicated branch and open a focused pull request. Use when asked to make, prepare, or open a PR from an issue number, issue URL, or issue-comment URL.
---

# Make PR

Implement the referenced work in its owning repository, verify it, and open a pull request.

## Resolve the target and ownership

Accept a bare issue number, an issue URL, or an issue-comment URL. For a bare number, use `marcin-wosinek/circus-site-platform`.

Read the issue and discussion with `gh issue view <number> --repo <owner>/<repo> --comments`. For a comment URL, fetch the exact comment with `gh api repos/{owner}/{repo}/issues/comments/<comment-id>` and treat that comment as the specification; use the rest of the issue only as context. Use the resolved repository explicitly for subsequent issue and PR commands.

For a whole issue, use the latest discussion comment whose first line is `## Implementation plan` as the specification when one exists; otherwise use the issue body. Follow its read-first material and recorded decisions, including later agreed decision comments. Compare any plan with the current repository before implementing; stop and ask about material drift.

Confirm that the issue belongs to the code being changed. Read `TICKETS.md`, `sites.json`, and `.gitmodules` as relevant: shared capabilities and directly tracked sites belong to this repository, while a submodule normally has its own issue tracker and pull request. Stop and ask if ownership is inconsistent or ambiguous.

Check current issue labels with `gh issue view <number> --repo <owner>/<repo> --json labels` against the confirmed scope using “Title and labels” in `TICKETS.md`. Report missing or stale labels in the PR summary. Preserve unrelated labels and edit issue labels only with explicit authorization.

If the specification leaves a material scope, ownership, safety, or design decision unresolved, stop and ask the user. After they decide, preserve the decision and timestamp in a new issue comment. Write the Markdown to a uniquely named temporary file and post it with:

```sh
gh issue comment <number> --repo <owner>/<repo> --body-file <temporary-file>
```

Start the comment with `## Decision`, include the agreed decision and rationale, and remove the temporary file afterward. Do not edit an older plan comment to record a later decision.

Follow project status transitions only when the owning repository documents them. Do not import Fair Event Plugins project, sprint, or status conventions into this repository.

## Prepare a branch

Inspect the worktree before changing branches and preserve unrelated user work. Never implement on `main`. When safe, update local `main` from `origin` with a fast-forward-only pull, then create a short descriptive branch named `<slug>-<issue-number>`. If local changes or branch divergence make that unsafe, stop and explain the conflict instead of stashing, resetting, or overwriting work.

## Capture the baseline

Before editing code or content, check the current issue labels above. For
`ui-mobile` or `ui-desktop`, start the local site and follow
[Page screenshots](../../../README.md#page-screenshots) from the platform root.
Run `npm run screenshot:pr -- before <owner/repo> <issue> <local-url>` for
each affected page. Both labels require both layouts. Skip when neither applies.
Inspect the PNGs for correct content and private data. Preserve them on resume,
using a clean base checkout with matching data if a baseline needs recovery.

## Implement

Read the root `AGENTS.md` and the nearest site-level `AGENTS.md` before editing. Inspect current documentation and sibling implementations, including a site's own repository instructions when working inside a submodule.

Read every document identified by the specification's Read first section. Apply release, translation, commit, and screenshot requirements when the owning repository documents them; do not assume Fair Event Plugins changesets, translation tracking, or viewport requirements apply here. Keep new or changed WordPress source strings translatable and keep translation work within the requested scope.

Keep the change narrow and JavaScript-first unless code must run inside WordPress. Keep site-specific values in configuration, validate external data at boundaries, and preserve deterministic and idempotent operation. Treat production as read-only unless the issue explicitly authorizes a production write. Never commit credentials, production exports, ignored environment files, generated local overrides, or other secrets.

Do not write, translate, or rewrite site copy unless the specification supplies the text or explicitly asks for a placeholder; place supplied text exactly and report problems instead of fixing them. Do not add to or extend the deprecated brand kits in `sites/<site-id>/brand/`. When a theme changes, bump its version following recent theme commits and list the post-merge packaging and installation steps. Document new commands, configuration keys, environment variables, and operational risks in the README, `AGENTS.md`, or the relevant `docs/` page.

Do not assume an unrecorded registry shape, authentication mechanism, hosting provider, directory layout, framework, package manager, monorepo tool, or build system.

## Verify

Use the repository's documented commands and report every result honestly:

- Run the root `npm test` suite for shared tooling changes, and `git diff --check`.
- For managed content, run `content:export` and the read-only `content:plan` as described in `docs/publish-content.md`.
- Run relevant site-local tests, formatters, linters, and builds when that site defines them.
- Exercise WordPress behavior in the affected local environment using the root `npm run start -- <site-id>` workflow when practical.
- Check user-facing changes at representative desktop and mobile sizes, including keyboard and visible-focus behavior for interactive UI.
- Test validation failures, interruption, and safe reruns for operational workflows when relevant.
- For each baseline run `npm run screenshot:pr -- after <owner/repo> <issue> <local-url>` with identical URL and data. Inspect each pair for regressions and sensitive content.
- Recheck the issue's acceptance criteria and identified risks.

Do not write to production as verification unless the issue and user explicitly authorize it.

## Commit and open the pull request

Review the diff and stage explicit paths so unrelated or sensitive files are excluded. Follow the repository's existing commit style: use an imperative, concise subject and explain the reason in the body when it is not obvious. Do not add AI attribution.

Put `Closes #<number>` on its own line in the commit body and PR summary when the PR completes the whole issue. Use `Refs #<number>` when implementing only one comment or a bounded part of a larger issue.

Push the topic branch and open the PR with `gh pr create`. Write the PR body to a uniquely named temporary file and pass it with `--body-file`; remove the temporary file afterward. Include:

- Summary, including the issue link keyword.
- Changes made.
- Verification performed and its results.
- Each acceptance criterion and how it is met, or why it is explicitly deferred.
- Risks, limitations, and screenshots when applicable.
- A post-merge deployment order when production steps are needed, stating that no production writes were made.

After creation run `npm run screenshot:pr -- attach <owner/repo> <issue> <local-url> <pr-number>` for each captured page from the platform root. Check the rendered comparisons in the PR description. Retry incomplete uploads and report blocked captures or attachments.

Verify the resulting PR. Then post a testing handoff as a comment on the source issue, using a temporary body file: the PR URL, what was verified, what remains unverified with its reason and owner, and any post-merge deployment or acceptance steps. Keep the handoff out of the PR description and PR comments.

Open the final chat report with the issue number and link, title, and its Summary section or a one-to-two-sentence restatement. Keep that context header out of the PR body. Then report the PR URL, branch, tests, any deferred checks, and the handoff comment link, and suggest an appropriate code review; suggest security review when the issue identifies security-sensitive behavior.
