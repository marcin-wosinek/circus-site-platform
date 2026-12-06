# Design — Lamutable (La Mutable)

Locked design system for the lamutable.es WordPress theme. `lamutable/theme.json`
is the canonical source of truth (WordPress reads it directly); this file is
the narrative companion — genre, macrostructure, and rationale that raw JSON
doesn't carry. Future design work reads this first; templates and patterns
defer to it. Amend intentionally — the file is the rule.

Return to the [documentation index](README.md). Localized pattern structure is
documented separately in
[LANGUAGE-PATTERNS.md](lamutable/LANGUAGE-PATTERNS.md).

## System
- Genre · playful (Valencia movement/circus/dance mutual-support association)
- Macrostructure · Ecosystem Index (front page)
- Theme · custom (vibe: "sun-warmed sand, playful movement, communal ease")
- Axes · light / geometric-sans / warm

## Tokens

[`lamutable/theme.json`](lamutable/theme.json) is the only canonical list of
token names and values. The system uses warm paper and ink neutrals, a
terracotta accent, Bricolage Grotesque for display text, Geist for body text,
a modular type scale, and a named spacing scale.

Do not copy token values into documentation or patterns. Reference presets by
name. If a required preset does not exist, add it to `theme.json` first and
document only the design rationale here.

## CTA voice
- Primary · `core/button` default — filled accent background, ink text, pill
  radius (999px), `sm`/`lg` padding rhythm, weight 600 on the display face.
  Hover inverts to ink background / paper text.
- Secondary · `core/button` "Outline" variation — transparent background,
  1.5px solid ink border, same pill radius.
- Focus ring · `focus` accent color, 2px solid, 3px offset — never animated in.

## Typography voice
- Headings: Bricolage Grotesque, weight 700, tracking -0.02em, tight
  line-height (1.08) — geometric-sans, matches the "playful movement" axis.
- Body: Geist, base line-height 1.6.
- Links: accent color, underlined, ink on hover/focus.

## Header (template part · locked 2026-07-25)
- Nav archetype · N7 brutal slab, softened for the playful genre: full-width
  bar, 2px solid ink border-bottom, no shadow / blur / rounded slab corners.
  The only curve in the header is the CTA pill (locked CTA voice).
- Logo · `lamutable/assets/images/logo.png` — the stacked LA/MUTA/-BLE
  wordmark, re-cut from the brand JPG as a transparent PNG in ink
  (`oklch(20% 0.015 40)`) so it sits directly on any paper tone. 5.5rem tall
  on desktop, 4rem ≤ 781px. Links home.
- Nav voice · Bricolage Grotesque 600, `sm`, uppercase, 0.08em tracking
  (set in `theme.json` → `styles.blocks.core/navigation`). Spanish header:
  Quiénes somos · Proyectos · Eventos; "Contacto" is the filled-pill CTA.
  The separate English header uses About us · Projects · Events with
  "Contact" as its CTA, and its logo links to `/en/` (added 2026-08-13).
- Contact CTA · preserve the button group's natural width in the header flex
  row and keep its label on one line in both languages.
- States · hover/focus/current = accent underline (0.14em thick, 0.4em
  offset); active = accent text; focus ring = 2px `focus`, 3px offset.
- Mobile · core/navigation overlay menu (paper background, ink text) below
  600px; slab border carried onto the open overlay's edge.
- Files · Spanish pattern `lamutable/patterns/header.php` →
  `lamutable/parts/header.html`; English pattern
  `lamutable/patterns/header-en.php` → `lamutable/parts/header-en.html`;
  slab CSS in `lamutable/style.css` § Header slab.
  See [LANGUAGE-PATTERNS.md](lamutable/LANGUAGE-PATTERNS.md) for the convention
  used by all localized patterns.
- Fonts now self-hosted: latin-subset variable woff2 for both families in
  `lamutable/assets/fonts/`, registered via `fontFace` in `theme.json` —
  no Google Fonts request at runtime.

