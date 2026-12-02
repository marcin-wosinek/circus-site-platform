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

The homepage is managed in `content-publish.json`. Its three-paragraph Spanish
introduction is exported to `content/pages/homepage/`. After editing the local
page, refresh the tracked artifact from the platform root:

```sh
npm run content:export -- ahoraquehacemos.com --key homepage
```

The shared `bootstrap` / `pull` commands import an existing production site;
they are not needed for this fresh installation. Production hosting, WordPress
path, and active theme have not been verified. Before enabling imports, follow
[Adding a managed website](../../docs/adding-sites.md), verify the production
theme matches the local configuration, and fill the ignored
`.env.import-local/ahoraquehacemos.com` using the provided example.

## Theme

The `ahoraquehacemos/` theme (0.2.0) requires WordPress 6.7+ and PHP 7.4+ and
has no build step, external fonts, JavaScript, or plugin dependencies.

- `theme.json` exposes the brand kit's `visual.json` palette (paper, ink, olive,
  light olive, ochre, sand, terracotta) plus a derived `sand-light` tint
  (`#F5ECE2`) for text sections: ink on full sand is only 3.8:1. Georgia is the
  heading serif and the system sans-serif the body, as the kit proposes.
- Ink (6.4:1 on paper) carries headings, body text, buttons, and focus
  outlines; olive (4.65:1) is used for links on paper only. Ochre, terracotta,
  and light olive are decorative and never carry text.
- Block styles: **Pincelada** (heading, separator) draws the ochre brushstroke
  from the lockup; **Etiqueta** (paragraph) gives widely spaced uppercase labels.
- `assets/images/logo-lockup.jpg` is a copy of the kit's
  `assets/logos/logo-reference.jpg`, shown unmodified on the paper background
  in the `ahoraquehacemos/hero` pattern. Replace it when the transparent and
  small-size lockups are delivered. The header and footer use the site title as
  text because the lockup's small lines are not legible at header size.

After starting the environment, activate the theme locally if needed:

```sh
cd sites/ahoraquehacemos.com
npx @wordpress/env run cli wp theme activate ahoraquehacemos
```

The front page renders the hero pattern (lockup, headline, supporting line, and
an anchor to upcoming encounters), the introduction with the homepage body via
the Post Content block (managed by `content-publish.json`), and the empty
encounters state. Hero wording comes from the brand kit's `visual.json`
style-sheet copy; the footer repeats the two lines of the lockup
(`terminology.json`). The introduction heading, navigation labels, and empty
state are carried over from the earlier draft and await confirmation.

Edit theme sections in Appearance → Editor and page copy in Pages. Site Editor
overrides are stored in the local database and can mask later file changes;
clear the relevant template customization to return to the version in Git.
Theme templates are separate from content export.

Page, single, archive/index, and 404 templates share the header and footer.
There are no invented event details, booking links, or contact addresses. Add
verified encounters and contact details when supplied. Production has not been
changed.
