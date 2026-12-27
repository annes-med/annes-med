// Draws the app icons with the app's own material. Run: node scripts/make-icons.js
const { chromium } = require('playwright');
const path = require('path');

// A raised key from the app, with a finished task's check on it
const check = (c) => `<svg viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`;
const key = (s) => `<div style="width:${s}px;height:${s}px;border-radius:${s * 0.29}px;background:linear-gradient(145deg,#F6F8FB,#D6DCE6);box-shadow:-${s * 0.05}px -${s * 0.05}px ${s * 0.1}px rgba(255,255,255,.95),${s * 0.06}px ${s * 0.07}px ${s * 0.14}px rgba(128,142,170,.65);display:grid;place-items:center"><div style="width:${s * 0.62}px;height:${s * 0.62}px">${check('#CB4617')}</div></div>`;
const page = (bg, body) => `<style>*{margin:0}body{width:1024px;height:1024px;display:grid;place-items:center;background:${bg}}svg{display:block;width:100%;height:100%}</style>${body}`;

const ground = 'linear-gradient(145deg,#E9EDF3,#D3D9E4)';
const icons = {
  'icon.png': page(ground, key(560)),
  'android-icon-foreground.png': page('transparent', key(400)),
  'android-icon-background.png': page(ground, ''),
  'android-icon-monochrome.png': page('transparent', `<div style="width:420px">${check('#fff')}</div>`),
  'splash-icon.png': page('transparent', key(560)),
  'notification-icon.png': page('transparent', `<div style="width:900px">${check('#fff')}</div>`),
};

(async () => {
  const browser = await chromium.launch();
  const tab = await browser.newPage({ viewport: { width: 1024, height: 1024 } });
  for (const [name, html] of Object.entries(icons)) {
    await tab.setContent(html);
    await tab.screenshot({ path: path.join(__dirname, '../assets', name), omitBackground: true });
  }
  await browser.close();
})();
