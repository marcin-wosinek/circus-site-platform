# AGENTS.md

## Project summary

Circus Site Platform is a shared toolkit for building, inspecting, and
maintaining the WordPress websites managed by Circus IT. It will collect common
themes, plugins, blocks, patterns, automation, tests, and documentation while
allowing each website to keep its own content, configuration, and visual
identity.

This repository is at the beginning of its scaffolding phase. Keep early
changes small, explicit, and easy to revise as real workflows are brought in
from the existing websites.

## Technical direction

- Prefer modern JavaScript and Node.js for tooling, automation, integrations,
  configuration loading, validation, tests, and command-line interfaces.
- Use JavaScript modules rather than introducing another scripting language
  when Node.js can solve the task clearly.
- Use PHP where code must run inside WordPress, such as hooks, server-rendered
  blocks, plugins, or theme integration. Keep WordPress-specific PHP thin when
  orchestration can live in JavaScript.
- Prefer WordPress APIs and established WordPress packages over custom
  equivalents.
- Do not introduce a framework, package manager, monorepo tool, or build system
  until a concrete use case requires it. Once selected, document the choice and
  use it consistently.
- Design shared code around capabilities rather than around one particular
  website. Put website-specific values in data or configuration.

## Planned architecture

The platform is expected to grow incrementally to include:

1. A machine-readable registry describing the websites managed by the
   platform.
2. Integrations that retrieve site data and configuration from production
   servers for local use.
3. Reusable WordPress themes, plugins, blocks, and patterns.
4. JavaScript-based commands for setup, synchronization, migration, preview,
   testing, deployment, and maintenance.
5. Documentation and agent workflows for repeatable site operations.

Do not assume the future registry format, authentication mechanism, hosting
provider, or directory structure until those decisions are added to the
repository.

Site projects normally live under `sites/`. Existing independent projects may
be Git submodules, while platform-owned sites such as `sites/circus-it.eu` are
tracked directly in this repository. Check `.gitmodules` instead of assuming a
registered site is a submodule.

When merging an independent repository or submodule into this repository,
follow [Merge a repository into this repository](docs/merge-repository.md) to
preserve its Git history and verify the imported tree.

## Development guidelines

- Site copy and campaign content are no longer authored in this repository.
  Page text and image wording come either from the client or from the private
  `event-content-studio` repository (usually checked out next to this one, at
  `../event-content-studio`). Do not write, translate, or rewrite site copy
  unless the task supplies the text or explicitly asks for a placeholder;
  place supplied text exactly and report problems instead of fixing them.

- The brand kits in `sites/<site-id>/brand/` are deprecated. Keep them as
  read-only reference for existing themes and campaigns until they move to
  `event-content-studio`; do not add new kits or extend existing ones. The
  terminology (`terminology:show`, `terminology:check`) and campaign text
  (`campaign:text:show`, `campaign:text:doc`) tooling, the media formats
  catalogue, and the campaign naming and WhatsApp conventions remain only for
  existing campaign editions here. See `docs/brand-kits.md`,
  `docs/terminology.md`, `docs/campaign-text.md`, and `docs/media-formats.md`.

- When adding images to a local WordPress site, register each image as a
  WordPress attachment and verify that it appears in the Media Library.
- Treat production systems as read-only unless a task explicitly authorizes a
  write operation.
- Never commit credentials, application passwords, private keys, production
  exports, or other secrets. Read credentials from environment variables or
  ignored local files.
- Keep production data out of version control. Prefer repeatable import and
  sanitization scripts over committed snapshots.
- Make synchronization operations explicit about their source, destination,
  and direction. Destructive operations must require confirmation or a clearly
  named opt-in flag.
- Validate external data at the boundary and report failures with the website
  and operation that caused them.
- Prefer deterministic, idempotent commands so interrupted operations can be
  rerun safely.
- Keep modules focused and favor clear data flow over hidden global state.
- Add tests for shared behavior and for parsers, adapters, migrations, and
  destructive safeguards.
- Update the README and this file when architectural decisions or standard
  developer commands are introduced.

