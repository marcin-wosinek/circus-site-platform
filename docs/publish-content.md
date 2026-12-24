# Publish content

The content publishing workflow treats committed artifacts as the deployable
source of truth for a small, explicitly configured set of WordPress content,
while the local `wp-env` database remains the authoring environment. It is
separate from [production imports](import-production.md): importing is a
one-way, destructive-to-local copy of an entire site from production;
publishing is a per-item, explicitly configured workflow that can write a
reviewed, committed artifact to production after confirmation and backup.

**Current scope:** export, read-only plan, and guarded apply manage configured
items, their featured images, and image files referenced in their content under
`{{SITE_URL}}/wp-content/uploads/`. Production import remains separate.

## Concepts

- **Content key**: a stable identifier for one managed item (for example
  `homepage`), independent of its WordPress database ID or slug. Production
  identity is tracked separately by the `_circus_content_key` post meta once
  an item has been deployed.
- **Site configuration**: `content-publish.json` inside a site's directory
  selects which WordPress items are managed and where their artifacts live.
  It is validated by [`schemas/content-publish.schema.json`](../schemas/content-publish.schema.json)
  and, at the code boundary, by `scripts/lib/content-publish-config.mjs`.
- **Artifact**: a directory containing `manifest.json`, an exact Gutenberg
  `content.html` file, an optional featured-image file, and copies of referenced
  upload images. Its shape is
  documented by [`schemas/content-artifact.schema.json`](../schemas/content-artifact.schema.json)
  and validated by `scripts/lib/content-artifact.mjs`.
- **Site-URL token**: exported content and hashes replace the registered
  local and production URLs with the literal token `{{SITE_URL}}`, so an
  artifact is not tied to one environment and its hash does not change when
  only the host differs.
- **Baseline hash**: the manifest's `baselineHash` field records the
  normalized state the local edit was last reconciled against. Export
  preserves it across intentional edits so `plan` can tell a real conflict
  apart from an expected content change. It is only replaced with the current
  state via `--refresh-baseline`, and never silently.

## Authoring workflow

1. Start the site locally and edit the configured item (for Acro Agenda,
   the page assigned to **Settings → Reading → homepage**) in the block
   editor as usual.
   Path selectors include the item's explicitly configured `allowedStatuses`,
   so saved drafts with a matching slug can be exported without publishing
   them first. Export preserves the draft status; applying that artifact also
   sets the production item to draft.
2. Export the local state into the committed artifact:

   ```sh
   npm run content:export -- <site-id> [--key <content-key>]
   ```

   Without `--key`, export processes every configured item. Pass `--key` to
   export only one item.
   Export reads only the site's local `wp-env`; production is never
   contacted.
3. Review the resulting diff under the item's `artifactDir` before
   committing. Because export never writes timestamps or generated IDs,
   re-running it without further edits produces no diff.
   Export fails if a referenced upload image is missing locally. Re-export
   existing artifacts that predate inline-image packaging before planning them.
4. Commit the artifact together with any related code changes.

For Fair Events content, the `track-event-content` and `export-event-content`
agent skills (in `.agents/skills/`) add configuration
and run exports for every post linked to one event date, including translations. Both
use `.agents/skills/track-event-content/related-posts.sh <site-id>
<event-date-id>` to list those posts read-only from the local site.

### Adopting the current local state as the baseline

The very first export for a content key has nothing to preserve, so it
records the current state as its own baseline automatically. On every later
export, the previous `baselineHash` is kept as-is even though the rest of the
manifest is refreshed to the new local content — export refuses to silently
discard it. Pass `--refresh-baseline` only when you intend to adopt the
current local state as the new baseline, such as right after a fresh
production import (local now matches production) or after confirming
production was updated out of band:

```sh
npm run content:export -- <site-id> --key <content-key> --refresh-baseline
```

## Planning workflow

Once an item's artifact is committed, compare it against the *current*
production state:

```sh
npm run content:plan -- <site-id> [--key <content-key>]
```

Without `--key`, plan evaluates every configured item. Plan is entirely
read-only against production: it inspects content, allowlisted metadata, and
the featured image over the existing read-only SSH/WP-CLI connection, and
never issues a write, temp-file, or backup command remotely.

