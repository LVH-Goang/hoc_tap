import { test } from "@playwright/test";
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
