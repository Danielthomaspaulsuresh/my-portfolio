const { chromium } = require('playwright');

const URL = 'https://portavia.framer.website/';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(URL, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(3000);

  // Track all <img> wrappers' transforms at different scroll positions
  const track = () => page.evaluate(() => {
    const out = [];
    document.querySelectorAll('img').forEach((img) => {
      if (img.width < 100) return;
      // walk up a few ancestors looking for a transform
      let el = img, chain = [];
      for (let i = 0; i < 5 && el; i++) {
        const t = getComputedStyle(el).transform;
        if (t && t !== 'none') chain.push({ depth: i, tag: el.tagName, t });
        el = el.parentElement;
      }
      const r = img.getBoundingClientRect();
      out.push({ alt: (img.alt || img.src.slice(-30)).slice(0, 45), topInViewport: Math.round(r.top), transforms: chain });
    });
    return { scrollY: window.scrollY, imgs: out };
  });

  const positions = [0, 300, 600, 1200, 1800, 2400];
  for (const y of positions) {
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await page.waitForTimeout(700);
    const data = await track();
    console.log(`\n===== scrollY=${data.scrollY} =====`);
    data.imgs.forEach((i) => {
      if (i.transforms.length) console.log(`${i.alt} | top:${i.topInViewport} | ${JSON.stringify(i.transforms)}`);
    });
  }

  await browser.close();
})();
