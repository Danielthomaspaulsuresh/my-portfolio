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

  // check rendered photo card geometry
  const geo = await page.evaluate(() => {
    const wrap = document.getElementById('heroPhotoWrap').getBoundingClientRect();
    const slot = document.getElementById('aboutSlot').getBoundingClientRect();
    const face = document.querySelector('.travel-card__face--front').getBoundingClientRect();
    return {
      wrap: `${Math.round(wrap.width)}x${Math.round(wrap.height)} @ ${Math.round(wrap.left)},${Math.round(wrap.top)}`,
      face: `${Math.round(face.width)}x${Math.round(face.height)}`,
      slotW: Math.round(slot.width),
    };
  });
  console.log('geometry:', JSON.stringify(geo));

  // dark mode for parity with the user's screenshot
  await page.click('#themeToggle');
  await page.waitForTimeout(800);

  const steps = [0, 300, 600, 900, 1400, 1900, 2300];
  for (const y of steps) {
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT, `travel-${y}.png`) });
  }

  console.log('JS errors:', errors.length ? errors : 'none');
  await browser.close();
})();
