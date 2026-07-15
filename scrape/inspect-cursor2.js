const { chromium } = require('playwright');
const path = require('path');

const URL = 'https://portavia.framer.website/';
const OUT = path.join(__dirname, 'shots');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(URL, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(3000);

  // snapshot positions of all small elements, indexed
  const snapshot = () => page.evaluate(() => {
    const list = [];
    document.querySelectorAll('div, span, p').forEach((el, i) => {
      const r = el.getBoundingClientRect();
      if (r.width > 2 && r.width < 300 && r.height > 2 && r.height < 300) {
        list.push({ i, left: Math.round(r.left), top: Math.round(r.top) });
      }
    });
    return list;
  });

  await page.mouse.move(300, 500, { steps: 10 });
  await page.waitForTimeout(1000);
  const a = await snapshot();

  await page.mouse.move(900, 300, { steps: 10 });
  await page.waitForTimeout(1000);
  const b = await snapshot();

  const mapA = new Map(a.map((e) => [e.i, e]));
  const movers = b.filter((e) => {
    const prev = mapA.get(e.i);
    return prev && (Math.abs(prev.left - e.left) > 200 || Math.abs(prev.top - e.top) > 100);
  });
  console.log('moved with mouse (indices):', JSON.stringify(movers));

  // detail of movers
  if (movers.length) {
    const detail = await page.evaluate((indices) => {
      const els = document.querySelectorAll('div, span, p');
      return indices.map((i) => {
        const el = els[i];
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return {
          tag: el.tagName, cls: (el.className || '').toString(),
          html: el.outerHTML.slice(0, 350),
          size: `${Math.round(r.width)}x${Math.round(r.height)}`,
          pos: cs.position, bg: cs.backgroundColor, br: cs.borderRadius,
          z: cs.zIndex, blend: cs.mixBlendMode, text: el.textContent.trim().slice(0, 40),
        };
      });
    }, movers.map((m) => m.i));
    console.log(JSON.stringify(detail, null, 2));
  }

  // also check cursor:none anywhere
  const cursorNone = await page.evaluate(() => {
    const els = [...document.querySelectorAll('*')].filter((el) => getComputedStyle(el).cursor === 'none');
    return els.length;
  });
  console.log('elements with cursor:none =', cursorNone);

  // hover a project card with screenshot to see visual cursor
  await page.evaluate(() => window.scrollTo(0, 3300));
  await page.waitForTimeout(1000);
  await page.mouse.move(700, 400, { steps: 8 });
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(OUT, 'cursor-card2.png'), clip: { x: 450, y: 150, width: 520, height: 520 } });

  await browser.close();
})();
