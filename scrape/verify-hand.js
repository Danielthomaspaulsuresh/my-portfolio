const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('file:///' + path.resolve(__dirname, '..', 'index.html').replace(/\\/g, '/'), { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);

  const badge = page.locator('#heroHand');
  await badge.screenshot({ path: path.join(__dirname, 'verify', 'hand-1-icon.png') });

  // wait for the 3s swap to "Hi!"
  await page.waitForTimeout(3000);
  await badge.screenshot({ path: path.join(__dirname, 'verify', 'hand-2-hi.png') });

  // and back to the hand
  await page.waitForTimeout(3000);
  await badge.screenshot({ path: path.join(__dirname, 'verify', 'hand-3-icon.png') });

  console.log('JS errors:', errors.length ? errors : 'none');
  await browser.close();
})();
