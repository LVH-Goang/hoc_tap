import { expect, test, type Page } from "@playwright/test";
import type { CauHoi } from "../src/kieu";
import { tienDoMoi } from "../src/luu-tru/kieu-luu";
import { BO_SINH } from "../src/toan";
import { cauDangLam, dienTraLoi, docCaiDat, docKho, ghiKho, taoBe } from "./chung";

test("hai bé trên một máy không lẫn dữ liệu", async ({ page }) => {
  await taoBe(page, 1, "Bi");
  await page.goto("/bai/T1-04/lam");
  await dienTraLoi(page, await cauDangLam(page), true); await page.waitForTimeout(1600);
  await page.getByRole("button", { name: "Trả lời" }).click(); await expect(page.getByText("Đúng rồi!")).toBeVisible();
  await taoBe(page, 5, "Na"); await page.goto("/bai/T5-02/lam"); await dienTraLoi(page, await cauDangLam(page), false); await page.getByRole("button", { name: "Trả lời" }).click(); await expect(page.getByText("Thử lại nhé")).toBeVisible();
  // goto là tải lại trang: chờ kho ghi xong như ca dưới
  await expect.poll(async () => (await docKho(page)).filter((t) => t.luot?.daSai === 1 || t.sao === 1).length).toBe(2); await page.goto("/vuon");
  await expect(page.getByRole("heading", { name: "Vườn Toán lớp 5" })).toBeVisible();
  await expect(page.getByLabel("0 sao")).toBeVisible(); await expect(page.getByText("Hôm nay: 1/10 câu")).toBeVisible();
  await page.goto("/"); await page.getByRole("button", { name: /Bi/ }).click();
  await expect(page.getByRole("heading", { name: "Vườn Toán lớp 1" })).toBeVisible();
  await expect(page.getByLabel("1 sao")).toBeVisible(); await expect(page.getByText("Hôm nay: 1/10 câu")).toBeVisible();
  const td = await docKho(page); expect(td.map((t) => t.sao).sort()).toEqual([0, 1]); expect(new Set(td.map((t) => t.beId)).size).toBe(2);
});

test("tải lại trang giữa lượt vẫn tiếp tục đúng câu, đúng số lần đã sai", async ({ page }) => {
  await taoBe(page, 3); await page.goto("/bai/T3-10/lam");
  for (let i = 0; i < 2; i++) { await dienTraLoi(page, await cauDangLam(page), true); await page.getByRole("button", { name: "Trả lời" }).click(); await page.waitForTimeout(400); await page.getByRole("button", { name: "Câu tiếp" }).click(); }
  const c = await cauDangLam(page); await dienTraLoi(page, c, false); await page.getByRole("button", { name: "Trả lời" }).click(); await expect(page.getByText("Thử lại nhé")).toBeVisible();
  // Màn hình đổi ngay, kho ghi sau vài mili giây: chờ kho ghi xong rồi mới tải lại (bé thật không bấm F5 nhanh vậy)
  await expect.poll(async () => (await docKho(page)).find((t) => t.luot)?.luot.daSai).toBe(1);
  await page.reload();
  await expect(page.getByRole("img", { name: "Câu 3 trên 10" })).toBeVisible(); await expect(page.getByText("Thử lại nhé")).toBeVisible();
  expect(await cauDangLam(page)).toEqual(c);
  await dienTraLoi(page, c, false); await page.getByRole("button", { name: "Trả lời" }).click(); await expect(page.getByText("Cùng xem cách làm")).toBeVisible();
  // Đóng hẳn rồi mở lại từ trang đầu: vườn mời học tiếp đúng bài đang dở
  await page.goto("/"); await page.getByRole("button", { name: /Lớp 3/ }).click();
  await page.getByRole("link", { name: "Học tiếp" }).click(); await expect(page.getByRole("img", { name: "Câu 3 trên 10" })).toBeVisible();
});

