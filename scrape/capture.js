const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const URL = 'https://portavia.framer.website/';
const OUT = path.join(__dirname, 'shots');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(URL, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(3000);

  // Scroll through the whole page slowly so scroll-triggered animations fire
  const totalHeight = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < totalHeight; y += 450) {
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await page.waitForTimeout(250);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(1500);

  // Viewport-by-viewport screenshots
  const vh = 900;
  const finalHeight = await page.evaluate(() => document.body.scrollHeight);
  let i = 0;
  for (let y = 0; y < finalHeight; y += vh) {
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(OUT, `desktop-${String(i).padStart(2, '0')}.png`) });
    i++;
  }
  console.log(`Captured ${i} desktop sections, page height ${finalHeight}px`);

  // Extract design info
  const info = await page.evaluate(() => {
    const result = { title: document.title, fonts: new Set(), colors: new Set(), texts: [], images: [], links: [] };
    const walk = (el, depth) => {
      if (depth > 30) return;
      for (const child of el.children) walk(child, depth + 1);
    };
    // fonts & colors from all elements
    document.querySelectorAll('*').forEach((el) => {
      const cs = getComputedStyle(el);
      if (el.textContent && el.children.length === 0 && el.textContent.trim()) {
        result.fonts.add(`${cs.fontFamily} | ${cs.fontSize} | ${cs.fontWeight} | ${cs.letterSpacing} | ${cs.lineHeight}`);
        result.colors.add(cs.color);
      }
      const bg = cs.backgroundColor;
      if (bg && bg !== 'rgba(0, 0, 0, 0)') result.colors.add('bg:' + bg);
    });
    // headings & text structure
    document.querySelectorAll('h1,h2,h3,h4,h5,h6,p,a,button,span').forEach((el) => {
      const t = el.textContent.trim();
      if (t && t.length < 200 && el.children.length <= 1) {
        result.texts.push(`${el.tagName}: ${t}`);
      }
    });
    document.querySelectorAll('img').forEach((img) => result.images.push(img.src + ' | ' + (img.alt || '') + ' | ' + img.width + 'x' + img.height));
    document.querySelectorAll('a[href]').forEach((a) => result.links.push(a.getAttribute('href') + ' | ' + a.textContent.trim().slice(0, 60)));
    return {
      title: result.title,
      fonts: [...result.fonts],
      colors: [...result.colors],
      texts: [...new Set(result.texts)],
      images: [...new Set(result.images)],
      links: [...new Set(result.links)],
    };
  });
  fs.writeFileSync(path.join(OUT, 'info.json'), JSON.stringify(info, null, 2));
  console.log('Wrote info.json');

  // Mobile screenshots
  const mpage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await mpage.goto(URL, { waitUntil: 'networkidle', timeout: 60000 });
  await mpage.waitForTimeout(2500);
  const mh = await mpage.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < mh; y += 422) {
    await mpage.evaluate((y) => window.scrollTo(0, y), y);
    await mpage.waitForTimeout(200);
  }
  await mpage.evaluate(() => window.scrollTo(0, 0));
  await mpage.waitForTimeout(1200);
  await mpage.screenshot({ path: path.join(OUT, 'mobile-top.png') });
  console.log('Mobile captured');

  await browser.close();
})();
