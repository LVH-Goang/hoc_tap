// Không tràn ngang ở 360, 768, 1280px cho các màn của phụ huynh trên bản không nối máy chủ:
// cổng, góc phụ huynh, báo cáo (trống và có dữ liệu), sao lưu (kèm hộp hỏi và kết quả nhập), chọn phiếu và phiếu đã tạo.
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { BO_SINH } from "../src/toan";
import { tienDoMoi } from "../src/luu-tru/kieu-luu";
import { cauCong, diToi, docCaiDat, ghiKho, taoBe, timTran } from "./chung";

/** timTran chỉ xét trong <main>; hộp hỏi và cột mục của phụ huynh (từ 1000px) nằm ngoài nên xét thêm */
const timHop = (page: Page) => page.evaluate(() => {
  const rong = document.documentElement.clientWidth, loi: string[] = [];
  for (const e of document.querySelectorAll<HTMLElement>("dialog[open], dialog[open] *")) {
    if (e instanceof SVGElement) continue;
    const r = e.getBoundingClientRect(); if (!r.width) continue;
    if (r.right > rong + 1 || r.left < -1) loi.push(`hộp hỏi ra ngoài màn hình: ${e.tagName} “${(e.textContent ?? "").slice(0, 40)}”`);
    if (e.matches("button, .nut") && e.scrollWidth > e.clientWidth + 1) loi.push(`chữ trong hộp hỏi tràn nút: “${e.textContent}”`);
  }
  for (const e of document.querySelectorAll<HTMLElement>('nav[aria-label="Việc của phụ huynh"] a')) {
    const r = e.getBoundingClientRect(); if (!r.width) continue;
    if (r.right > rong + 1 || r.left < -1) loi.push(`mục phụ huynh ra ngoài màn hình: “${e.textContent}”`);
    if (e.scrollWidth > e.clientWidth + 1) loi.push(`chữ trong mục phụ huynh tràn khung: “${e.textContent}”`);
  }
  return loi;
});

const uuid = (i: number) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
const tieuDe = (page: Page, ten: string) => page.getByRole("heading", { name: ten, level: 1 });
const veGoc = async (page: Page) => {
  // Từ 1000px không còn "Quay lại": cột mục bên trái đưa về trang chính của góc phụ huynh
  const rong = page.viewportSize()!.width >= 1000;
  await (rong ? page.getByRole("navigation", { name: "Việc của phụ huynh" }).getByRole("link", { name: /Giao bài/ })
    : page.getByRole("navigation", { name: "Điều hướng" }).getByRole("link", { name: "Quay lại", exact: true })).click();
  await expect(tieuDe(page, "Góc phụ huynh")).toBeVisible();
};

/** Ghi vào kho một tuần học có nhiều lỗi, bài đã vững và bài cần luyện, để báo cáo hiện đủ mọi khối */
async function gieoDuLieu(page: Page, beId: string) {
  const bai = Object.values(BO_SINH).filter((b) => b.ma.startsWith("T5-")).slice(0, 9);
  const luc = new Date().toISOString(), ngay = new Date().toLocaleDateString("sv-SE");
  let so = 0;
  for (const b of bai) {
    const mau = Object.keys(b.mau[1])[0];
    for (let k = 0; k < 2; k++) {
      so++;
      await ghiKho(page, "traLoi", { id: uuid(so), beId, luotId: uuid(1000 + so), maBai: b.ma, mau, mucDo: 1, hatGiong: 11 + k, dapAnBe: "1 234 567 890,125", dung: false, lanThu: 1, tuongTu: false, luc, ngay, giay: 110 });
    }
    await ghiKho(page, "luotHoc", { id: uuid(2000 + so), beId, maBai: b.ma, batDau: luc, ketThuc: luc, soCau: 10, soDung: 2 });
  }
  const vung = Object.keys(BO_SINH).filter((m) => m.startsWith("T5-")).slice(9, 13);
  await ghiKho(page, "tienDo", { ...tienDoMoi(beId), bai: Object.fromEntries(vung.map((m) => [m, { daHocGiang: true, soLuot: 2, diemGanNhat: 9, ngayDat: ["2026-12-01", "2026-12-02"] }])) });
}

