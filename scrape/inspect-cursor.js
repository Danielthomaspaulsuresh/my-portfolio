const { chromium } = require('playwright');
const path = require('path');

const URL = 'https://portavia.framer.website/';
const OUT = path.join(__dirname, 'shots');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(URL, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(3000);

  // body cursor style + look for custom cursor elements
  const probe = async (label) => {
    const r = await page.evaluate(() => {
      const out = { bodyCursor: getComputedStyle(document.body).cursor, candidates: [] };
      document.querySelectorAll('div, span').forEach((el) => {
        const cs = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        if ((cs.position === 'fixed' || cs.position === 'absolute') &&
            rect.width > 4 && rect.width < 220 && rect.height > 4 && rect.height < 220 &&
            parseInt(cs.zIndex) > 50 && cs.pointerEvents === 'none') {
          out.candidates.push({
            cls: (el.className || '').toString().slice(0, 50),
            size: `${Math.round(rect.width)}x${Math.round(rect.height)}`,
            pos: `${Math.round(rect.left)},${Math.round(rect.top)}`,
            bg: cs.backgroundColor, br: cs.borderRadius, blend: cs.mixBlendMode,
            z: cs.zIndex, opacity: cs.opacity, text: el.textContent.trim().slice(0, 30),
            border: cs.border, backdrop: cs.backdropFilter,
          });
        }
      });
      return out;
    });
    console.log(`--- ${label} ---`);
    console.log(JSON.stringify(r, null, 2));
  };

  // move mouse to plain background area
  await page.mouse.move(300, 500);
  await page.waitForTimeout(800);
  await probe('over background');
  await page.screenshot({ path: path.join(OUT, 'cursor-bg.png'), clip: { x: 150, y: 350, width: 400, height: 300 } });

  // move over a heading / link
  await page.mouse.move(720, 25); // nav pill
  await page.waitForTimeout(800);
  await probe('over nav');

  // scroll to projects and hover a project card
  await page.evaluate(() => window.scrollTo(0, 3200));
  await page.waitForTimeout(1200);
  await page.mouse.move(720, 450);
  await page.waitForTimeout(900);
  await probe('over project card');
  await page.screenshot({ path: path.join(OUT, 'cursor-project.png'), clip: { x: 470, y: 200, width: 500, height: 500 } });

  await browser.close();
})();