test("trình duyệt chặn lưu: vẫn học được và có báo phụ huynh", async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(window, "indexedDB", { get() { throw new DOMException("chặn", "SecurityError"); } }); });
  await taoBe(page, 1);
  await expect(page.getByText("Máy này chưa lưu được tiến độ.")).toBeVisible();
  await page.getByRole("link", { name: "Bắt đầu học" }).click(); await page.getByRole("link", { name: "Làm bài luôn" }).click();
    // Không đọc được kho nên không biết đáp án: chọn bừa, câu nào cũng phải đi tiếp được tới màn hình kết quả
  for (let i = 0; i < 10; i++) {
    await expect(page.getByRole("img", { name: `Câu ${i + 1} trên 10` })).toBeVisible();
    for (let k = 0; k < 12; k++) {
      const tiep = page.getByRole("button", { name: /^(Câu tiếp|Xem kết quả)$/ });
      if (await tiep.isVisible()) { await page.waitForTimeout(400); await tiep.click(); break; }
      const tuongTu = page.getByRole("button", { name: "Làm câu tương tự" });
      if (await tuongTu.isVisible()) { await page.waitForTimeout(400); await tuongTu.click(); continue; }
      if (await page.locator(".noi").count()) { const n = await page.locator(".o-noi").count() / 2; for (let j = 0; j < n; j++) await page.locator(".o-noi").nth(n + j).click(); }
      else if (await page.locator(".sap-xep").count()) for (const o of await page.locator(".cho-xep .o-noi").all()) await o.click();
      else if (await page.locator(".o-chon").count()) await page.locator(".o-chon input").nth(k % await page.locator(".o-chon").count()).check({ force: true });
      else if (await page.locator(".ban-phim").count()) await page.locator(".ban-phim button").nth(k % 5).click();
      await page.getByRole("button", { name: "Trả lời" }).click();
    }
  }
  await expect(page.getByRole("heading", { name: /^Đúng \d+ trên 10 câu$/ })).toBeVisible();
});

test("ổ đĩa đầy giữa chừng: không mất câu đang làm, có báo", async ({ page }) => {
  await taoBe(page, 1); await page.goto("/bai/T1-04/lam"); const c = await cauDangLam(page);
  await page.evaluate(() => { IDBObjectStore.prototype.put = () => { throw new DOMException("đầy", "QuotaExceededError"); }; });
  await dienTraLoi(page, c, true); await page.getByRole("button", { name: "Trả lời" }).click();
  await expect(page.getByText("Đúng rồi!")).toBeVisible(); await expect(page.getByText("Máy này chưa lưu được tiến độ.")).toBeVisible();
  await page.waitForTimeout(400); await page.getByRole("button", { name: "Câu tiếp" }).click(); await expect(page.getByRole("img", { name: "Câu 2 trên 10" })).toBeVisible();
});

/** Đưa bé vào đúng một câu, giữ nguyên phần còn lại của lượt */
async function datCau(page: Page, ma: string, mucDo: 1 | 2 | 3, mau: string) {
  await page.goto("/vuon"); const [{ beId }] = await docCaiDat(page);
  await ghiKho(page, "tienDo", { ...tienDoMoi(beId), luot: { id: "thu", maBai: ma, batDau: "2026-12-16T00:00:00Z", cau: [{ maBai: ma, mucDo, mau, hat: 11, vai: "bai-nay" }], ketQua: [], viTri: 0, daSai: 0, hatTuongTu: null } });
  await page.goto(`/bai/${ma}/lam`); await page.waitForSelector(".khung-bai");
}
const timMau = (hop: (c: CauHoi) => boolean) => { for (const b of Object.values(BO_SINH)) for (const m of [1, 2, 3] as const) for (const mau of Object.keys(b.mau[m])) if (hop(b.sinhDe(11, m, mau))) return [b.ma, m, mau] as const; throw new Error("không có mẫu nào hợp"); };

test("nối sai rồi chạm thẳng ô bên phải: nối lại được từ ô đầu", async ({ page }) => {
  await taoBe(page, 1); await datCau(page, ...timMau((c) => c.dang === "noi")); const c = await cauDangLam(page);
  await dienTraLoi(page, c, false); await page.getByRole("button", { name: "Trả lời" }).click(); await expect(page.getByText("Thử lại nhé")).toBeVisible();
  if (c.dang !== "noi") throw new Error("không phải câu nối");
  for (const x of c.dapAn) await page.getByRole("button", { name: `Nối với ${x}`, exact: true }).click();
  await page.getByRole("button", { name: "Trả lời" }).click(); await expect(page.getByText("Con sửa được rồi!")).toBeVisible();
});