### Precondition: a clean, committed Git state

Before contacting production, plan requires the site's `content-publish.json`
and every selected item's `artifactDir` to be tracked in Git with no staged,
unstaged, or untracked changes. This binds the plan to an exact commit —
`git rev-parse HEAD` at plan time — so a later apply can refuse to run against
a different commit. Plan fails fast, naming the offending paths, if this does
not hold.

### Identity resolution

Production identity is tracked by the `_circus_content_key` post meta. Plan
looks up the current production post carrying that meta value, scoped to the
item's type, across all core statuses including `trash`:

- **No match** — the item has not been deployed yet.
- **Exactly one match** — that post is production's current state for this
  item, unless it is trashed, in which case plan reports a `conflict` rather
  than silently treating the item as never deployed (which would otherwise
  let a later apply create a duplicate-identity page).
- **More than one match** — a `conflict` ("ambiguous identity marker"); plan
  never guesses which one is authoritative.

For draft, pending, and scheduled posts, path checks use WordPress's sample
permalink to resolve the intended public path instead of the query-string
preview URL. This is read-only and does not publish the post. WordPress's
slug-uniqueness checks still apply, as do the identity and path-conflict guards.

For `page_on_front`, plan can adopt production's current static front page when
there is no marker. For `page_path` and `post_path`, plan checks the configured
permalink path before classifying an item as `create`. One unmarked post at that
path can be adopted only after its normalized state matches the baseline or
target. A path claimed by another key, ambiguous path, or marker on a post at
a different path is a conflict. This prevents a duplicate post from receiving
a suffixed WordPress slug while the intended URL stays unchanged.

A `page_on_front` selector can specify a Polylang `language` slug.
Export and plan require an existing linked front page in that language in
their respective environments. A production marker on a different post
conflicts. This selector updates existing translations and preserves their
Polylang links.

A `page_path` selector can also specify a Polylang `language`. Its `path` is
then the public permalink including the language directory, such as
`/fr/bons-cadeaux/`. Export matches the page hierarchy below that directory and
the page's Polylang language, because Polylang ignores `lang` in pagename
queries. Plan requires the production page at that path to exist and to carry
the same language; it reports a `conflict` instead of `create`, so apply never
creates an unlinked translation. Create and link new translations in Polylang
first.

### Classification

Once a production match is resolved (or definitively absent), plan reports
one of four classifications per item:

- **`create`** — no production match; the item has never been deployed.
- **`unchanged`** — production's normalized state hashes the same as the
  artifact's target state.
- **`update`** — production's normalized state hashes the same as the
  artifact's recorded `baselineHash` (and differs from the target), meaning
  only the local, committed edit needs to be applied.
- **`conflict`** — production has drifted from both the recorded baseline and
  the target (or the identity resolution itself was ambiguous, trashed, or
  claimed by another key).

Plan always reports every selected item — it never stops at the first
conflict. It exits `1` if any item is a `conflict`, `0` otherwise.

### Saved plan record

Plan writes an ignored JSON record to
`.content-publish/plans/<site-id>/plan.json`, containing the site ID, the Git
commit SHA the plan was computed against, each item's artifact hashes
(baseline/target), each item's observed production state (post ID,
normalized hash, classification), and a `planHash` over the record. A later
`apply` step requires version 2 of this record, which also binds the registered
production URL, SSH target and port, and WordPress path. Regenerate older plans
with `content:plan`. Apply checks the record shape and hash, current commit,
clean configuration and artifacts, destination, and live production state.

## Applying a saved plan

Review the plan report and then run, from the repository root:

```sh
npm run content:apply -- <site-id> --plan .content-publish/plans/<site-id>/plan.json --confirm-production=<site-id>
```

The site name must match exactly. Apply displays the production URL, SSH target,
WordPress path, keys, and artifact-to-production direction. It rejects a
changed destination, commit, artifact, identity, or production state. It accepts
the planned starting state or an item already at the target; completed items are
skipped on retry. A conflict requires investigation of the direct production
edit before any new plan is made. Missing configuration or artifacts cause an
error and never delete or unpublish production content.

