# sein-basel.ch

- Production URL is https://sein-basel.ch.
- Local WordPress runs at http://localhost:9798.
- Production runs the stock Twenty Twenty-Five theme, so the local
  environment installs it from WordPress.org as the parent of the tracked
  [Verein SEIN theme](sein-basel/). The new theme is not deployed to
  production yet.
- SSH settings belong in the ignored root file `.env.import-local/sein-basel.ch`.
  See [the credential example](.env.import-local.example).

Run these commands from the repository root:

```sh
npm run bootstrap -- sein-basel.ch --apply
npm run start -- sein-basel.ch
npm run stop -- sein-basel.ch
npm run update -- sein-basel.ch
```

Bootstrap reads production and replaces the local database and uploads.
Production also has the `hostinger-ai-assistant` and
`hostinger-easy-onboarding` plugins active. They have no public download, so
the importer leaves them out of the local environment.

## Theme

`sein-basel/` is a block child theme of Twenty Twenty-Five (WordPress 6.7+,
PHP 7.4+). It has no build step, JavaScript, or external fonts. Design source:
the client review demo [`demos/sein-basel/index.html`](../../demos/sein-basel/index.html).

- `theme.json` carries the palette on the parent's slugs: limestone `base`,
  charcoal `contrast`, teal `accent-1`, terracotta `accent-2`, mist `accent-3`
  (and `accent-5`), white `accent-4` (button text), and rule `accent-6`.
  Custom colors, gradients, duotones, and font sizes are disabled.
- Atkinson Hyperlegible Next (variable, 200–800) is self-hosted from the demo
  for all text. Sizes: `small` (navigation), `medium` (body), `large` (lead
  text, H3, site title), `x-large` (project card titles), `xx-large` (H2,
  page titles), `display` (H1).
- Content width 43rem, wide width 82rem; root padding and section spacing use
  the demo's fluid gutter (`spacing|60`) and section rhythm (`spacing|80`).
- Core blocks styled: site title, navigation, square teal buttons (and
  outline variant), list (teal markers), separator, columns gap, quote, post
  title. Headings inherit the text color on colored bands, so the teal
  contact band only needs `accent-1` background and `base` text.
- `parts/header.html` (site title and navigation over a rule at wide width)
  and `parts/footer.html` (site title) replace the parent's parts; all
  templates come from Twenty Twenty-Five.
- Images cropped to an aspect ratio stretch to fill their container, as in
  the demo.

Approved block style variants (`styles/blocks/*.json`):

- **Projektkarte Rahmen** (`core/group`, `core/column`,
  `is-style-projekt-rahmen`): 1px terracotta border with terracotta H3, as on
  the "Ubuntu Rosental" card. Set block spacing to 0 and put the text in an
  inner group with `spacing|50` padding so the image sits flush.
- **Abschnitt mit Linie** (`core/group`, usually full width): section under a
  1px rule with `spacing|80` vertical padding, as the Projekt Ubuntu section.
- **Seitenlinie** (`core/group`, `core/column`): 1px rule on the left with
  `spacing|50` padding, as the contact address.

The "Ubuntu Rhein" card needs no variant: a column with the `accent-3`
background, block spacing 0, and the same padded inner group. The contact band
is a full-width group with `accent-1` background and `base` text.

The root theme packaging workflow builds `sein-basel.zip`; deployment to
production is a separate, manual step.

Activate the theme locally if needed:

```sh
cd sites/sein-basel.ch
npx @wordpress/env run cli wp theme activate sein-basel
```