test("điền phân số sai rồi bấm phím số trên màn hình: số vào ô tử trước", async ({ page }) => {
  await taoBe(page, 4); await datCau(page, ...timMau((c) => c.dang === "dien-so" && c.kieuSo === "phan-so" && /^\{/.test(c.dapAn))); const c = await cauDangLam(page);
  await dienTraLoi(page, c, false); await page.getByRole("button", { name: "Trả lời" }).click(); await expect(page.getByText("Thử lại nhé")).toBeVisible();
  if (c.dang !== "dien-so") throw new Error("không phải câu điền phân số");
  const mauCu = /\/(\d+)\}$/.exec(c.dapAn)![1]; // dienTraLoi gõ sai tử, giữ đúng mẫu
  await page.locator(".ban-phim").getByRole("button", { name: "7", exact: true }).click();
  // Số mới vào ô tử; ô mẫu giữ số bé vừa viết, không tự biến mất
  await expect(page.getByLabel("Tử số")).toHaveValue("7"); await expect(page.getByLabel("Mẫu số")).toHaveValue(mauCu);
});

test("đang dở bài này mà mở bài khác: quay lại vẫn làm tiếp đúng câu", async ({ page }) => {
  await taoBe(page, 3); await page.goto("/bai/T3-10/lam");
  for (let i = 0; i < 2; i++) { await dienTraLoi(page, await cauDangLam(page), true); await page.getByRole("button", { name: "Trả lời" }).click(); await page.waitForTimeout(400); await page.getByRole("button", { name: "Câu tiếp" }).click(); }
  const c = await cauDangLam(page);
  await page.goto("/bai/T3-04/lam"); await expect(page.getByRole("img", { name: "Câu 1 trên 10" })).toBeVisible();
  await page.goto("/bai/T3-10/lam"); await expect(page.getByRole("img", { name: "Câu 3 trên 10" })).toBeVisible();
  await expect.poll(() => cauDangLam(page)).toEqual(c);
});

test("trả lời đúng sau khi sai rồi tải lại trang: không bắt làm lại", async ({ page }) => {
  await taoBe(page, 3); await page.goto("/bai/T3-10/lam"); const c = await cauDangLam(page);
  await dienTraLoi(page, c, false); await page.getByRole("button", { name: "Trả lời" }).click(); await expect(page.getByText("Thử lại nhé")).toBeVisible();
  await dienTraLoi(page, c, true); await page.getByRole("button", { name: "Trả lời" }).click(); await expect(page.getByText("Con sửa được rồi!")).toBeVisible();
  await page.waitForTimeout(1600); // kho ghi sau khi màn hình đổi; bé thật không bấm F5 ngay lúc đó
  await page.reload(); await expect(page.getByText("Con sửa được rồi!")).toBeVisible(); await expect(page.getByRole("button", { name: "Câu tiếp" })).toBeVisible();
});

test("mở hai tab cùng một bé: tab cũ không ghi đè việc vừa làm ở tab kia", async ({ page, context }) => {
  await taoBe(page, 3); const hai = await context.newPage(); await hai.goto("/bai/T3-10/lam");
  for (let i = 0; i < 2; i++) { await expect(hai.getByRole("img", { name: `Câu ${i + 1} trên 10` })).toBeVisible(); await dienTraLoi(hai, await cauDangLam(hai), true); await hai.waitForTimeout(1600); await hai.getByRole("button", { name: "Trả lời" }).click(); await hai.waitForTimeout(400); await hai.getByRole("button", { name: "Câu tiếp" }).click(); }
  await page.bringToFront(); await page.evaluate(() => dispatchEvent(new Event("focus"))); await expect(page.getByLabel("2 sao")).toBeVisible();
  await page.goto("/bai/T3-10/lam"); await expect(page.getByRole("img", { name: "Câu 3 trên 10" })).toBeVisible();
});
