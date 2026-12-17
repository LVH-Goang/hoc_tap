// Vẽ bieu-tuong.svg ra PNG cho màn hình chính điện thoại: node scripts/tao-bieu-tuong.mjs
import { readFileSync } from "node:fs";
process.env.PLAYWRIGHT_BROWSERS_PATH = "0";
const { chromium } = await import("@playwright/test");
const svg = readFileSync("public/bieu-tuong.svg", "utf8"), b = await chromium.launch();
for (const co of [192, 512]) {
  const t = await b.newPage({ viewport: { width: co, height: co } });
  await t.setContent(`<style>body{margin:0}svg{display:block;width:${co}px;height:${co}px}</style>${svg}`);
  await t.screenshot({ path: `public/bieu-tuong-${co}.png` });
}
await b.close();
