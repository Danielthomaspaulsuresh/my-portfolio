const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const URL = 'https://portavia.framer.website/';
const OUT = path.join(__dirname, 'shots-dark');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(URL, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(3000);

  // Find and click the theme toggle (the small switch at bottom center)
  const clicked = await page.evaluate(() => {
    // candidates: elements near bottom center, small, clickable
    const els = [...document.querySelectorAll('div,button,input,label')];
    const cands = els.filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 10 && r.width < 80 && r.height > 10 && r.height < 50 &&
             Math.abs(r.left + r.width / 2 - innerWidth / 2) < 120 &&
             r.top > innerHeight - 120;
    });
    if (cands.length) {
      const el = cands[cands.length - 1];
      el.click();
      return el.outerHTML.slice(0, 300);
    }
    return null;
  });
  console.log('Toggle clicked:', clicked ? clicked : 'NOT FOUND');
  await page.waitForTimeout(2500);

  await page.screenshot({ path: path.join(OUT, 'dark-hero.png') });

  // Inspect background layers in dark mode
  const bg = await page.evaluate(() => {
    const out = { body: getComputedStyle(document.body).backgroundColor, layers: [], videos: [], colors: {} };
    document.querySelectorAll('*').forEach((el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      if (cs.backgroundImage && cs.backgroundImage !== 'none' && r.width > 400) {
        out.layers.push({
          tag: el.tagName, img: cs.backgroundImage.slice(0, 400),
          size: `${Math.round(r.width)}x${Math.round(r.height)}`,
          repeat: cs.backgroundRepeat, bgSize: cs.backgroundSize, pos: cs.position,
          opacity: cs.opacity, z: cs.zIndex, blend: cs.mixBlendMode
        });
      }
      if (el.tagName === 'VIDEO') out.videos.push({ src: el.currentSrc || el.src, size: `${Math.round(r.width)}x${Math.round(r.height)}`, pos: cs.position, opacity: cs.opacity, blend: cs.mixBlendMode, loop: el.loop, muted: el.muted });
    });
    // key element colors in dark mode
    const h1 = document.querySelector('h1');
    if (h1) out.colors.h1 = getComputedStyle(h1).color;
    const p = document.querySelector('p');
    out.colors.bodyText = p ? getComputedStyle(p).color : null;
    // section wrappers
    const sections = [...document.querySelectorAll('section, div')].filter(d => d.getBoundingClientRect().width > 1200);
    const bgs = new Set();
    sections.forEach(s => { const b = getComputedStyle(s).backgroundColor; if (b !== 'rgba(0, 0, 0, 0)') bgs.add(b); });
    out.colors.sectionBgs = [...bgs];
    return out;
  });
  console.log(JSON.stringify(bg, null, 2));

  // scroll a bit and take more dark screenshots
  const total = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < total; y += 450) {
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await page.waitForTimeout(150);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(800);
  const finalH = await page.evaluate(() => document.body.scrollHeight);
  let i = 0;
  for (let y = 0; y < finalH; y += 900) {
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(OUT, `dark-${String(i).padStart(2, '0')}.png`) });
    i++;
  }
  console.log(`Captured ${i} dark sections`);

  await browser.close();
})();
