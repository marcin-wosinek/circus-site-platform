---
name: create-theme
description: Create or restyle a site's WordPress block theme as a child of the most recent default WordPress theme, customizing in a fixed order — theme.json first, then block styling, then proposed block style variations. Use when asked to create, scaffold, build, or restyle a theme for a managed site.
---

# Create theme

Build a site theme as a thin block child theme of the newest default WordPress
theme (Twenty Twenty-*), and customize it in three layers, each finished
before the next starts:

1. Global design in `theme.json`.
2. Styling of core blocks.
3. Custom variants of core blocks, proposed first and built only after
   approval.

The work is local: it changes committed theme files and the local `wp-env`
site, never production.

## Hard rules

- **No custom blocks in the theme.** Do not add `block.json`, call
  `register_block_type`, or ship block JavaScript. Compose with core blocks,
  block style variations, patterns, and template parts. If a need cannot be met
  that way, stop and propose it as a shared plugin capability instead.
- **Never hardcode CSS or HTML in page content.** Pages, posts, and other
  database content contain only core block markup that references theme
  presets and registered style variations. Do not use `core/html` blocks,
  `<style>` tags, inline `style` attributes with raw values (hex colors, px,
  font names), ad-hoc `className` hooks, or the Site Editor's Additional CSS
  and per-block custom CSS. When content needs a look the theme does not offer,
  add it to the theme (preset, block style, or variant) and select it in the
  editor.
- Templates, template parts, and patterns follow the same discipline: core
  block markup referencing presets (`var:preset|spacing|40`,
  `"backgroundColor":"accent-1"`) and registered variants, no `core/html`, no
  raw values.
- Do not copy the parent theme's files. Override only what differs.
- Do not write site copy. Pattern and template text comes from the client or
  `event-content-studio`; use clearly marked placeholders only when the task
  asks for them (see `AGENTS.md`).
- Brand kits in `sites/<site-id>/brand/` are deprecated read-only references;
  take values from them but do not extend them.

## Read first

- `AGENTS.md`, `docs/adding-sites.md`, and the site's `README.md` and
  `.wp-env.json`.
- The approved design source the task names: a client review demo under
  `demos/` (see `docs/demo-review.md`), an issue, or a supplied brief. Ask for
  one if none is given; do not invent a visual direction.
- An existing child theme in this repository as a reference for conventions,
  e.g. `sites/las-musas.es/las-musas/`.
- The parent theme's `theme.json`, `styles/`, `patterns/`, and `parts/` inside
  the running `wp-env` site, to learn its preset slugs and block styles.

## Choose the parent theme

1. Start the site locally: `npm run start -- <site-id>`.
2. List bundled themes and pick the newest default one:

   ```sh
   (cd sites/<site-id> && npx wp-env run cli wp theme list --fields=name,version,status)
   ```

   Choose the `twentytwenty*` theme with the latest year. Do not rely on memory
   for which one is newest; WordPress ships a new default theme most years.
3. If the site already has a theme on an older parent, report it and ask
   before migrating — moving parents changes preset slugs and patterns.

## Scaffold

Create `sites/<site-id>/<theme-slug>/` with only:

- `style.css` — header with `Theme Name`, `Template: <parent-slug>`,
  `Version`, `Requires at least` (match the parent), `Requires PHP`,
  `Text Domain`. Keep its body empty except for rules theme.json cannot
  express.
- `functions.php` — only when needed: enqueue `style.css` on
  `enqueue_block_assets` (as in `las-musas`), register per-block stylesheets,
  and register block styles. Keep it thin.
- `theme.json` — `"$schema": "https://schemas.wp.org/trunk/theme.json"`,
  version 3.

Add `templates/`, `parts/`, `patterns/`, `styles/`, and `assets/` only as the
layers below require them. Point `.wp-env.json` `themes` at the folder and
activate it locally.

Register every new theme, including one split from an existing theme, in
`.github/workflows/build-themes.yml`. Add the theme directory with a `/**`
suffix to `on.push.paths` and add its `site:slug:path` entry to the packaging
list. Verify that the workflow produces a ZIP named after the theme slug.

