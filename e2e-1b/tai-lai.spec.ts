// Tải lại trang (F5) hoặc mở thẳng địa chỉ ở một màn hình phụ huynh phải ở lại màn hình đó, không bị đưa về trang chủ.
import { expect, test } from "@playwright/test";
import { ORIGIN_WEB, datPhien, taoBeCoDuLieu, taoNguoiDung, quaCong } from "./chung";

const CONG_KHAI: [string, string][] = [["/dang-ky", "Tạo tài khoản phụ huynh"], ["/dang-nhap", "Phụ huynh đăng nhập"], ["/quen-mat-khau", "Quên mật khẩu"], ["/gioi-thieu", ""]];
const CAN_PHIEN: [string, string][] = [["/tai-khoan", "Tài khoản"], ["/ho-so-be", "Hồ sơ của các bé"]];

test("tải lại trang ở màn hình phụ huynh công khai: vẫn ở màn hình đó", async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: ORIGIN_WEB, locale: "vi-VN" });
  const page = await ctx.newPage();
  const loi: string[] = [];
  try {
    for (const [h, t] of CONG_KHAI) {
      await page.goto(h);
      await page.waitForTimeout(1200); // cho dịch vụ tài khoản nạp xong rồi mới xét
      if (!page.url().endsWith(h)) loi.push(`${h}: mở thẳng bị đưa tới ${page.url()}`);
      else if (t) { try { await expect(page.getByRole("heading", { name: t, level: 1 })).toBeVisible({ timeout: 3000 }); } catch { loi.push(`${h}: không thấy tiêu đề “${t}”`); } }
    }
  } finally { await ctx.close(); }
  expect(loi).toEqual([]);
});

test("tải lại trang ở màn hình cần đăng nhập: vẫn ở màn hình đó khi còn phiên", async ({ browser }) => {
  const u = await taoNguoiDung({ ten: "tai-lai" });
  await taoBeCoDuLieu(u.phien, "Mầm", 1, 1);
  const ctx = await browser.newContext({ baseURL: ORIGIN_WEB, locale: "vi-VN" });
  const page = await ctx.newPage();
  const loi: string[] = [];
  try {
    await datPhien(page, u.phien);
    for (const [h, t] of CAN_PHIEN) {
      await page.goto(h);
      await page.waitForTimeout(1200);
      if (!page.url().endsWith(h)) { loi.push(`${h}: mở thẳng bị đưa tới ${page.url()}`); continue; }
      try { await quaCong(page, 12_000); await expect(page.getByRole("heading", { name: t, level: 1 })).toBeVisible({ timeout: 12_000 }); } catch { loi.push(`${h}: không thấy tiêu đề “${t}” sau 12 giây (có phiên, nhà có 1 bé)`); }
      await page.reload(); await page.waitForTimeout(1200);
      if (!page.url().endsWith(h)) loi.push(`${h}: tải lại (F5) bị đưa tới ${page.url()}`);
    }
  } finally { await ctx.close(); await u.don(); }
  expect(loi).toEqual([]);
});
