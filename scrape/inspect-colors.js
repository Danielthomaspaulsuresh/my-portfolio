const { chromium } = require('playwright');
const path = require('path');

const URL = 'https://portavia.framer.website/';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(URL, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(3000);

  const grab = () => page.evaluate(() => {
    const out = { tokens: {}, samples: {} };
    // Framer CSS variables on :root / body
    for (const sheetEl of [document.documentElement, document.body]) {
      const cs = getComputedStyle(sheetEl);
      for (const prop of cs) {
        if (prop.startsWith('--token')) out.tokens[prop] = cs.getPropertyValue(prop).trim();
      }
    }
    // sample key elements
    const q = (sel) => document.querySelector(sel);
    const h1 = q('h1'); if (h1) out.samples.h1 = getComputedStyle(h1).color;
    out.samples.bodyBg = getComputedStyle(document.body).backgroundColor;
    // find accent-colored elements: circles (border-radius 50%) with bg
    const circles = [...document.querySelectorAll('div')].filter((d) => {
      const c = getComputedStyle(d); const r = d.getBoundingClientRect();
      return r.width > 60 && r.width < 150 && c.borderRadius.includes('%') === false && parseFloat(c.borderRadius) > 30 && c.backgroundColor !== 'rgba(0, 0, 0, 0)';
    }).slice(0, 6).map((d) => getComputedStyle(d).backgroundColor);
    out.samples.circles = circles;
    // buttons
    const h4s = [...document.querySelectorAll('h4')].map(h => ({ t: h.textContent.trim().slice(0,20), color: getComputedStyle(h).color }));
    out.samples.h4s = h4s.slice(0, 8);
    // stat numbers
    const h3s = [...document.querySelectorAll('h3')].map(h => ({ t: h.textContent.trim().slice(0,12), color: getComputedStyle(h).color })).slice(0, 8);
    out.samples.h3s = h3s;
    // grain layer
    const grain = [...document.querySelectorAll('div')].find(d => getComputedStyle(d).backgroundImage.includes('.gif'));
    out.samples.grain = grain ? { opacity: getComputedStyle(grain).opacity, blend: getComputedStyle(grain).mixBlendMode, z: getComputedStyle(grain).zIndex, pos: getComputedStyle(grain).position, parentPos: grain.parentElement ? getComputedStyle(grain.parentElement).position : null } : 'none';
    return out;
  });

  console.log('=== LIGHT MODE ===');
  const light = await grab();
  console.log(JSON.stringify(light.samples, null, 2));
  console.log('tokens:', JSON.stringify(light.tokens));

  // toggle dark
  await page.evaluate(() => {
    const els = [...document.querySelectorAll('div,button,input,label')];
    const cands = els.filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 10 && r.width < 80 && r.height > 10 && r.height < 50 &&
             Math.abs(r.left + r.width / 2 - innerWidth / 2) < 120 && r.top > innerHeight - 120;
    });
    if (cands.length) cands[cands.length - 1].click();
  });
  await page.waitForTimeout(2500);

  console.log('=== DARK MODE ===');
  const dark = await grab();
  console.log(JSON.stringify(dark.samples, null, 2));
  console.log('tokens:', JSON.stringify(dark.tokens));

  await browser.close();
})();
