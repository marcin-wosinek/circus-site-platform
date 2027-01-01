# Circus Site Platform

Shared WordPress tooling for building and maintaining websites managed by
[Circus IT](https://circus-it.eu/).

The platform brings reusable themes, plugins, block patterns, scripts, agent
skills, and development workflows into one place. Its goal is to reduce
duplicated work while allowing each website to retain its own identity.

## Commands

Run shared site operations from the repository root. The `--` forwards the
site ID and any additional options through npm:

```sh
npm run start -- circus-it.eu
npm run stop -- circus-it.eu
npm run update -- circus-it.eu
npm run pull -- circus-it.eu --apply
npm run bootstrap -- circus-it.eu --apply
npm run import -- circus-it.eu --apply
```

`start`, `stop`, and `update` run `wp-env` in the folder registered for the
site. `update` is shorthand for `wp-env start --update`.

For HTTPS at `https://<site-id>.localhost`, set `LOCAL_HTTPS=1`; `start`
then keeps a shared background Caddy proxy running. See
[Local HTTPS](docs/local-https.md).

Sites that set `FAIR_LOCAL_MOLLIE_CHECKOUT` open Mollie's sandbox checkout
locally. See [Local Mollie checkout](docs/local-mollie-checkout.md).

`pull` runs the complete production-to-local workflow for a registered site,
whether the local environment is new or already exists. It preflights the
production connection and theme, starts local WordPress without production
plugins, imports the database and uploads, updates the plugin mounts, and
verifies the resulting site. `bootstrap` is an alias for the same workflow.
If the ignored production credentials file is missing, the first run copies the site's
`.env.import-local.example` to `.env.import-local/<site-id>` and stops so the
credentials can be filled in. When a site has no example, it creates a generic
SSH template instead. Run it again with `--apply` to complete the pull.
Deferring plugin activation until after the database import avoids
running production plugin migrations against an empty first-start database.
Creating the credentials template is reported as an incomplete pull, not
as success. Before changing the local environment, pull checks production
access and identifies the active production theme. The importer installs any
missing WordPress.org theme dependencies locally and activates the production
theme. It finishes
by comparing key site identity, front-page, theme, and page-count values with
production so a pristine or partial local install cannot be reported as done.
Like `import`, it requires the explicit flag before replacing local data and
never writes to production.

Use these root commands instead of invoking `wp-env` directly. Before starting
or updating a site, the shared command generates an ignored
`.wp-env.override.json` that maps versioned Fair plugin releases to the local,
ignored `.wp-env-plugins/` cache. The override also mounts a platform-owned
must-use plugin that prevents every managed local WordPress environment from
sending email through `wp_mail()`. Each site's ignored `.wp-env.json` remains
the canonical local environment configuration. Create it using
[Adding a managed website](docs/adding-sites.md) when setting up a fresh checkout.
Because
the safeguard is mounted from the filesystem rather than stored in WordPress's
database, importing production data cannot disable it.

The override also sets the `CIRCUS_SITE_PLATFORM_TEST_ENVIRONMENT` constant,
which a second platform-owned must-use plugin uses to show a fixed
**Test environment** badge at the bottom centre of every WordPress admin
screen, including the post and page editors in fullscreen mode. The badge is
text, so it does not rely on colour, and it ignores pointer input so it never
blocks the controls beneath it. Production admin and public pages never show
it because neither the constant nor the must-use plugin exists there. To add
the badge to an existing local environment, run `npm run update -- <site-id>`;
no database refresh or re-import is needed.

The import command is destructive only to the selected local wp-env instance
and requires `--apply`. Production is read-only. Put each site's SSH settings
in the ignored `.env.import-local/<site-id>` file; a site-local
`.env.import-local` remains supported for compatibility. See
[`docs/import-production.md`](docs/import-production.md) for prerequisites,
configuration, safeguards, and recovery details.

## Photo optimization

Sharp requires Node.js 20.9 or later. Run `npm ci` to install dependencies,
then run:

```sh
npm run photo -- original.jpg optimized.webp --width 1200 --quality 78
```

The command reads one photo and creates a new file in an existing directory.
The output extension selects AVIF, JPEG, PNG, or WebP. Photos are oriented
using their EXIF tag, resized proportionally within the supplied bounds,
and never enlarged. With neither bound supplied, both default to 1600 px.
Quality defaults to 80 for AVIF, JPEG, and WebP. PNG uses lossless encoding.
Output metadata is stripped by Sharp, and existing files are protected.
Use `npm run photo -- --help` for the available flags.

For batch jobs, run the command for each input with a distinct output path.
For use in an API handler, import the same processor and pass it the image
bytes as a Node.js Buffer:

```js
import { manipulatePhoto } from './scripts/lib/photo.mjs';

const { data, info } = await manipulatePhoto(inputBuffer, {
	width: 1200,
	format: 'webp',
	quality: 78,
});
```

`data` is the encoded Buffer. `info` contains Sharp's output metadata,
including dimensions and byte size. The function defaults to WebP and
rejects invalid options or unreadable image data.

## Page screenshots

Install the root dependencies and Playwright's Chromium browser once with
`npm ci` and `npx playwright install chromium`. From the repository root, run:

```sh
npm run screenshot -- https://las-musas.es/
```

The command saves full-page `desktop.png` and `mobile.png` in
`artifacts/screenshots/las-musas.es/`, using 1440 × 1000 and 390 × 844
viewports. Pass any HTTP or HTTPS page URL, including a running local site.
An optional second argument changes the output directory under which the
page-specific folder is created. Rerunning the command replaces that page's PNGs.

### PR screenshots

Use an authenticated GitHub CLI supporting `gh issue edit --attach`. From the
platform root, repeat this sequence for each affected local page, using the
owning repository, issue number and implementation PR number:

```sh
npm run screenshot:pr -- before owner/repo 42 http://localhost:8080/events/
# Implement the change, then capture the same page.
npm run screenshot:pr -- after owner/repo 42 http://localhost:8080/events/
# Inspect both images and open the PR before attaching.
npm run screenshot:pr -- attach owner/repo 42 http://localhost:8080/events/ 57
```

Each command reads issue labels. `ui-mobile` selects 390 × 844,
`ui-desktop` selects 1440 × 1000, both select both and neither skips capture
and upload. Keep the URL identical. Captures replace the same phase under
`artifacts/screenshots/pr/<owner>/<repo>/<issue>/<url-hash>/`. Check for
private data before sharing. Attach edits the PR description, checks GitHub
links and retries only unresolved placeholders on rerun. To refresh completed
comparisons, remove that page's generated table including its marker first.

## Content publishing

For sites with a `content-publish.json` configuration, export the configured
item's local `wp-env` state into a committed, deterministic artifact, then
plan its deployment by comparing the artifact against current production
state (read-only):

```sh
npm run content:export -- <site-id> [--key <content-key>]
npm run content:plan -- <site-id> [--key <content-key>]
npm run content:apply -- <site-id> --plan .content-publish/plans/<site-id>/plan.json --confirm-production=<site-id>
npm run content:backups -- <site-id> [--apply | --hold <attempt-id> | --release <attempt-id>]
```

This is distinct from production import: import copies an entire site
one-way from production into local `wp-env`, while content publishing manages
one explicitly configured item at a time, with the committed artifact as its
source of truth. Apply writes only a reviewed saved plan after verifying the
destination, current production state, and a fresh full database backup. `content:backups`
previews those local backups and, with `--apply`, irreversibly deletes the ones
whose apply completed at least seven days ago. See
[`docs/publish-content.md`](docs/publish-content.md).

## Client review demos

Add each static demo in its own folder under `demos/`, with an `index.html`
and any CSS, JavaScript, and assets it needs. Use relative asset paths so the
demo works under the GitHub Pages project URL.

GitHub Pages publishes from the root of `main`. For example,
`demos/brussels-mobile-hero/index.html` would be available
at <https://marcin-wosinek.github.io/circus-site-platform/demos/brussels-mobile-hero/>.
Include only files approved for public review. Record the live URL and a
GitHub permalink to the approved revision in the implementation issue.

In **Settings → Pages**, use **Deploy from a branch** with `main` and `/(root)`.

## Theme artifacts

The root [theme packaging workflow](.github/workflows/build-themes.yml) builds
the directly tracked `acro-agenda`, `ahoraquehacemos`, `circus-it`,
`fusion-circus`, `inercias`, `lamutable`, `las-musas`, and `sein-basel`
themes. The `themes` list in its packaging step is the
authoritative list of packaged themes; `sites.json` remains focused on site
operations.

Run the workflow manually, or let a push to `main` trigger it when the workflow
or a configured theme changes. Documentation-only and unrelated changes
do not trigger packaging. Only directly tracked themes can be packaged; review
repository ownership before adding a theme maintained in its own repository.

Successful runs publish one GitHub Actions artifact named
`wordpress-themes`. GitHub downloads it as `wordpress-themes.zip`, containing:

```text
wordpress-themes.zip
├── acro-agenda.zip
├── ahoraquehacemos.zip
├── circus-it.zip
├── fusion-circus.zip
├── inercias.zip
├── lamutable.zip
├── las-musas.zip
└── sein-basel.zip
```

Each inner ZIP is independently installable in WordPress and contains exactly
one top-level directory matching its theme slug. Packaging fails when a source
path is missing, empty, outside `sites/`, or lacks a readable `style.css` with
a `Theme Name` header. It also rejects empty archives, unsafe paths, unexpected
top-level entries, and repository-only metadata such as `.git`, `.github`, and
`.DS_Store`.

This workflow only turns committed source files into downloadable artifacts.
It has no deployment step, production access, credentials, or production
writes.

## Site copy

Site copy and campaign content are no longer authored here. Page text and
image wording come from the client or from the private `event-content-studio`
repository. The brand kit, terminology, and campaign text sections below are
deprecated and kept only for existing themes and campaign editions until that
material moves.

## Brand kits (deprecated)

Site-owned voice, visual guidance, and design tokens live in
`sites/<site-id>/brand/`. Shared output presets are defined in
[Media formats](docs/media-formats.md), including `whatsapp-group-text` for
group messages with WhatsApp formatting and line breaks. See [Brand kits](docs/brand-kits.md) for the shared
convention and future skill integration. The first draft is
[Ahora que hacemos](sites/ahoraquehacemos.com/brand/README.md), a website with a fresh local WordPress environment.

## Terminology (deprecated)

Shared approved wording lives in [`terminology.json`](terminology.json);
projects add terms, do-not-translate names, and explicit overrides in
`sites/<site-id>/brand/terminology.json`. Consult the effective glossary with
the brand kit before writing or translating copy, and check final copy and
image text before rendering or export:

```sh
npm run terminology:show -- --site lamutable.es --language es
npm run terminology:check -- --site lamutable.es --language es --concept contact-improvisation copy.txt
```

Both commands are read-only and offline; `check` reports discouraged wording
with its location and preferred replacement, never rewrites files, and exits
with `1` for findings or missing requested translations and `2` for invalid
input. See [Terminology](docs/terminology.md).

## Campaign text (deprecated)

Each campaign edition keeps every image label and all channel copy in one
`text.json`. Write it once, deliver it to people as a Google Doc, and edit it
in place when feedback arrives. Image builders render from the current file.
No ImageMagick is needed to check or export text:

```sh
npm run campaign:text:show -- <edition>/text.json
npm run campaign:text:doc -- <edition>/text.json --output <scratch>/doc.html
```

Upload the HTML to Google Drive as `text/html` to get a Google Doc, and record
its link in `googleDoc`. See [Campaign text](docs/campaign-text.md).

## Planned scope

- Shared WordPress development workflows
- Reusable blocks, patterns, and theme foundations
- Content creation and migration tools
- Production data imports for local development
- Theme and content previews
- Testing, deployment, and maintenance scripts
- Agent skills and project documentation

## Websites

See [Adding a managed website](docs/adding-sites.md) for the complete registry,
local WordPress, and import setup workflow.

The platform supports projects including:

- [acro-agenda.es](https://acro-agenda.es/)
- [acroyoga-club.es](https://acroyoga-club.es/)
- [ahoraquehacemos.com](https://ahoraquehacemos.com/)
- [inercias.es](https://inercias.es/)
- [las-musas.es](https://las-musas.es/)
- [brussels.fusion-circus.com](https://brussels.fusion-circus.com/)
- [circus-it.eu](https://circus-it.eu/)
- [fair-event-plugins.com](https://fair-event-plugins.com/)
- [lamutable.es](https://lamutable.es/)
- [sein-basel.ch](https://sein-basel.ch/)
- [valencia.fusion-circus.com](https://valencia.fusion-circus.com/)

## Status

Early development. The architecture and public interfaces will evolve as shared
workflows are extracted from existing projects.
