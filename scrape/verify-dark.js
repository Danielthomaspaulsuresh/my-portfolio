const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const OUT = path.join(__dirname, 'verify');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('file:///' + path.resolve(__dirname, '..', 'index.html').replace(/\\/g, '/'), { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(2000);

  // light hero
  await page.screenshot({ path: path.join(OUT, 'v2-light-hero.png') });

  // toggle dark
  await page.click('#themeToggle');
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(OUT, 'v2-dark-hero.png') });

  // scroll to testimonials in dark
  await page.evaluate(() => document.querySelector('.testimonials').scrollIntoView());
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(OUT, 'v2-dark-testimonials.png') });

  // footer in dark
  await page.evaluate(() => document.querySelector('.footer').scrollIntoView());
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(OUT, 'v2-dark-footer.png') });

  console.log('JS errors:', errors.length ? errors : 'none');
  await browser.close();
})();