For issues labeled `ui-mobile` or `ui-desktop`, follow [PR screenshots](README.md#pr-screenshots).
Run `npm run screenshot:pr -- before <owner/repo> <issue> <url>` before edits,
repeat with `after` during verification, then use `attach` with the PR number
appended to publish reviewed pairs in the PR description.

## Agent workflows

Workflows live in `.agents/skills/<name>/SKILL.md`, which Codex reads
directly. Files in `.claude/commands/` are thin adapters for Claude Code that
point at the matching `SKILL.md` and hold no policy; add one for every new
skill and keep them in sync.

The ticket workflow is `write-ticket` → `plan-ticket` → `make-pr`, each
consuming the previous one's output. Do not rename the stable headings
(`## Implementation plan`, `## Decisions`, `## Read first`): later skills find
their input by them.

Pages are checked with `audit-page`: a read-only audit of the contact, Instagram,
and mobile layout problems that clients have reported. Add newly reported kinds
of problems to its checks.

Site themes are built with `create-theme`: a block child theme of the newest
default WordPress theme, customized in order through `theme.json`, core block
styling, and approved block style variations. Themes never add custom blocks,
and page content never carries hardcoded CSS or HTML.

Whenever you add a theme, including when you split one from an existing theme,
register it in [the theme build workflow](.github/workflows/build-themes.yml).
Add its directory to `on.push.paths` and add a matching `site:slug:path` entry
to the packaging list.

## Working in this repository

Before changing code, inspect the repository for existing conventions and use
its documented commands. Avoid generating broad scaffolding that is unrelated
to the current task.

When adding a managed website, follow [Adding a managed website](docs/adding-sites.md).
Include `.wp-env.json`, import mappings, ignore rules, a credential example,
and site documentation alongside the registry entry; registration alone does
not make bootstrap usable. Verify the production theme and WordPress path
read-only before choosing the local theme source.

For each change:

1. Keep the scope narrow and preserve unrelated work.
2. Prefer the smallest JavaScript-first implementation that leaves room for
   additional websites and integrations.
3. Run the relevant formatter, linter, tests, and build once those tools exist.
4. Document new configuration keys, environment variables, commands, and
   operational risks.

The repository-wide shared-tooling tests run with `npm test`. Shared site
screenshots run from the root with `npm run screenshot -- <url>`. See
[Page screenshots](README.md#page-screenshots) for setup and output paths.
Prepare photos with `npm run photo -- <input> <output>`. See
[Photo optimization](README.md#photo-optimization) for options and the
reusable Node.js processor.
Shared site operations run from the repository root with `npm run start -- <site-id>`,
`npm run stop -- <site-id>`, `npm run update -- <site-id>`, and
`npm run pull -- <site-id> --apply`. Pull runs the production preflight, local
start, import, plugin update, and final verification; `bootstrap` is an alias.
With `LOCAL_HTTPS=1`, every command uses `https://<site-id>.localhost`, and
`start`/`update` keep a shared background Caddy proxy running (`npm run
https:stop` stops it); see [Local HTTPS](docs/local-https.md).
`npm run import -- <site-id> --apply` remains available for an already running
local site. The import requires Docker, Node.js, SSH
access, remote WP-CLI, and a gitignored `.env.import-local/<site-id>` file. It
reads production and destructively replaces only the selected local wp-env
database and uploads; `--apply` remains mandatory.

For sites with a `content-publish.json` configuration, export an explicitly
managed item's local wp-env state into a committed artifact with
`npm run content:export -- <site-id> [--key <content-key>]`, then compare that
artifact against current production state, read-only, with
`npm run content:plan -- <site-id> [--key <content-key>]`. This is separate
from import: it manages one configured item at a time, and plan never writes
to production — it only reports create/update/unchanged/conflict per item and
saves a plan record. See [`docs/publish-content.md`](docs/publish-content.md)
for the guarded apply workflow. Apply requires an explicit saved plan path and
`--confirm-production=<site-id>`, verifies a full database backup before any
write, and leaves recovery as a manual operator action.

`npm run content:backups -- <site-id>` previews which local apply backups are
eligible for cleanup, seven days after a verified successful apply. `--apply`
irreversibly deletes the eligible ones, so run it only when asked. Use
`--hold <attempt-id>` before a recovery and `--release <attempt-id>` after it.

Reference-only PDF/video exports require ignored upload provenance from a
successful production import. Preserve local edits before re-importing; never
synthesize provenance from current uploads. Plan/apply must recheck reference
bytes on production without copying or overwriting those files.
