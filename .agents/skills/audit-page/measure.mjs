import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

const viewport = { width: 390, height: 844 };

// Runs in the browser, scrolled to the top of the page.
function measurePage() {
  const clean = (text) => (text ?? '').replace(/\s+/g, ' ').trim();
  const box = (element) => {
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    return {
      top: Math.round(rect.top),
      bottom: Math.round(rect.bottom),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    };
  };
  const visible = (element) =>
    element.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
    element.getBoundingClientRect().height > 0;
  const onFirstScreen = ({ top, bottom }) => top >= 0 && bottom <= innerHeight;
  const header = document.querySelector(
    'header.wp-block-template-part, body > header, .wp-site-blocks > header, [role="banner"]',
  ) ?? document.querySelector('header:not(main header, article header)')
    // Some themes render their template parts as plain divs.
    ?? [...document.querySelectorAll('.wp-block-template-part')].find(
      (element) => !element.closest('main') && element.getBoundingClientRect().top <= 0
        && element.querySelector('nav, .wp-block-site-logo, .wp-block-site-title'),
    );
  const main = document.querySelector('main') ?? document.body;
  const area = (element) => {
    if (header?.contains(element)) return 'header';
    const inFooter = element.closest('footer:not(main footer, article footer)')
      || (main !== document.body
        && main.compareDocumentPosition(element) === Node.DOCUMENT_POSITION_FOLLOWING);
    return inFooter ? 'footer' : 'content';
  };
  const links = (test) => [...document.querySelectorAll('a[href]')]
    .filter((link) => test(link.href))
    .map((link) => ({
      href: link.href,
      label: clean(link.textContent) || link.getAttribute('aria-label') || '',
      area: area(link),
      visible: visible(link),
    }));
  const host = (href) => URL.canParse(href) ? new URL(href).hostname.replace(/^www\./, '') : '';
  const text = document.body.innerText;

  const logo = header && [...header.querySelectorAll('img, svg')]
    .filter((image) => visible(image) && !image.closest('button, .wp-block-social-links'))[0];
  const navLinks = header
    ? [...header.querySelectorAll('nav a[href]')].filter(visible)
    : [];
  const menuButton = header && [...header.querySelectorAll(
    '.wp-block-navigation__responsive-container-open, button[aria-expanded], button[aria-controls], button[aria-haspopup]',
  )].find((button) => visible(button) && !button.closest('.wp-block-navigation-submenu'));

  const h1 = [...document.querySelectorAll('h1')].find(
    (element) => visible(element) && !header?.contains(element),
  );
  const actions = [...main.querySelectorAll(
    'a.wp-block-button__link, a.wp-element-button, button, input[type="submit"]',
  )]
    .filter((element) => visible(element) && !header?.contains(element))
    .map((element) => ({
      label: clean(element.textContent || element.value || element.ariaLabel),
      href: element.href ?? null,
      ...box(element),
      onFirstScreen: onFirstScreen(element.getBoundingClientRect()),
    }));

  const pricePattern = /(?:€|CHF|EUR)\s?\d+|\d+(?:[.,]\d{1,2})?\s?(?:€|CHF|EUR|euros?)/i;
  const prices = [];
  const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!pricePattern.test(node.data) || !visible(node.parentElement)) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const rect = range.getBoundingClientRect();
    prices.push({
      text: clean(node.data).slice(0, 100),
      top: Math.round(rect.top),
      onFirstScreen: onFirstScreen(rect),
    });
  }

  const images = [...main.querySelectorAll('img, video, .wp-block-cover')]
    .filter(visible)
    .map((element) => ({ element: element.tagName.toLowerCase(), ...box(element) }))
    .filter(({ top, height }) => top < innerHeight && height >= innerHeight * 0.25);

  const headerBox = box(header);
  return {
    title: document.title,
    language: document.documentElement.lang,
    header: header && {
      ...headerBox,
      screenShare: Number((headerBox.height / innerHeight).toFixed(2)),
      position: getComputedStyle(header).position,
      logo: box(logo),
      visibleNavLinks: navLinks.length,
      navRows: new Set(navLinks.map((link) => box(link).top)).size,
      menuButton: menuButton
        ? { label: menuButton.ariaLabel || clean(menuButton.textContent), ...box(menuButton) }
        : null,
    },
    h1: h1 ? { text: clean(h1.textContent), ...box(h1) } : null,
    largeMediaOnFirstScreen: images,
    actions: actions.slice(0, 20),
    prices: prices.slice(0, 20),
    horizontalOverflow: Math.max(0, document.documentElement.scrollWidth - innerWidth),
    instagram: links((href) => host(href) === 'instagram.com'),
    email: links((href) => href.startsWith('mailto:')),
    phone: links((href) => href.startsWith('tel:')),
    whatsapp: links((href) => ['wa.me', 'api.whatsapp.com', 'chat.whatsapp.com'].includes(host(href))),
    plainTextEmails: [...new Set(text.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g) ?? [])],
    plainTextPhones: [...new Set(text.match(/\+\d[\d ().-]{7,}\d|\b[6789]\d{2}(?:[ .-]?\d{3}){2}\b|\b[6789]\d{2}(?:[ .-]?\d{2}){3}\b/g) ?? [])],
    internalLinks: [...new Set(links((href) => URL.canParse(href) && new URL(href).origin === location.origin)
      .map(({ href }) => href.split('#')[0]))].slice(0, 80),
  };
}

const urls = process.argv.slice(2);
if (!urls.length || urls.some((url) => !URL.canParse(url) || !/^https?:$/.test(new URL(url).protocol))) {
  console.error('Usage: node .agents/skills/audit-page/measure.mjs <http-or-https-url>...');
  process.exit(1);
}

const browser = await chromium.launch();
const queue = [...urls];

async function auditQueuedPages() {
  while (queue.length) {
    const address = queue.shift();
    const url = new URL(address);
    const page = await browser.newPage({
      viewport, isMobile: true, hasTouch: true, ignoreHTTPSErrors: url.hostname.endsWith('.localhost'),
    });
    try {
      const response = await page.goto(url.href, { waitUntil: 'load' });
      if (!response?.ok()) throw new Error(`HTTP ${response?.status() ?? 'no response'}`);
      await page.evaluate(() => document.fonts.ready.then(() => true));
      const name = `${url.host}${url.pathname}${url.search}`
        .replace(/[^a-z0-9._-]+/gi, '-').replace(/-+$/, '');
      const directory = resolve('artifacts/screenshots', name);
      await mkdir(directory, { recursive: true });
      const screenshot = resolve(directory, 'mobile-first-screen.png');
      await page.screenshot({ path: screenshot, animations: 'disabled' });
      const result = { url: page.url(), viewport, screenshot, ...await page.evaluate(measurePage) };
      await writeFile(resolve(directory, 'audit.json'), `${JSON.stringify(result, null, 2)}\n`);
      console.log(JSON.stringify(result, null, 2));
    } catch (error) {
      console.error(`Audit failed for ${url.href}: ${error.message}`);
      process.exitCode = 1;
    } finally {
      await page.close();
    }
  }
}

try {
  // A few pages at a time: faster than one by one, without loading production heavily.
  await Promise.all(Array.from({ length: 3 }, auditQueuedPages));
} finally {
  await browser.close();
}