## Footer (template part · locked 2026-07-26)
- Footer archetype · Ft5 statement (playful cluster). Ft8 marquee was the
  genre default but needs animation — rejected under the locked motion
  stance; Ft3 columns rejected (3 links is not a sitemap).
- Slab · 2px solid ink border-top, mirroring the header slab — the page
  opens and closes with the same rule. No shadow / blur / rounding.
- Statement · "Movimiento en común." — one closing display sentence
  (Bricolage 700, `2xl` fluid, -0.02em, lh 1.08, max 28ch). Copy derived
  from the association's own description, not invented.
- Meta row · hairline (1px `rule`) above; "Asociación La Mutable" wordmark
  left (Bricolage 600, `sm`), nav links right: Quiénes somos ·
  Colaboraciones · Contacto. Links inherit the locked nav voice
  (theme.json core/navigation) and the header's accent-underline states,
  now shared via `.site-header, .site-footer` selectors in style.css.
- Legal · `© {year} Asociación La Mutable · Valencia`, muted `xs`; year is
  dynamic (`date_i18n`) in the pattern.
- Mobile · meta row wraps to a stack; links stay single-line (nowrap per
  item, wrap between items). Verified 320/375/1280, no horizontal scroll.
- Files · pattern `lamutable/patterns/footer.php` (dynamic URLs, i18n) →
  `parts/footer.html`; slab CSS in `lamutable/style.css` § Footer slab.
- Note · preset CSS vars kebab-case digit slugs: `2xl` → 
  `--wp--preset--font-size--2-xl`, `2xs` → `--wp--preset--spacing--2-xs`.
  Two wrong references (theme.json h2, style.css nav padding) were fixed
  2026-07-26; always use the kebab form in hand-written CSS.

## Main region · color journey (locked 2026-07-26)
- The `<main>` background moves; the chrome doesn't. Header and footer stay
  on base `paper` — the 2px ink slabs frame the journey, they never join it.
- Per-page sequence (bands are `core/group` blocks with preset backgrounds):
  `paper` hero → `paper-2` → `accent-tint` wash → `ink` inversion → `paper`
  before the footer slab. Shorter pages drop rungs but keep the order —
  never jump straight from `paper` to `ink` without a warmer step between.
- Limits · max one `accent-tint` band and one `ink` inversion per page.
  The inversion is the statement/CTA moment: `paper` text on `ink` carries
  the ≈13:1 contrast; `accent` on `ink` is for large display type and
  decoration only, never body copy.
- Gradients · only the two named presets (`hero-wash`, `warm-wash`), used as
  band entries — not stacked, not layered, no new gradients without adding
  a preset first. Static CSS; no animated or scroll-driven color (locked
  motion stance).
- Rule-weight hierarchy · inside `<main>`, dividers are hairlines only
  (1px `rule` / `rule-2`). The 2px ink weight belongs to the chrome slabs
  exclusively.

## Front page (revised 2026-12-06)
- Content is managed on the page assigned as the static homepage (and its
  English translation) with the stock `page` / `page-en` templates; there is
  no theme-owned homepage pattern or homepage-only CSS.
- Composition (core blocks only, theme 0.1.4):
  - Split hero · wide `core/columns` (40/60): the footer statement
    ("Movimiento en común." / "Movement in common.") at `display` size, the
    intro paragraph and the calendar button on the left; a large, lightly
    cropped (5:4) candid Minifesti photo on the right, so no text sits over
    faces or hands. Columns stack on mobile.
  - Next events · wide `core/columns` (2:1): the lead event as a 16:9 photo
    with a muted `sm` date and an `xl` ink title underneath; the secondary
    event in an `event-tile` group (artwork when available).
  - Past events · the `lamutable/past-events` display pattern, wide.
- The page title remains the H1 above the hero; dropping it would need a
  title-less template, which the theme does not provide.

## Fair event document (locked 2026-08-05)
- Template · `single-fair_event.html`, selected by WordPress only for the
  `fair_event` post type (whose public rewrite base is `/fair-events/`); other
  posts retain their existing template.
