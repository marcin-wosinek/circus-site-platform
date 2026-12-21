# Ahora que hacemos

Planned production URL: https://ahoraquehacemos.com/

Local WordPress: http://localhost:9796/ (admin: http://localhost:9796/wp-admin/).
Default local credentials: `admin` / `password`.

This is a fresh local installation using the local
[Ahora que hacemos block theme](ahoraquehacemos/), with no additional plugins
or production content. The theme follows the draft content brand kit 0.1.0 in
the private `event-content-studio` repository
(`brands/ahoraquehacemos/`); it does not imply brand approval. The older kit in
[`brand/`](brand/README.md) is deprecated reference only.

Run from the platform root:

```sh
npm run start -- ahoraquehacemos.com
npm run stop -- ahoraquehacemos.com
npm run update -- ahoraquehacemos.com
```

`start` creates the local installation on first use. The shared local email
safeguard is mounted automatically. Local uploads and import data are ignored.

The homepage is managed in `content-publish.json`. Its hero and "Sobre nosotros"
sections are exported to `content/pages/homepage/`. After editing the local
page, refresh the tracked artifact from the platform root:

```sh
LOCAL_HTTPS=1 npm run content:export -- ahoraquehacemos.com --key homepage
```

The shared `bootstrap` / `pull` commands import an existing production site;
they are not needed for this fresh installation. Production hosting, WordPress
path, and active theme have not been verified. Before enabling imports, follow
[Adding a managed website](../../docs/adding-sites.md), verify the production
theme matches the local configuration, and fill the ignored
`.env.import-local/ahoraquehacemos.com` using the provided example.

## Theme

The `ahoraquehacemos/` theme (0.4.1) requires WordPress 6.7+ and PHP 7.4+ and
has no build step, external fonts, JavaScript, or plugin dependencies. It
reproduces the "1 · Presentación" stage of the client review prototype in
[`demos/ahoraquehacemos-website/`](../../demos/ahoraquehacemos-website/) using
core blocks; stages 2 and 3 (encounters, activities) are not built yet.

- `theme.json` carries the prototype's palette (paper, ink `#383C28`, olive
  `#4A5034`, sand, ochre, mist, line), Georgia headings over a system
  sans-serif body, heading sizes, the olive pill button, and a 76rem wide
  width. `style.css` only holds what theme.json cannot express.
- Block style **Arco** (image) gives the arched hero photo; the round logo uses
  the core **Redondeado** image style.
- Block style variations in `styles/blocks/`:
  - **Sección con línea** (`section-rule`, group) — thin top rule, large
    vertical padding, no outer margin.
  - **Perfiles** (`profiles`, columns) — spacing for profile columns, with
    rounded photo corners and spacing above the names inside it.
- Patterns (category *Ahora que hacemos*), all built from core blocks:
  - `ahoraquehacemos/hero` — heading, introduction and button beside an
    arched photo with a caption.
  - `ahoraquehacemos/side-heading` — section under a thin rule with a large
    heading on the left and text on the right.
  - `ahoraquehacemos/facilitators` — a **Sección con línea** group holding a
    heading and **Perfiles** columns: three profiles with a 3:2 photo, the
    name linked to the person's page, and short text; ships with placeholders.
  - `ahoraquehacemos/contact` — full-width sand band anchored at `#contacto`.
    It is rendered by the footer part, so it closes every page, as in the
    prototype.
  - `ahoraquehacemos/header` (not in the inserter) — logo, navigation and Instagram link; used
    by the header part because the logo URL comes from the theme.
- `assets/images/logo-horizontal.png` (header) and `assets/images/logo-symbol.png`
  (contact band) are the logos from `event-content-studio`;
  `assets/images/movimiento.jpg` is a reduced copy of the prototype photo used
  as the hero pattern's default image.

The front page template renders only the Post Content block between the
header and footer. The homepage page itself (managed by `content-publish.json`)
holds the hero and "Sobre nosotros" sections, inserted from the patterns; its
hero photo is the media-library upload `2026/12/movimiento.jpg`, packaged with
the export. The site runs locally over HTTPS, so export with
`LOCAL_HTTPS=1 npm run content:export -- ahoraquehacemos.com --key homepage`;
without it the `{{SITE_URL}}` substitution and image packaging fail.

All copy comes from the prototype. "Correo de contacto pendiente de confirmar"
is the prototype's placeholder, and the hero caption marks the photo as
illustrative; replace both when the client supplies the address and photos.

After starting the environment, activate the theme locally if needed:

```sh
cd sites/ahoraquehacemos.com
npx @wordpress/env run cli wp theme activate ahoraquehacemos
```

Edit theme sections in Appearance → Editor and page copy in Pages. Site Editor
overrides are stored in the local database and can mask later file changes;
clear the relevant template customization to return to the version in Git.
Theme templates are separate from content export.

Page, single, archive/index, and 404 templates share the header and footer
(including the contact band). There are no invented event details, booking
links, or contact addresses. Production has not been changed.
