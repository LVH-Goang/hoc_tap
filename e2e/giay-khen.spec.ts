import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { tienDoMoi } from "../src/luu-tru/kieu-luu";
import { baiCuaGiay } from "../src/luyen-tap/giay-khen";
import { docCaiDat, ghiKho, taoBe, timTran } from "./chung";

/** Giấy khen: học xong mọi bài của một môn hay cả lớp thì được một tờ, in được và tải ảnh được. */
type Lop = 1 | 2 | 3 | 4 | 5;
async function coTienDo(page: Page, lop: Lop, ten: string, ds: string[], noHoa = 0) {
  await page.goto("/bieu-tuong.svg").catch(() => undefined);
  await taoBe(page, lop, ten);
  const beId = (await docCaiDat(page))[0].beId;
  await page.goto("/bieu-tuong.svg");
  await ghiKho(page, "tienDo", { ...tienDoMoi(beId), sao: 60, bai: Object.fromEntries(ds.map((ma, i) => [ma, { daHocGiang: true, soLuot: 2, diemGanNhat: 9, ngayDat: i < noHoa ? ["2026-12-01", "2026-12-02"] : ["2026-12-01"] }])) });
}
const anh = async (page: Page, ten: string) => { if (process.env.CHUP) await page.screenshot({ path: `anh-chup/gk-${ten}.png` }); };

test("chưa xong thì chỉ thấy tiến độ, mở thẳng địa chỉ cũng không có giấy", async ({ page }) => {
  await coTienDo(page, 3, "Bống", baiCuaGiay(3, "toan").slice(1));
  await page.goto("/giay-khen/3/toan"); await expect(page).toHaveURL(/\/goc-cua-em$/);
  const n = baiCuaGiay(3, "toan").length;
  await expect(page.getByRole("region", { name: "Giấy khen" })).toContainText(`Đã xong ${n - 1}/${n} bài`);
  await expect(page.getByRole("link", { name: /Xem giấy khen/ })).toHaveCount(0);
});

test("đủ 12 ngày trong một tháng: có giấy Bé chăm học; 11 ngày thì chưa", async ({ page }) => {
  await page.goto("/bieu-tuong.svg").catch(() => undefined); await taoBe(page, 3, "Bống");
  const beId = (await docCaiDat(page))[0].beId, ngay = (t: string, n: number) => Array.from({ length: n }, (_, i) => [`${t}-${String(i + 1).padStart(2, "0")}`, { soCau: 10, giay: 300 }]);
  await page.goto("/bieu-tuong.svg");
  await ghiKho(page, "tienDo", { ...tienDoMoi(beId), ngay: Object.fromEntries([...ngay("2026-10", 14), ...ngay("2026-09", 11)]) });
  await page.goto("/giay-khen/thang/2026-09"); await expect(page).toHaveURL(/\/goc-cua-em$/);
  await expect(page.getByRole("region", { name: "Giấy khen" })).toContainText("Chăm học tháng này");
  await page.getByRole("link", { name: /Chăm học tháng 10 năm 2026/ }).click();
  await expect(page.getByRole("img", { name: /Tặng bạn Bống, đã chăm học 14 ngày trong tháng 10 năm 2026.*Ngày 31 tháng 10 năm 2026/ })).toBeVisible();
  for (const rong of [360, 1280]) { await page.setViewportSize({ width: rong, height: 800 }); expect(await timTran(page), `${rong}`).toEqual([]); await anh(page, `thang-${rong}`); }
});

test("xong môn Toán: mở từ Góc của em, đổi tên, tải được ảnh PNG, in đúng một trang A4 ngang", async ({ page }) => {
  const ds = baiCuaGiay(3, "toan");
  await coTienDo(page, 3, "Bống", ds, 6);
  await page.goto("/goc-cua-em"); if (process.env.CHUP) await page.getByRole("region", { name: "Giấy khen" }).screenshot({ path: "anh-chup/gk-goc.png" });
  await page.getByRole("link", { name: /Toán lớp 3/ }).click();
  const to = page.getByRole("img", { name: /^Giấy khen\. Tặng bạn Bống, đã học xong cả \d+ bài Toán lớp 3/ });
  await expect(to).toBeVisible();
  await page.getByLabel("Tên trên giấy khen").fill("Nguyễn Hoàng Bảo Ngọc");
  await expect(page.getByRole("img", { name: /Tặng bạn Nguyễn Hoàng Bảo Ngọc/ })).toBeVisible();
  for (const rong of [360, 768, 1280]) { await page.setViewportSize({ width: rong, height: 800 }); expect(await timTran(page), `${rong}`).toEqual([]); await anh(page, `toan-${rong}`); }
  const tai = page.waitForEvent("download"); await page.getByRole("button", { name: "Tải ảnh" }).click();
  const t = await tai; expect(t.suggestedFilename()).toBe("giay-khen-lop-3-toan.png");
  const b = readFileSync(await t.path()); expect(b.readUInt32BE(16)).toBe(2240); expect(b.length).toBeGreaterThan(60_000);
  if (process.env.CHUP) await t.saveAs("anh-chup/gk-tai-ve.png");
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, path: process.env.CHUP ? "anh-chup/gk-in.pdf" : undefined });
  const chu = pdf.toString("latin1"); expect(chu.match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
  const [, r, c] = /\/MediaBox\s*\[\s*0 0 ([\d.]+) ([\d.]+)/.exec(chu)!; expect(Number(r)).toBeGreaterThan(Number(c));
});

test("làm xong lượt đầu của bài cuối cùng: màn kết quả mời nhận giấy khen; xong mọi môn thì là giấy cả lớp", async ({ page }) => {
  for (const [loai, ten] of [["tin-hoc", "Tin học lớp 3"], ["ca-lop", "cả lớp 3"]] as const) {
    const ds = baiCuaGiay(3, loai), cuoi = baiCuaGiay(3, "tin-hoc")[0];
    await coTienDo(page, 3, "Bống", ds, loai === "ca-lop" ? 40 : 0);
    const beId = (await docCaiDat(page))[0].beId, bai = Object.fromEntries(ds.map((ma, i) => [ma, { daHocGiang: true, soLuot: 1, diemGanNhat: 9, ngayDat: i < 40 && loai === "ca-lop" ? ["2026-12-01", "2026-12-02"] : [] }]));
    const l = { id: "x", maBai: cuoi, batDau: "2026-12-24T01:00:00Z", cau: Array.from({ length: 10 }, () => ({ maBai: cuoi, mucDo: 1, mau: "x", hat: 1, vai: "bai-nay" })), ketQua: Array.from({ length: 10 }, () => ({ dung: true, sao: true, giay: 9 })), viTri: 10, daSai: 0, hatTuongTu: null, xongCau: true };
    await ghiKho(page, "tienDo", { ...tienDoMoi(beId), sao: 60, bai, luotCuoi: l });
    await page.goto("/ket-qua");
    await expect(page.getByRole("region", { name: "Giấy khen mới" })).toContainText(`Con đã học xong ${ten}!`);
    await page.setViewportSize({ width: 1280, height: 800 }); await anh(page, `moi-${loai}`);
    await page.setViewportSize({ width: 360, height: 740 }); expect(await timTran(page)).toEqual([]);
    await page.getByRole("link", { name: "Nhận giấy khen" }).click();
    await expect(page.getByRole("heading", { name: `Giấy khen ${ten}` })).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 800 }); await anh(page, `to-${loai}`);
  }
});