- Structure · shared header → paper document (title, optional 3:2 featured
  image, post content) → shared footer. The reusable document layout lives in
  `patterns/single-fair-event.php`; the template stays thin.
- Metadata · no author/byline. Fair-event documents speak for La Mutable,
  rather than presenting the WordPress account that entered the content.
- Tokens · existing `paper` and spacing presets only; no new visual token or
  CSS rule was introduced.

## Past events list (locked 2026-10-25, compacted 2026-12-06)
- Source · `fair-events/events-list` block with `timeFilter: "past"`,
  `displayPattern: "lamutable/past-events"`, placed on both homepages under
  the "Eventos pasados" / "Past Events" heading.
  The list is dynamic; no overlay titles on tinted photos.
- Row · small 4:3 thumbnail (6rem) beside a quiet title and muted date — no
  overlay, tint, or card chrome. Events with no image at all collapse to a
  title-and-date row separated by a `rule-2` hairline.
- Title · `base`, weight 600 (lighter than the locked 700 heading voice so the
  list reads quietly), ink, accent underline on hover/focus only.
- Layout · two-column grid (`columnCount: 2`, 18rem minimum, one column on
  mobile), `md` row gap, 6 most recent. Replaces the earlier 16:9 photo grid,
  whose tall cards left large gaps between entries.
- Image source · featured image; when an event has none, the first content
  image (`wp-image-<id>`) via a filter scoped to `past-events__image`, so the
  single event document is unaffected.
- Pattern · `lamutable/past-events` ("La Mutable · Eventos pasados") is in
  the `fair-events` pattern category; the events-list "Display Pattern"
  picker lists only that category, so any other category shows it as
  unavailable in the editor. `style.css` repeats the two-column grid rule
  because the block's server-rendered editor preview omits WordPress's
  generated layout CSS.
- Files · `lamutable/patterns/past-events.php`, fallback in
  `lamutable/functions.php`, CSS in `lamutable/style.css` § Past events.

## Event tile block style (locked 2026-12-06)
- Definition · `lamutable/styles/event-tile.json`, a `core/group` block style
  ("Tarjeta de evento") registered from theme.json partials; insert it with
  the `lamutable/event-tile` / `lamutable/event-tile-en` patterns.
- Tile · `paper-2` panel, 1px `rule` hairline, `lg` padding, `md` gap;
  artwork (4:3 in the patterns) above an `xl` linked title. Without artwork
  the panel and title alone still read as a tile.
- Title link · ink, no underline at rest; accent underline on hover and
  focus-visible only, matching the event-title voice elsewhere.
- Custom `css` in the style must use one selector per rule: WordPress's
  scoping breaks comma-separated selectors.

## Motion stance
- None yet. Static block theme, no build step, no JS animation layer.
- If motion is introduced later, keep it CSS-only (`transform`/`opacity`),
  respect `prefers-reduced-motion`, and record the decision here.

## Exports
`lamutable/theme.json` **is** the export — WordPress block themes consume it
natively (`settings.color.palette`, `settings.typography.fontFamilies` /
`fontSizes`, `settings.spacing.spacingSizes`). No `tokens.css` / Tailwind /
DTCG export is needed unless a non-WordPress consumer of this brand system
shows up later.

## Notes
- No designer on the team — the enforced implementation rules are maintained
  in [AGENTS.md](AGENTS.md); this file records design decisions rather than
  repeating those rules.
- Style variations (`lamutable/styles/*.json`) may explore alternate
  palettes/pairings, but the palette above is the default, locked look.
- Source brief: 2026-07-25 front-page redesign for La Mutable, a Valencia
  circus/dance/movement mutual-support association (`.hallmark/log.json`).

## Minifesti social artwork · 16 November 2026

The 22 November Event Kit v03 uses the WhatsApp footer arrangement for all
five Instagram images: original logo left, short venue line and orange booking
line on the right. This campaign decision is separate from the theme footer.
See [the kit review](campaigns/minifesti/editions/2026-11-22/event-kit/v04/review.md).
