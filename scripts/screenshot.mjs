import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';

const profiles = {
  desktop: { viewport: { width: 1440, height: 1000 } },
  mobile: {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  },
};

export async function capture(url, outputDirectory, layouts = Object.keys(profiles), prefix = '') {
  const pageName = [url.host, url.pathname, url.search, url.hash]
    .join('')
    .replace(/[^a-z0-9._-]+/gi, '-')
    .replace(/-+$/, '');
  const destination = resolve(outputDirectory ?? 'artifacts/screenshots', prefix ? '.' : pageName);
  await mkdir(destination, { recursive: true });

  const browser = await chromium.launch();
  try {
    for (const name of layouts) {
      const options = profiles[name];
      const page = await browser.newPage(options);
      try {
        const response = await page.goto(url.href, { waitUntil: 'load' });
        if (!response?.ok()) {
          throw new Error(`Navigation returned HTTP ${response?.status() ?? 'no response'}`);
        }
        const file = resolve(destination, `${prefix}${name}.png`);
        await page.screenshot({ path: file, fullPage: true, animations: 'disabled', timeout: 30_000 });
        console.log(file);
      } catch (error) {
        throw new Error(`${name}: ${error.message}`, { cause: error });
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [address, outputDirectory, ...extra] = process.argv.slice(2);
  const url = address && URL.canParse(address) ? new URL(address) : null;
  if (!url || !['http:', 'https:'].includes(url.protocol) || extra.length) {
    console.error('Usage: npm run screenshot -- <http-or-https-url> [output-directory]');
    process.exitCode = 1;
  } else {
    try {
      await capture(url, outputDirectory);
    } catch (error) {
      console.error(`Screenshot failed for ${url.href}: ${error.message}`);
      process.exitCode = 1;
    }
  }
}
