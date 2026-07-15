const { chromium } = require('playwright');

const URL = 'https://portavia.framer.website/';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(URL, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(3000);

  const measure = () => page.evaluate(() => {
    const el = document.querySelector('.framer-SsumL');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return { size: `${r.width.toFixed(1)}x${r.height.toFixed(1)}`, bg: cs.backgroundColor, opacity: cs.opacity, variant: el.className.match(/framer-v-\w+/)?.[0], text: el.textContent.trim() };
  });

  const spots = [
    ['background', 300, 500],
    ['nav pill', 720, 25],
    ['hero title', 250, 230],
    ['hand badge', 285, 345],
  ];
  for (const [label, x, y] of spots) {
    await page.mouse.move(x, y, { steps: 8 });
    await page.waitForTimeout(900);
    console.log(label, '→', JSON.stringify(await measure()));
  }

  // over a project card
  await page.evaluate(() => window.scrollTo(0, 3300));
  await page.waitForTimeout(1000);
  await page.mouse.move(700, 400, { steps: 8 });
  await page.waitForTimeout(900);
  console.log('project card →', JSON.stringify(await measure()));

  // over an accordion head
  await page.evaluate(() => window.scrollTo(0, 1100));
  await page.waitForTimeout(1000);
  await page.mouse.move(300, 400, { steps: 8 });
  await page.waitForTimeout(900);
  console.log('accordion →', JSON.stringify(await measure()));

  await browser.close();
})();