for (const rong of [360, 768, 1280]) test(`màn phụ huynh không tràn ở ${rong}px`, async ({ page }) => {
  test.setTimeout(300_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: rong, height: rong === 360 ? 740 : 800 });
  const loi: string[] = [];
  const soat = async (o: string) => {
    await page.evaluate(() => document.fonts.ready);
    loi.push(...(await timTran(page)).map((l) => `${o}: ${l}`), ...(await timHop(page)).map((l) => `${o}: ${l}`));
  };

  await taoBe(page, 1, "Ngọcnhưquỳnhanhthư"); // biệt danh dài, không có dấu cách
  await taoBe(page, 5, "Bông Hoa Nhỏ Xinh Xắn");
  await page.goto("/vuon");
  await gieoDuLieu(page, (await docCaiDat(page))[0].beId);

  // Màn chọn bé không còn nút "Phụ huynh": đi trong web, không tải lại, để giữ phiên trong bộ nhớ
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Ai vào vườn hôm nay?" })).toBeVisible();
  await diToi(page, "/phu-huynh");
  await expect(cauCong(page)).resolves.toBe("dat"); await soat("cổng đặt PIN");
  await page.getByLabel("PIN mới (4 số)", { exact: true }).fill("1234"); await page.getByLabel("Nhập lại PIN", { exact: true }).fill("4321");
  await page.getByRole("button", { name: "Đặt PIN", exact: true }).click();
  await expect(page.getByRole("alert")).toBeVisible(); await soat("cổng đặt PIN báo lỗi");
  await page.getByLabel("Nhập lại PIN", { exact: true }).fill("1234");
  await page.getByRole("button", { name: "Đặt PIN", exact: true }).click();
  await expect(page.locator(".ph-ma")).toBeVisible(); await soat("cổng hiện mã khôi phục");
  await page.getByRole("button", { name: "Đã ghi lại, mở góc phụ huynh" }).click();
  await expect(tieuDe(page, "Góc phụ huynh")).toBeVisible(); await soat("góc phụ huynh");
  await page.getByRole("button", { name: "Tuỳ chỉnh", exact: true }).click();
  await page.getByLabel(/^Phút mỗi ngày của /).fill("abc"); await page.getByRole("button", { name: /^Lưu số phút cho bé/ }).click();
  await expect(page.getByRole("alert")).toBeVisible(); await soat("góc phụ huynh nhập sai số phút");

  // Báo cáo
  // Từ 1000px mục này nằm ở cột trái với tên ngắn "Báo cáo học tập"
  await page.getByRole("link", { name: /báo cáo học tập$/i }).click();
  await expect(page.getByRole("heading", { name: "Lỗi hay gặp" })).toBeVisible(); await soat("báo cáo 7 ngày");
  await page.getByText(/^Xem thêm \d+ lỗi$/).click(); await soat("báo cáo mở hết lỗi");
  await page.getByRole("button", { name: "30 ngày" }).click(); await soat("báo cáo 30 ngày");
  await page.getByRole("button", { name: /^Ngọcnhưquỳnhanhthư · Lớp 1$/ }).click();
  await expect(page.getByRole("heading", { name: "Chưa có dữ liệu" })).toBeVisible(); await soat("báo cáo trống");
  await veGoc(page);

  // Sao lưu và xoá
  await page.getByRole("link", { name: "Sao lưu và xoá dữ liệu" }).click();
  await expect(tieuDe(page, "Sao lưu và xoá dữ liệu")).toBeVisible();
  const [tai] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Tải file dữ liệu" }).click()]);
  await soat("sao lưu sau khi tải");
  for (const nut of [/^Xoá tiến độ của bé Ngọc/, /^Xoá bé Ngọc/]) {
    await page.getByRole("button", { name: nut }).click();
    await expect(page.getByRole("dialog")).toBeVisible(); await soat(`hộp hỏi ${nut.source}`);
    await page.keyboard.press("Escape"); await expect(page.getByRole("dialog")).toBeHidden();
  }
  const tep = await readFile((await tai.path())!);
  await page.locator('input[type="file"]').setInputFiles({ name: "khu-vuon-cua-em-du-lieu-ten-file-rat-dai-khong-co-dau-cach.json", mimeType: "application/json", buffer: tep });
  await expect(page.getByText("Chưa ghi gì vào máy.")).toBeVisible(); await soat("xem trước file nhập");
  await page.getByRole("button", { name: "Nhập vào máy này" }).click();
  await expect(page.getByText("Đã nhập xong.")).toBeVisible(); await soat("nhập xong");
  await page.locator('input[type="file"]').setInputFiles({ name: "hong.json", mimeType: "application/json", buffer: Buffer.from("xin chào") });
  await expect(page.getByRole("alert")).toBeVisible(); await soat("file hỏng");
  await veGoc(page);

  // Phiếu bài tập
  await page.getByRole("link", { name: /^In phiếu bài tập/ }).click();
  await expect(page.getByRole("button", { name: "Tạo phiếu" })).toBeVisible();
  for (const lop of [1, 2, 3, 4, 5]) {
    await page.getByRole("group", { name: "Lớp" }).getByRole("radio", { name: String(lop), exact: true }).check({ force: true });
    await page.locator("summary").evaluateAll((ds) => ds.forEach((s) => { (s.parentElement as HTMLDetailsElement).open = true; }));
    await soat(`chọn phiếu lớp ${lop}`);
    await page.getByRole("button", { name: /^Chọn cả \d+ bài Toán$/ }).click();
    await page.getByRole("button", { name: /^Tạo phiếu/ }).click();
    await expect(page.getByRole("button", { name: "In phiếu" })).toBeVisible();
    await soat(`phiếu đã tạo lớp ${lop}`);
  }
  expect([...new Set(loi)]).toEqual([]);
});
