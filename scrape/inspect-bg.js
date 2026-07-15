const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const URL = 'https://portavia.framer.website/';
const OUT = path.join(__dirname, 'shots');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(URL, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(3000);

  const bg = await page.evaluate(() => {
    const out = { html: getComputedStyle(document.documentElement).backgroundColor,
                  body: getComputedStyle(document.body).backgroundColor,
                  bgImages: [], videos: [], canvases: 0, fixedLayers: [] };
    document.querySelectorAll('*').forEach((el) => {
      const cs = getComputedStyle(el);
      if (cs.backgroundImage && cs.backgroundImage !== 'none') {
        const r = el.getBoundingClientRect();
        out.bgImages.push({
          tag: el.tagName, cls: (el.className || '').toString().slice(0, 60),
          img: cs.backgroundImage.slice(0, 300),
          size: `${Math.round(r.width)}x${Math.round(r.height)}`,
          pos: cs.position, repeat: cs.backgroundRepeat, bgSize: cs.backgroundSize,
          opacity: cs.opacity, zIndex: cs.zIndex, mixBlend: cs.mixBlendMode
        });
      }
      if (el.tagName === 'VIDEO') {
        out.videos.push({ src: el.currentSrc || el.src, poster: el.poster,
          size: `${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}` });
      }
      if (el.tagName === 'CANVAS') out.canvases++;
      if ((cs.position === 'fixed' || cs.position === 'absolute') && parseFloat(cs.opacity) < 1 && parseFloat(cs.opacity) > 0) {
        const r = el.getBoundingClientRect();
        if (r.width > 800) out.fixedLayers.push({ tag: el.tagName, cls: (el.className||'').toString().slice(0,60),
          opacity: cs.opacity, bg: cs.backgroundColor, bgImg: cs.backgroundImage.slice(0,200), size: `${Math.round(r.width)}x${Math.round(r.height)}`, mixBlend: cs.mixBlendMode });
      }
    });
    // sample actual rendered pixel colors of main wrappers
    const main = document.querySelector('#main') || document.body.firstElementChild;
    out.mainBg = main ? getComputedStyle(main).backgroundColor : null;
    out.mainCls = main ? (main.className || '').toString() : null;
    return out;
  });
  console.log(JSON.stringify(bg, null, 2));

  // zoomed screenshot of a plain background area (hero top-left corner)
  await page.screenshot({ path: path.join(OUT, 'bg-zoom.png'), clip: { x: 0, y: 420, width: 300, height: 200 } });

  // pixel sample via canvas: screenshot buffer analysis instead
  await browser.close();
})();
