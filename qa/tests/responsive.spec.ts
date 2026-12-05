import { mkdir } from 'node:fs/promises';
import { test, expect } from '@playwright/test';

const widths = [320, 360, 375, 390, 414, 768, 1440];
const pages = [
  ['home', '/'],
  ['listing', '/bangles'],
  ['hair-accessories', '/hair-accessories'],
  ['about', '/about'],
  ['gifts', '/gifts'],
  ['offers', '/offers'],
  ['product', '/product/temple-bloom-bridal-set'],
  ['custom-order', '/custom-order'],
  ['checkout', '/checkout'],
  ['class', '/class'],
  ['track-order', '/track-order'],
  ['studio-login', '/admin/login'],
] as const;

test('key pages fit EN and TA at required widths without fixed overlap', async ({ page }) => {
  test.setTimeout(600_000);
  await mkdir('qa/screenshots', { recursive: true });
  const consoleErrors: string[] = [];
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('pageerror', error => consoleErrors.push(error.message));

  for (const lang of ['en', 'ta']) {
    for (const width of widths) {
      for (const [slug, url] of pages) {
        await page.setViewportSize({ width, height: 900 });
        await page.context().clearCookies();
        await page.context().addCookies([{ name: 'jaya-lang', value: lang, url: 'http://127.0.0.1:3111' }]);
        await page.goto(url);
        await page.waitForLoadState('networkidle');

        const dimensions = await page.evaluate(() => ({
          body: document.body.scrollWidth,
          viewport: document.documentElement.clientWidth,
        }));
        expect(dimensions.body, `${lang} ${width}px ${slug} horizontal overflow`)
          .toBeLessThanOrEqual(dimensions.viewport + 1);

        const announcementCount = await page.locator('.announcement-bar').count();
        expect(announcementCount, `${lang} ${width}px ${slug} announcement bar removed`).toBe(0);

        const overlap = await page.evaluate(() => {
          const fixed = [
            ...document.querySelectorAll(
              '.bottom-nav,.chat-launch,.custom-bar,.mobile-sticky-action,.floating-whatsapp-btn,.floating-offers-pill'
            ),
          ]
            .filter(element => {
              const style = getComputedStyle(element);
              return style.display !== 'none' && style.position === 'fixed';
            })
            .map(element => {
              const rect = element.getBoundingClientRect();
              return { name: (element as HTMLElement).className, left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
            });

          // Also include fixed ancestor wrappers for WhatsApp & Offers pill
          const floatNodes = [
            ...document.querySelectorAll('.bottom-nav,.chat-launch,.custom-bar,.floating-whatsapp-wrap,.floating-offers-anchor'),
          ]
            .filter(element => getComputedStyle(element).display !== 'none')
            .map(element => {
              const rect = element.getBoundingClientRect();
              return { name: (element as HTMLElement).className, left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
            });

          for (let i = 0; i < floatNodes.length; i++) {
            for (let j = i + 1; j < floatNodes.length; j++) {
              const a = floatNodes[i], b = floatNodes[j];
              if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) {
                return `${a.name} overlaps ${b.name}`;
              }
            }
          }
          for (let i = 0; i < fixed.length; i++) {
            for (let j = i + 1; j < fixed.length; j++) {
              const a = fixed[i], b = fixed[j];
              if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) {
                return `${a.name} overlaps ${b.name}`;
              }
            }
          }
          const ribbon = document.querySelector('.corner-ribbon-anchor')?.getBoundingClientRect();
          if (ribbon) {
            for (const sel of ['.header-actions', '.mobile-menu']) {
              const node = document.querySelector(sel);
              if (!node) continue;
              const style = getComputedStyle(node);
              if (style.display === 'none') continue;
              const r = node.getBoundingClientRect();
              if (ribbon.left < r.right && ribbon.right > r.left && ribbon.top < r.bottom && ribbon.bottom > r.top) {
                return `corner-ribbon overlaps ${sel}`;
              }
            }
          }
          return null;
        });
        expect(overlap, `${lang} ${width}px ${slug} fixed element overlap`).toBeNull();

        if (width === 375 || width === 1440) {
          await page.screenshot({ path: `qa/screenshots/${slug}-${lang}-${width}.png`, fullPage: true, animations: 'disabled' });
        }
      }
    }
  }

  expect(consoleErrors, `browser console errors: ${consoleErrors.join(' | ')}`).toEqual([]);
});
