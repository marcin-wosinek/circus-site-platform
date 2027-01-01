---
name: write-ticket
description: Draft, review, and create behaviour-focused GitHub issues for Circus Site Platform or the website that owns the work. Use when asked to write, file, open, or create a ticket or GitHub issue.
---

# Write Ticket

Draft a behaviour-level issue following `TICKETS.md`, obtain explicit approval,
then create it in the owning repository.

## Interpret the request

Treat the input as the ticket topic. If it names a site ID, keep it as the
scope. If the request clearly covers several independently shippable outcomes,
plan to propose separate, linked tickets.

## Choose the owning repository

Read `TICKETS.md` completely before drafting. Then decide ownership:

- Shared commands, the website registry, cross-site automation, shared
  WordPress capabilities, platform documentation, and platform-owned sites
  tracked directly in this repository belong in
  `marcin-wosinek/circus-site-platform`.
- A site maintained as a Git submodule belongs in that site's own repository.
  Check `.gitmodules` and the site's documentation rather than assuming
  ownership from its folder under `sites/`. Read that repository's own ticket
  guidance when it has one.

Ask before drafting if ownership remains ambiguous.

## Research the behaviour

Read the relevant platform and site documentation, then inspect enough of the
current system to describe what happens today and what should change. Research
is read-only: never write to production or change files while drafting.

Keep direct code references out of the title and body: no file paths, function
or class names, script internals, or other implementation identifiers. Naming a
site, shared command, workflow, or user-facing feature is fine, as is linking
stable documentation such as `docs/import-production.md`.

Describe the actor, their starting point, the action they take, the result they
observe, and what happens on failure. For automation, make the source,
destination, and direction explicit. Separate shared capability from
site-specific configuration, and do not assume a registry shape,
authentication method, hosting provider, directory structure, framework, or
build system that no accepted project decision establishes.

Do not write site copy as part of the ticket; when the work needs new page
text, state where it comes from (the client or `event-content-studio`).

## Draft the issue

Use the `TICKETS.md` skeleton and drop sections that do not apply: Scope,
Summary, Motivation, Current behaviour, Expected behaviour, Risks and
safeguards, Open questions, Acceptance criteria, Dependencies.

- Give an imperative, outcome-focused title, with the site ID or platform
  context when it prevents ambiguity.
- Write acceptance criteria as `- [ ]` observable outcomes with proportionate
  verification, following `TICKETS.md` § Acceptance criteria guidance.
- List only genuine open forks, each with a recommendation, its rationale, and
  the viable alternative. Omit the section when nothing remains open.

Inspect labels with `gh label list --repo <owner>/<repo> --limit 100`.
Follow “Title and labels” in `TICKETS.md` for every affected site and layout.
Flag missing labels in the draft and propose creating them before filing.

For each applicable `ui-mobile` or `ui-desktop` label, identify the affected pages and observable state for before/after PR screenshots.

## Require confirmation

Present the target repository, complete title, body, and proposed labels in
chat. Do not create or modify anything on GitHub until the user explicitly
approves. If the user requests changes, revise the draft and present the full
updated version again.

## Create the approved issue

After approval only:

1. Write the exact approved body to a uniquely named temporary file created
   with `mktemp`.
2. Create the issue with
   `gh issue create --repo <owner>/<repo> --title <title> --body-file <file>`,
   adding any approved labels.
3. Remove the temporary file.
4. Verify the issue with `gh issue view` and report its URL.

Do not assign a milestone, project, or sprint unless the request identifies one
or the owning repository documents one. Do not add AI attribution.
