# Inercias

Planned production URL: https://inercias.es/

Local WordPress: http://localhost:9799/ (admin: http://localhost:9799/wp-admin/).
Default local credentials: `admin` / `password`.

This is a fresh local installation using the local [Inercias theme](inercias/),
with no additional plugins or production content.

Run from the platform root:

```sh
npm run start -- inercias.es
npm run stop -- inercias.es
npm run update -- inercias.es
```

`start` creates the local installation on first use. Local uploads and import
data are ignored.

The shared `bootstrap` / `pull` commands import an existing production site;
they are not needed for this fresh installation. The domain resolves, but the
production hosting, WordPress path, and active theme have not been verified.
Before enabling imports, follow
[Adding a managed website](../../docs/adding-sites.md), verify the production
theme matches the local configuration, and fill the ignored
`.env.import-local/inercias.es` using the provided example.

## Theme

`inercias/` is a block child theme of Twenty Twenty-Five (WordPress 6.7+,
PHP 7.4+). It has no build step, JavaScript, or external fonts. Design source:
the "Petróleo y mandarina" proposal of the client review demo,
[`demos/inercias-review/festival-petroleo.html`](../../demos/inercias-review/festival-petroleo.html).

- `theme.json` carries the palette on the parent's slugs: chalk `base`, ink
  `contrast`, petrol `accent-1`, mandarin `accent-2`, eucalyptus shadow
  `accent-3`, petrol `accent-4` (focus), eucalyptus `accent-5`, and rule
  `accent-6`. Custom colors, gradients, duotones, and font sizes are disabled.
- Fonts are self-hosted from the demo: Barlow (regular only; bold is
  synthesized, as in the demo) for text and Barlow Condensed Bold for headings
  and the site title. H1 uses the uppercase `display` size; page titles use
  `xx-large`.
- Core blocks styled: site title, navigation (current page bold, thick
  underline), square petrol buttons (and outline variant), separator, details
  (ruled, bold summary), quote (mandarin rule), columns gap.
- `parts/header.html` (site title and navigation over an ink rule) and
  `parts/footer.html` (ink band with site title and tagline) replace the
  parent's parts; all templates come from Twenty Twenty-Five.

Approved block style variants (`styles/blocks/*.json`):

- **Póster** (`core/group`, `is-style-poster`): the decorative hero art. An
  eucalyptus panel with two rotated rings and a petrol/mandarin bottom bar.
  Leave the group empty.
- **Sección** (`core/group`): content section under a 1px ink rule, with large
  vertical padding.
- **Sección alterna** (`core/group`, usually full width): the same section on
  a full-width eucalyptus band.
- **Ficha** (`core/group`): the "Datos prácticos" panel, eucalyptus with a
  mandarin top bar; its H2 drops to `x-large`.
- **Franja** (`core/group`, usually full width): bold eucalyptus strip between
  rules, as under the hero.
- **Etiqueta** (`core/paragraph`): kicker with a mandarin left bar.

In the hero, the subtitle H2 uses the `x-large` font size preset. Two columns
(about 43% / 57%) give the demo's split sections.

The root theme packaging workflow builds `inercias.zip`; deployment to
production is a separate, manual step.

Activate the theme locally if needed:

```sh
cd sites/inercias.es
npx @wordpress/env run cli wp theme activate inercias
```
