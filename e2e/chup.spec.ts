import { expect, test } from "@playwright/test";
import { BAI as BAI_HOC } from "../src/noi-dung";
import { cauDangLam, dienTraLoi, taoBe } from "./chung";

// Chụp các màn hình chính vào anh-chup/ để xem bằng mắt. Chạy riêng: CHUP=1
test.skip(!process.env.CHUP, "chỉ chạy khi cần chụp ảnh");
const BAI: Record<number, string> = { 1: "T1-04", 3: "T3-10", 5: "T5-02" };
for (const rong of [360, 390, 1280]) for (const lop of [1, 3, 5]) test(`chụp lớp ${lop} ở ${rong}px`, async ({ page }) => {
  await page.setViewportSize({ width: rong, height: rong < 500 ? rong === 390 ? 844 : 740 : 800 });
  const chup = (ten: string, full = false) => page.screenshot({ path: `anh-chup/l${lop}-${rong}-${ten}.png`, fullPage: full });
  await page.goto("/#/be-moi"); await page.waitForSelector(".be-moi"); await chup("0-be-moi", true);
  await taoBe(page, lop); await chup("1-vuon", true);
  await page.goto("/#/mon/toan"); await chup("2-ds", true);
  await page.goto(`/#/bai/${BAI[lop]}`); await page.waitForSelector(".loi-giang"); await chup("3-giang");
  await page.goto(`/#/bai/${BAI[lop]}/lam`);
  for (let i = 0; i < 10; i++) {
    const c = await cauDangLam(page);
    if (i < 9) await chup(`4-cau${i}`);
    if (i === 1) { for (const k of [1, 2]) { await dienTraLoi(page, c, false); await page.getByRole("button", { name: "Trả lời" }).click(); await chup(`5-sai${k}`); }
      await page.waitForTimeout(400); await page.getByRole("button", { name: "Làm câu tương tự" }).click(); await dienTraLoi(page, await cauDangLam(page), true);
    } else await dienTraLoi(page, c, true);
    await page.waitForTimeout(i < 4 ? 1600 : 0);
    await page.getByRole("button", { name: "Trả lời" }).click();
    if (i === 0) { await page.waitForTimeout(600); await chup("5-dung"); }
    await page.waitForTimeout(400);
    await page.locator(".chan .chinh").click();
  }
  await page.waitForURL(/ket-qua/); await page.waitForTimeout(600); await chup("6-kq", true);
  await page.goto("/#/vuon"); await page.waitForSelector(".vuon"); await chup("7-vuon-sau", true);
});

// Một bài Tiếng Anh mỗi lớp: năm bước và một câu hỏi. Máy chụp giả lập giọng Anh để thấy các nút nghe.
for (const rong of [390, 1280]) for (const lop of [1, 2, 3, 4, 5]) test(`chụp Tiếng Anh lớp ${lop} ở ${rong}px`, async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "SpeechSynthesisUtterance", { configurable: true, value: class { constructor(public text: string) {} } });
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: { getVoices: () => [{ lang: "en-GB", localService: true, name: "giả" }], speak: () => {}, cancel: () => {}, addEventListener: () => {}, removeEventListener: () => {} } });
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: rong, height: rong === 390 ? 844 : 800 });
  const ma = `A${lop}-01`, t = BAI_HOC[ma].tiengAnh!;
  const chup = async (ten: string) => { await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: `anh-chup/anh${lop}-${rong}-${ten}.png`, fullPage: true }); };
  await taoBe(page, lop);
  await page.goto(`/#/bai/${ma}`); await page.getByRole("list", { name: "Bước 1 trên 5" }).waitFor(); await chup("1-tu-moi");
  await page.getByRole("button", { name: "Tiếp", exact: true }).click(); await page.getByRole("list", { name: "Bước 2 trên 5" }).waitFor(); await chup("2-chon-hinh");
  await page.goto(`/?b#/bai/${ma}?buoc=noi`); await page.getByRole("list", { name: "Bước 5 trên 5" }).waitFor(); await chup("5-noi-theo");
  expect(t.tu.length).toBeGreaterThan(0);
  await page.goto(`/#/bai/${ma}/lam`); await page.getByRole("img", { name: "Câu 1 trên 10" }).waitFor(); await chup("4-cau");
});
