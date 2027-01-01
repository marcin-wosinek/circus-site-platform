---
name: audit-page
description: Audit published or local pages of a managed site for the problems clients have reported before - missing Instagram link, missing email or phone, no way to reach an event's organizer, and mobile headers or banners that push the title, price, and call to action off the first screen. Use when asked to audit, review, or check a site or page, or before handing a site over to a client.
---

# Audit page

Check pages as a visitor on a phone would see them, and report what a client
would complain about. The audit is read-only: do not submit forms, log in, or
change the site, its theme, or its content while auditing.

## Choose the pages

- Given URLs: audit those pages.
- Given a site ID: look up `productionUrl` in `sites.json` and audit
  production, unless the user asks for the local site. Start with the home
  page, then use its `internalLinks` to pick one page of each kind the site
  has: contact, event, and offer or product (workshop, massage, gift voucher).
  Prefer an upcoming event over a past one.
- List the audited pages in the report so that gaps in coverage are visible.

## Measure

From the repository root, pass one or more URLs:

```sh
node .agents/skills/audit-page/measure.mjs <url>...
```

It loads each page at 390 × 844 and prints JSON, also saved as `audit.json`
next to `mobile-first-screen.png` in `artifacts/screenshots/<page>/`. Setup is
the same as for [page screenshots](../../../README.md#page-screenshots).

Look at every screenshot. The measurements are heuristics: a `null` header, a
missing price, or an empty link list can mean that the theme's markup was not
recognized. Confirm each failure in the screenshot or the page's HTML before
reporting it. A cookie banner covering the page is itself worth reporting.

## Check

### Instagram

Most Spanish businesses use Instagram as their main channel, so visitors
expect the link.

- The header or footer of every page links to the business's own profile.
- The link names a profile. A bare `https://www.instagram.com/` is an unfilled
  placeholder and a failure.

If no account is known for the business, report a question for the client
rather than a failure.

### Contact

- An email address and a phone number are findable from every page: in the
  footer, or on a contact page linked from the menu or footer.
- Both can be tapped (`mailto:`, `tel:`). A number that appears in
  `plainTextPhones` but not in `phone` is a failure. WhatsApp (`wa.me`) is a
  good addition; an invitation to a WhatsApp group does not replace a phone
  number.
- A contact form alone is not enough.

### Event organizer

Applies to every event page, above all on sites such as `lamutable.es` where
several organizers publish events.

- The page names the organizer and gives a direct way to reach them: email,
  phone, WhatsApp, or Instagram.
- The contact belongs to that event's organizer. The site's general contact in
  the footer does not satisfy this check.

### Mobile header

- `header.height` is at most 80 px; 60–80 px is the target. Over 120 px is a
  high-severity finding.
- Navigation is a hamburger menu: `menuButton` is set and `navRows` is 0. A
  site with only one or two links may keep them visible on a single row.
- The logo fits within that height, without extra vertical padding.

### Mobile first screen

Applies to every page; price and purchase information only to offers and events.

- The title (`h1`) is fully visible in the upper half of the screen.
- Banner media leaves room for the content: title, the start of the
  description, and the main action are visible without scrolling.
- On an offer or event, the price and the button to buy, book, or sign up are
  on the first screen. Judge which entry in `actions` is the main one; a
  calendar or newsletter button does not count.
- `horizontalOverflow` is 0.

## Report

Write the report in the conversation, worst problems first:

1. One row per page and check group: pass, fail, or not applicable.
2. For each failure: the page, the measured value against the expected one,
   the consequence for a visitor, and the likely place to fix it (theme header,
   template, page content, or event data). Group a failure that a shared
   header or footer causes on every page into one finding.
3. Questions for the client, such as a missing Instagram profile or phone
   number. Never invent contact details or take them from another site.
4. Anything that could not be checked.

Do not fix anything as part of the audit. Offer to file the findings through
`write-ticket`, or to fix theme findings when the user asks.

When a client reports a kind of problem that this audit missed, offer to add
it to the checks above.