## Layer 1 — theme.json

Express the design system here before touching any block.

- **Colors**: override the parent palette. Keep the parent's slugs (for
  Twenty Twenty-Five: `base`, `contrast`, `accent-1` … `accent-6`) so parent
  patterns and styles keep working; add extra slugs only for genuinely new
  roles. Set `defaultPalette: false`, and add gradients and duotones only if
  the design uses them.
- **Typography**: self-host fonts in `assets/fonts/` via `fontFace` with
  `file:./` sources; no third-party font CDNs. Define font families, a fluid
  font size scale, line heights, and letter spacing.
- **Spacing and layout**: spacing scale, `contentSize`, `wideSize`, block gap.
- **Global styles**: `styles` for color, typography, and spacing, plus
  `styles.elements` (`link` with `:hover`/`:focus`, `heading`, `h1`–`h6`,
  `button`, `caption`, `cite`).
- Prefer `settings` that constrain editors (`custom: false`,
  `customDuotone: false`, disabled controls) when the design should not drift.
- Optional site-wide alternatives belong in `styles/*.json` theme style
  variations, not in content.

Check the result on the front end and in the Site Editor before moving on.
Most of the site should already look right.

## Layer 2 — style core blocks

Style blocks through `theme.json` `styles.blocks["core/<name>"]`, including
nested `elements` and `variations` overrides of the parent's existing
variants. Reference presets (`var:preset|color|contrast`) rather than raw
values.

Only when theme.json cannot express a rule (pseudo-elements, complex
selectors, `text-wrap`, transitions), add a per-block stylesheet:

- `assets/css/blocks/core-<name>.css`, registered with
  `wp_enqueue_block_style( 'core/<name>', … )` so it loads only when that
  block renders.
- Rules use `var(--wp--preset--…)` custom properties, no raw colors or sizes.
- Global non-block rules (focus outlines, link underline offsets) may stay in
  `style.css`, kept short.

## Layer 3 — propose custom block variants

Variants are block style variations of core blocks (e.g. an "Outline pill"
`core/button`, a "Card" `core/group`, a "Kicker" `core/paragraph`). They are
how editors pick a look without custom CSS in content.

1. **Propose before building.** From the design source, list the recurring
   looks that layers 1–2 do not cover. For each, give: target block(s),
   variant name and slug, what it changes, where the design uses it, and why a
   preset or block setting is insufficient. Leave out one-off treatments.
   Present the list and wait for explicit approval; implement only what is
   approved.
2. **Implement** each approved variant as a theme.json partial in
   `styles/blocks/<slug>.json` (version 3, `"slug"`, `"title"`,
   `"blockTypes": ["core/<name>"]`, `"styles": { … }`). Use
   `register_block_style` in `functions.php` only when a variant needs a
   stylesheet that a partial cannot express.
3. Reuse variants across blocks where the same look applies instead of
   duplicating them.

Do not create patterns or block variations (`registerBlockVariation`) as a
substitute for style variants unless the task asks for patterns.

## Verify

- `npm run start -- <site-id>` and check the front page, a page, a post, the
  404, and mobile width in the browser; open the Site Editor and confirm
  the palette, fonts, sizes, and variants appear and render the same in the
  editor canvas.
- Validate every JSON file parses, and that `theme.json` uses version 3.
- Scan the theme and any content you touched for forbidden markup:

  ```sh
  grep -rnE 'wp:html|wp:freeform|<style|#[0-9a-fA-F]{3,8}\b|[0-9]px' \
    sites/<site-id>/<theme-slug>/{templates,parts,patterns} 2>/dev/null
  grep -rn 'register_block_type\|block.json' sites/<site-id>/<theme-slug>
  ```

  Explain or fix every hit. Raw values are allowed only inside `theme.json`
  preset definitions and font face declarations.
- Run `npm test` if you changed shared tooling.

## Document

- Update the site's `README.md`: theme folder, parent theme, design source
  (demo permalink or issue), and approved variants.
- Bump the theme `Version` in `style.css` on each change.
- Report to the user what each layer changed, which proposed variants were
  approved or rejected, and anything in the design you could not express
  without breaking the hard rules.
