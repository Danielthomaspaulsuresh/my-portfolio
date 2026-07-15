const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('file:///' + path.resolve(__dirname, '..', 'index.html').replace(/\\/g, '/'), { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);

  // over plain background
  await page.mouse.move(300, 500, { steps: 8 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(__dirname, 'verify', 'cursor-default.png'), clip: { x: 150, y: 380, width: 320, height: 240 } });

  // over a project card
  await page.evaluate(() => document.querySelector('.project-card').scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(1200);
  await page.mouse.move(720, 450, { steps: 8 });
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(__dirname, 'verify', 'cursor-big.png'), clip: { x: 560, y: 290, width: 320, height: 320 } });

  // size check
  const sizes = await page.evaluate(() => {
    const d = document.getElementById('cursorDot').getBoundingClientRect();
    return `${d.width}x${d.height}`;
  });
  console.log('dot over project card:', sizes);
  console.log('JS errors:', errors.length ? errors : 'none');
  await browser.close();
})();
