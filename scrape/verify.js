const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const OUT = path.join(__dirname, 'verify');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('file:///' + path.resolve(__dirname, '..', 'index.html').replace(/\\/g, '/'), { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(2500);

  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));

  const total = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < total; y += 450) {
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await page.waitForTimeout(150);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(1000);

  const finalH = await page.evaluate(() => document.body.scrollHeight);
  let i = 0;
  for (let y = 0; y < finalH; y += 900) {
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT, `local-${String(i).padStart(2, '0')}.png`) });
    i++;
  }
  console.log(`Captured ${i} local sections, height ${finalH}px`);
  console.log('JS errors:', errors.length ? errors : 'none');

  // mobile check
  const mpage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await mpage.goto('file:///' + path.resolve(__dirname, '..', 'index.html').replace(/\\/g, '/'), { waitUntil: 'networkidle' });
  await mpage.waitForTimeout(2000);
  await mpage.screenshot({ path: path.join(OUT, 'local-mobile.png') });

  await browser.close();
})();
