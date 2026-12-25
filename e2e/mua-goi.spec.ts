import { expect, test, type Page } from "@playwright/test";
import { baiCuaLop } from "../src/noi-dung";
import { cauDangLam, dangODauCong, diToi, dienTraLoi, giaLap, moCong, moHetLuong, taoBe } from "./chung";

/**
 * Khi bật bán gói: bé gặp bài khoá, phụ huynh mua, bài mở. Cổng thanh toán giả lập, không mạng.
 * Bản giả lập chỉ khoá bài khi có localStorage "gia-lap-khoa-goi"; các spec khác chạy như web miễn phí.
 */
const T3 = baiCuaLop(3, "toan"), KHOA = T3[5];
const manKhoa = (page: Page) => page.getByRole("heading", { name: "Bài này cần gói học" });
const bat = (page: Page, dangNhap = true) => page.addInitScript((dn) => { localStorage.setItem("gia-lap-khoa-goi", "1"); if (dn) localStorage.setItem("gia-lap-tai-khoan", "1"); }, dangNhap);
async function vaoGoi(page: Page) {
  await expect(page.getByRole("heading", { name: /Dành cho phụ huynh|Các gói học/, level: 1 })).toBeVisible();
  if (await dangODauCong(page)) await moCong(page);
  await expect(page.getByRole("heading", { name: "Các gói học" })).toBeVisible();
}

test("ba bài đầu mở, bài sau khoá ở Vườn, bài giảng và làm bài; ôn tập, đề, trò chơi vẫn vào được", async ({ page }) => {
  await bat(page);
  await taoBe(page, 3);
  await moHetLuong(page);
  const khoa = page.locator(".bai-luong a[data-khoa]");
  await expect(khoa).toHaveCount(T3.length - 3);
  await expect(khoa.first()).toContainText("Cần gói học");
  for (const b of T3.slice(0, 3)) { await diToi(page, `/bai/${b.ma}`); await expect(page.locator("main.bai-giang")).toBeVisible(); }
  for (const d of [`/bai/${KHOA.ma}`, `/bai/${KHOA.ma}/lam`]) {
    await page.goto(d);
    await expect(manKhoa(page), d).toBeVisible();
    await expect(page.locator("main")).not.toContainText(/\d\s?đ\b|mua/i); // màn của bé không có giá, không mời mua
  }
  for (const d of ["/de-kiem-tra", "/tro-choi", "/on-tap", "/goc-hoc"]) { await page.goto(d); await expect(page.locator("main")).toBeVisible(); await expect(manKhoa(page)).toHaveCount(0); expect(page.url()).toContain(d); }
});

test("bé gặp bài khoá, ba mẹ mua gói, bài mở ngay", async ({ page }) => {
  await bat(page);
  await taoBe(page, 3);
  await page.goto(`/bai/${KHOA.ma}`);
  await page.getByRole("link", { name: /Dành cho ba mẹ/ }).click();
  await vaoGoi(page);
  await page.getByRole("button", { name: /Trả bằng mã QR/ }).click();
  await page.waitForURL(/\/thanh-toan\/[^/]+$/);
  const ck = page.getByRole("region", { name: "Không quét được mã?" });
  await expect(ck).toContainText(/KV[0-9A-F]{10}/);
  await expect(ck.getByRole("button", { name: "Chép nội dung" })).toBeVisible();
  // Chưa trả thì bài vẫn khoá
  const duongDon = new URL(page.url()).pathname, id = duongDon.split("/").pop()!;
  await diToi(page, `/bai/${KHOA.ma}`); await expect(manKhoa(page)).toBeVisible();
  await diToi(page, "/goi"); await vaoGoi(page);
  expect(await giaLap(page, `return g.giaLapCongTra(${JSON.stringify(id)});`)).toBe("da-mo-goi");
  await diToi(page, `${duongDon}/ket-qua`);
  await expect(page.getByText("Gói đã mở")).toBeVisible();
  await diToi(page, `/bai/${KHOA.ma}`); await expect(page.locator("main.bai-giang")).toBeVisible();
});

test("còn hạn trên máy thì vẫn học khi máy chủ không trả lời; hết hạn thì khoá lại, lượt đang dở vẫn làm nốt được", async ({ page }) => {
  await bat(page, false); // không có phiên: không hỏi máy chủ được
  await taoBe(page, 3);
  await page.evaluate(() => localStorage.setItem("goi-da-mua", new Date(Date.now() + 86_400_000).toISOString()));
  await page.goto(`/bai/${KHOA.ma}/lam`);
  await dienTraLoi(page, await cauDangLam(page), true);
  await page.evaluate(() => localStorage.setItem("goi-da-mua", new Date(Date.now() - 1000).toISOString()));
  await page.goto(`/bai/${T3[6].ma}`); await expect(manKhoa(page)).toBeVisible();
  await page.goto(`/bai/${KHOA.ma}/lam`); await expect(manKhoa(page)).toHaveCount(0);
  await expect(page.locator("main")).toContainText(/Câu 1/);
});

test("không bật khoá thì không bài nào khoá", async ({ page }) => {
  await taoBe(page, 3);
  await moHetLuong(page);
  await expect(page.locator("[data-khoa]")).toHaveCount(0);
  await page.goto(`/bai/${KHOA.ma}`); await expect(page.locator("main.bai-giang")).toBeVisible();
});

test("chụp màn khoá và màn trả tiền", async ({ page }) => {
  test.skip(!process.env.CHUP, "chỉ chạy khi cần chụp ảnh");
  await bat(page); await taoBe(page, 3); await moHetLuong(page);
  for (const [r, c] of [[360, 740], [1280, 800]]) { await page.setViewportSize({ width: r, height: c }); await page.waitForTimeout(400); await page.screenshot({ path: `anh-chup/goi-${r}-vuon.png`, fullPage: true }); }
  await page.goto(`/bai/${KHOA.ma}`); await manKhoa(page).waitFor();
  for (const [r, c] of [[360, 740], [1280, 800]]) { await page.setViewportSize({ width: r, height: c }); await page.waitForTimeout(400); await page.screenshot({ path: `anh-chup/goi-${r}-khoa.png` }); }
  await page.getByRole("link", { name: /Dành cho ba mẹ/ }).click(); await vaoGoi(page);
  await page.getByRole("button", { name: /Trả bằng mã QR/ }).click(); await page.waitForURL(/\/thanh-toan\/[^/]+$/);
  for (const [r, c] of [[360, 740], [768, 1000], [1280, 800], [1600, 900]]) { await page.setViewportSize({ width: r, height: c }); await page.waitForTimeout(400); await page.screenshot({ path: `anh-chup/goi-${r}-qr.png`, fullPage: true }); }
});
