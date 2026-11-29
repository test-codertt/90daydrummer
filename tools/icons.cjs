// Renders the PNG icons from the SVGs. Run: node tools/icons.cjs  (needs Playwright)
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const root = path.resolve(__dirname, '..', 'icons');
  for (const [src, out, size] of [['icon.svg','icon-192.png',192],['icon.svg','icon-512.png',512],['_mask.svg','icon-maskable-512.png',512],['_full.svg','apple-touch-icon.png',180]]) {
    await p.setViewportSize({ width: size, height: size });
    await p.goto('file://' + path.join(root, src));
    await p.screenshot({ path: path.join(root, out), omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
  }
  await b.close();
})();