Immediately before the first mutation, apply streams a full database dump to
`.content-publish/backups/<site-id>/`, checks its structure and completion
marker, and records its SHA-256. Backups and journals are ignored by Git. The
existing ignored `.env.import-local/<site-id>` provides `PRODUCTION_SSH`,
`PRODUCTION_WP_PATH`, and optional `PRODUCTION_SSH_PORT` and
`PRODUCTION_SSH_KEY`. Optional `PRODUCTION_URL` overrides the `sites.json`
production URL for plan and apply, so a staging copy on another domain gets
its own URL in links and images; export is unaffected because artifacts store
only `{{SITE_URL}}`. Set it to the destination's WordPress `siteurl`. Keep
this file and backups private. A fresh backup is
made on every retry that needs a write. Each page is read back and hashed after
writing; a mismatch is a failed deployment even if WordPress accepted it.
Apply places packaged inline photos at their exact upload paths and registers
them in the Media Library before writing the post. It reuses an attachment
when its original file or a generated size matches the packaged path and
bytes. If a matching file exists without an attachment, apply registers the
file in place, including when the post is already at its target state.
Plan reports photos that need an upload or registration. Apply refuses to
overwrite different bytes or use an ambiguous attachment. A new attachment
uses the packaged image as its full-size file, with its original dimensions
and URL. Image blocks continue to use the URLs and IDs in the artifact.

### Purge the CDN cache

Apply writes only to WordPress. It does not purge an edge cache in front of
the site. Hostinger's CDN, for example, can keep serving a page for up to
seven days (`cache-control: public, max-age=604800`). After a successful apply
on a site behind a CDN, purge its cache. On Hostinger, open hPanel →
Websites → <site> → Performance → CDN → Flush cache. Purging is a manual
production action, so do it only as part of an authorized deploy.

Then check that the public page is fresh:

```sh
curl -sSI https://<site-id>/ | grep -iE '^(age|x-hcdn-cache-status):'
```

A high `age` or a `HIT` with stale content means the purge has not taken
effect yet. A cache-busting query, such as `?nocache=<timestamp>`, bypasses
the CDN and shows what WordPress currently renders.

### Recovery

Each apply prints an attempt ID and writes its own journal at
`.content-publish/journals/<site-id>/<attempt-id>.json`. The journal contains
the plan hash, backup path and SHA-256, item IDs, and phase. Its backup is
`production-<attempt-id>.sql`. Retrying a plan starts a new attempt and never
changes an earlier journal. Journals written before this scheme are named
`<plan-hash>.json`.

