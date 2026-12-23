import { test, type Page } from "@playwright/test";
import { dangODauCong, moCong } from "./chung";

// Chụp 7 màn hình chặng 6 vào anh-chup/ để xem bằng mắt. Cần bản build có VITE_THANH_TOAN_GIA_LAP=1 (node scripts/build-gia-lap.mjs).
// Chạy riêng: CHUP=1 node scripts/chay-playwright.mjs test chup-chang-6
test.skip(!process.env.CHUP, "chỉ chạy khi cần chụp ảnh");

/** Lấy dịch vụ giả lập (có giaLapCongTra, tuaThoiGian) từ props của NguonThanhToan trong cây React: chỉ test dùng, không sửa mã web */
const GIA_LAP = `(() => {
  const m = document.querySelector("main") ?? document.body;
  const k = Object.keys(m).find((x) => x.startsWith("__reactFiber$"));
  for (let f = m[k]; f; f = f.return) if (f.memoizedProps && f.memoizedProps.giaLapCongTra) return f.memoizedProps;
  return null;
})()`;
const giaLap = (page: Page, ham: string) => page.evaluate(`(() => { const g = ${GIA_LAP}; ${ham} })()`);

async function di(page: Page, hash: string) {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await page.waitForTimeout(500);
  if (await dangODauCong(page)) await moCong(page);
  await page.waitForTimeout(500);
}

for (const rong of [360, 390, 768, 1280]) test(`chụp chặng 6 ở ${rong}px`, async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("gia-lap-tai-khoan", "1"));
  await page.clock.install({ time: new Date() });
  await page.setViewportSize({ width: rong, height: rong === 1280 ? 800 : rong === 768 ? 1024 : 800 });
  const chup = async (ten: string) => { await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: `anh-chup/c6-${rong}-${ten}.png`, fullPage: true }); };

  await page.goto("/#/goi"); await page.waitForTimeout(800);
  if (await dangODauCong(page)) await moCong(page);
  await page.getByText("Gói tháng").first().waitFor();
  await chup("1-goi-chua-mua");
  // Gói năm được chọn
  await page.getByText("Gói năm").first().click(); await chup("1b-goi-chon-nam");

  // Lỗi tải: làm hỏng dsGoi rồi mở lại màn hình
  await giaLap(page, `g.thanhToan.__dsGoi = g.thanhToan.dsGoi; g.thanhToan.dsGoi = async () => ({ ok: false, loi: { ma: "LOI_MAY_CHU", thongBao: "x", thuLai: false } });`);
  await di(page, "/don-hang"); await di(page, "/goi"); await page.waitForTimeout(500); await chup("1c-goi-loi");
  await giaLap(page, `g.thanhToan.dsGoi = g.thanhToan.__dsGoi;`); await di(page, "/don-hang");

  // Mã QR
  await di(page, "/goi"); await page.getByText("Gói tháng").first().waitFor();
  await page.getByRole("button", { name: /Trả bằng mã QR/ }).click();
  await page.waitForURL(/#\/thanh-toan\/[^/]+$/); await page.waitForTimeout(600);
  await chup("2-qr");
  const donId = await page.evaluate(() => location.hash.split("/").pop()!);
  await page.clock.fastForward(14 * 60_000); await page.waitForTimeout(300); await chup("2b-qr-sap-het");
  // Mất mạng: mô phỏng lỗi hỏi trạng thái
  await giaLap(page, `g.thanhToan.__t = g.thanhToan.trangThaiDon; g.thanhToan.trangThaiDon = async () => ({ ok: false, loi: { ma: "LOI_MAY_CHU", thongBao: "x", thuLai: true } });`);
  await page.getByRole("button", { name: /kiểm tra ngay/ }).click(); await page.waitForTimeout(400); await chup("2c-qr-mat-mang");
  await giaLap(page, `g.thanhToan.trangThaiDon = g.thanhToan.__t;`);

  // Hết hạn
  await page.clock.fastForward(2 * 60_000); await page.waitForTimeout(1500); await chup("3a-ket-qua-het-han");
  // Đã trả
  await di(page, "/goi"); await page.getByText("Gói năm").first().waitFor();
  await page.getByText("Gói năm").first().click();
  await page.getByRole("button", { name: /Trả bằng mã QR/ }).click();
  await page.waitForURL(/#\/thanh-toan\/[^/]+$/); const id2 = await page.evaluate(() => location.hash.split("/").pop()!);
  await giaLap(page, `g.giaLapCongTra(${JSON.stringify(id2)});`);
  await page.clock.fastForward(5000); await page.waitForURL(/ket-qua/); await page.waitForTimeout(600); await chup("3b-ket-qua-da-tra");
  // Chờ kiểm tra: trả sai số tiền
  await di(page, "/goi"); await page.getByText("Gói tháng").first().waitFor();
  await page.getByText("Gói tháng").first().click();
  await page.getByRole("button", { name: /Trả bằng mã QR/ }).click();
  await page.waitForURL(/#\/thanh-toan\/[^/]+$/); const id3 = await page.evaluate(() => location.hash.split("/").pop()!);
  await giaLap(page, `g.giaLapCongTraSoTien(${JSON.stringify(id3)}, 60000);`);
  await page.clock.fastForward(5000); await page.waitForURL(/ket-qua/); await page.waitForTimeout(600); await chup("3c-ket-qua-cho-kiem-tra");
  void donId;

  // Gói đã mua (còn hạn) và lịch sử
  await di(page, "/goi"); await page.getByText("Đang có gói trả phí").waitFor(); await chup("1d-goi-da-co");
  await di(page, "/don-hang"); await page.waitForTimeout(600); await chup("4-lich-su");
  await page.clock.fastForward(25 * 86400000);
  await di(page, "/goi"); await page.waitForTimeout(600); await chup("1e-goi-sap-het");

  // Quản trị
  await di(page, "/quan-tri"); await page.getByRole("heading", { name: "Khu quản trị" }).waitFor(); await chup("5-quan-tri-dang-nhap");
  await page.getByLabel("Email").fill("quan-tri@mau.local");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("sai-mat-khau-999");
  await page.getByLabel("Mã 6 chữ số").fill("123456");
  await page.getByRole("button", { name: "Đăng nhập" }).click(); await page.waitForTimeout(500); await chup("5b-quan-tri-loi");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("mat-khau-mau-123");
  await page.getByLabel("Mã 6 chữ số").fill("123456");
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await page.waitForURL(/quan-tri\/noi-dung/); await page.waitForTimeout(600); await chup("6-quan-tri-noi-dung");
  await di(page, "/quan-tri/don"); await page.waitForTimeout(800); await chup("7-quan-tri-don");
});
