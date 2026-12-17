import { expect, test } from "@playwright/test";
import { cauDangLam, dienTraLoi, taoBe } from "./chung";

test("mất mạng sau lần mở đầu vẫn học được, không gọi tên miền khác", async ({ page, context }) => {
  const ngoai: string[] = []; context.on("request", (r) => { const u = new URL(r.url()); if (/^http|^ws/.test(u.protocol) && u.host !== "localhost:4317") ngoai.push(r.url()); });
  await page.goto("/"); await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true); await page.reload();
  await expect(page.getByText("Máy đang không có mạng.")).toBeVisible();
  await taoBe(page, 5); await page.goto("/#/bai/T5-02"); await page.reload(); await page.getByRole("link", { name: "Làm bài luôn" }).click();
  for (let i = 0; i < 3; i++) { await dienTraLoi(page, await cauDangLam(page), true); await page.getByRole("button", { name: "Trả lời" }).click(); await expect(page.getByText("Đúng rồi!")).toBeVisible(); await page.waitForTimeout(400); await page.getByRole("button", { name: "Câu tiếp" }).click(); }
  expect(await page.evaluate(() => document.fonts.check('600 18px "Be Vietnam Pro"'))).toBe(true);
  expect(ngoai).toEqual([]);
});