Before starting a recovery, [hold the backup](#hold-a-backup-during-recovery)
so that cleanup cannot delete it. Inspect the failure and the
current production state first. If a database restore is needed, have an
operator with production access verify the backup checksum, transfer the file
securely, and restore it with WP-CLI from the WordPress installation:

```sh
shasum -a 256 /path/to/production-backup.sql
wp --path=/absolute/wordpress/path db import /path/to/production-backup.sql
```

Use the exact path and hash reported by apply. This restore is a separate,
explicit operator action and replaces the production database state. A newly
uploaded but unreferenced image file may remain after restoring the database;
apply never deletes existing uploads. Re-read production and plan again before
the next deployment.

## Cleaning up backups

A backup is kept for seven full days (168 hours) after its apply attempt
completes successfully. The window starts at the `completedAt` time recorded
in the journal once every item is verified, not when the dump was created.
Nothing is deleted automatically. Preview a site's backups, then delete the
eligible ones:

```sh
npm run content:backups -- <site-id>
npm run content:backups -- <site-id> --apply
```

Preview is read-only. Deletion is irreversible. Both work only on local files
under `.content-publish/` and need no production access or credentials.

Each backup is reported with a status and reason, followed by totals:

- `eligible`: the window has passed and the checksum matches (preview only).
- `removed`: deleted by this run. The journal stays and records the removal.
- `skipped`: preserved because it is inside the window, held, from a failed or
  interrupted attempt, or lacks a verifiable completion time.
- `missing`: the dump is already gone, so there is nothing to do.
- `untracked`: no journal references the file. Review it manually.
- `failed`: the evidence is unsafe or contradictory, such as a checksum
  mismatch, an unreadable journal, a symlink, or a path outside the site's
  backup directory, or the deletion failed. The other backups are still
  processed, and the command exits `1`.

A successful retry does not make the backup of an earlier failed attempt
eligible. Backups from before completion times were recorded are never
eligible either. Review those files and delete them by hand when they are no
longer needed.

### Hold a backup during recovery

Use the attempt ID from the apply output, the journal name, or the preview:

```sh
npm run content:backups -- <site-id> --hold <attempt-id>
npm run content:backups -- <site-id> --release <attempt-id>
```

A hold lasts until it is released. Releasing keeps the original completion
time, so an older backup can become eligible immediately. Holds are stored in
`.content-publish/holds/<site-id>/`.

### Interrupted cleanup

After an interruption, run the preview and then `--apply` again. Dumps that
are already gone are reported as `missing`, and the rest are processed.

`--apply`, `--hold`, and `--release` take a per-site lock at
`.content-publish/locks/<site-id>.lock`. An interrupted command can leave it
behind, and later commands then refuse to run. The file records the owner's
`pid` and start time. Check that process with `ps -p <pid>`. Delete the lock
file only if the process is no longer running the backup command.

## Site configuration reference

`content-publish.json` declares one object per managed content key:

- `type`: WordPress content type. `page` and `fair_event` are supported.
- `selector.type`: how the local item is located. `page_on_front` selects the
  static front page; `page_path` selects a page by its site-relative path; and
  `post_path` selects a post of the configured type by the final slug in its
  site-relative path.
- `selector.path`: required for `page_path` and `post_path`; an absolute path
  with a trailing slash, such as `/valencia/` or
  `/fair-events/festival-de-conexion/`.
- `selector.language`: optional Polylang language slug for `page_on_front` and
  `page_path`. A translated `page_path` must start with `/<language>/`.
- `artifactDir`: site-relative directory for this item's artifact. Must stay
  inside the site directory and must not be shared with another item.
- `allowedStatuses`: subset of `draft` and `publish`.
- `metadata`: additional allowlisted post-meta keys. Empty until a real item
  needs one; keys starting with `_circus_` are reserved for the platform.

WordPress items may have an empty title (for example, the Brussels homepage).
Artifacts preserve that empty string; a title must still be a string.

## Production upload references

Schema version 1 optionally accepts `uploadReferences`, separate from packaged
`inlineImages`. Each entry contains exactly `path` (relative to uploads),
`sha256` (lowercase SHA-256), and `size` (a nonnegative safe integer in bytes).
Only `.pdf`, `.mp4`, and `.webm` are supported. Export packages images as before;
it writes no PDF or video bytes into the artifact. Every upload URL in the
content must have exactly one declaration in its appropriate category.

Export requires ignored `import/uploads-manifest.json` from a successful
production import. The reference must match that manifest's site, production
source, path, size, and hash, and the current local regular file. Symlinks and
unsafe paths are rejected. If provenance is absent, obsolete, or invalid,
preserve local authoring changes and re-import production. Do not generate a
manifest from existing local uploads. Locally added documents and videos must
first reach production through the normal media workflow, then be re-imported.

Plan and apply do not require local provenance. They inspect production regular
files over SSH, computing hashes remotely without downloading document or video
bytes. Missing or different files make the item a `conflict`, even if its page
would otherwise be `unchanged`; the reason names the site, key, and path. Plan
continues reporting other items and exits 1 for conflicts. Access and invalid
protocol responses stop the operation rather than masquerading as missing files.
Apply checks during initial preflight, after backup before the first item
mutation, immediately before the page write, before skipping completed items on
retry, and in final verification. Reference-only files are never uploaded,
created, or overwritten. Restore the expected production media through the
normal media workflow or reconcile the artifact and make a new plan.

Page normalization and baseline hashes are unchanged; reference hashes are
independent mandatory checks. The clean Git and exact commit requirements bind
the reference declarations to the saved plan. Original attachment IDs in block
markup remain unchanged. File inspection proves bytes, not attachment ownership;
those IDs remain valid only under the production-import assumption.
