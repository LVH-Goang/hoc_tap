// Máy dùng chung: màn "Hồ sơ của các bé" không được hiện bé của tài khoản khác, để không bị sửa hay xoá nhầm.
import { expect, test, type Page } from "@playwright/test";
import { KHOA_PHIEN, dangNhapUI, dem, docKho, lamMotLuot, moMan, rest, taoBeCoDuLieu, taoNguoiDung, quaCong } from "./chung";

const HOP_KHAC = "Máy này còn dữ liệu học của tài khoản khác";
const vaoChonBe = (page: Page) => expect(page.getByRole("heading", { name: "Ai vào vườn hôm nay?", level: 1 })).toBeVisible({ timeout: 20_000 });
const tieuDeHoSo = (page: Page) => page.getByRole("heading", { name: "Hồ sơ của các bé", level: 1 });
const tieuDeThem = (page: Page) => page.getByRole("heading", { name: "Thêm bé", level: 1 });

/** Đăng xuất ở màn Tài khoản, giữ dữ liệu trên máy */
async function dangXuatGiu(page: Page) {
  await page.evaluate(() => { history.pushState(null, "", "/tai-khoan"); dispatchEvent(new PopStateEvent("popstate")); }); await quaCong(page);
  await expect(page.getByRole("heading", { name: "Tài khoản", exact: true, level: 1 })).toBeVisible({ timeout: 20_000 });
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await page.getByRole("button", { name: "Đăng xuất, giữ dữ liệu trên máy" }).click();
  await expect.poll(() => page.evaluate((k) => localStorage.getItem(k), KHOA_PHIEN), { message: "đăng xuất xong" }).toBeNull();
}
/** Đăng nhập trên máy còn bé của tài khoản kia, chọn giữ lại, đợi đăng nhập xong (hộp đóng, rời màn đăng nhập) */
async function dangNhapGiu(page: Page, email: string) {
  await dangNhapUI(page, email);
  await expect(page.getByRole("dialog", { name: HOP_KHAC })).toBeVisible({ timeout: 25_000 });
  await page.getByRole("button", { name: "Giữ trên máy, chỉ học thử" }).click();
  await expect(page).not.toHaveURL(/dang-nhap/, { timeout: 25_000 });
}
async function themBe(page: Page, ten: string, lop: number) {
  await expect(tieuDeThem(page)).toBeVisible();
  await page.getByRole("radio", { name: `Lớp ${lop}` }).check({ force: true });
  await page.getByLabel(/Biệt danh/).fill(ten);
  await page.getByRole("button", { name: "Lưu" }).click();
}
/** Danh sách đang hiện có đúng những bé này; bé `khong` không có tên, không có nút Sửa, không có nút Xoá */
async function chiThay(page: Page, ten: string[], khong: string[]) {
  await expect(tieuDeHoSo(page)).toBeVisible({ timeout: 20_000 });
  const dong = page.getByRole("main").getByRole("listitem");
  await expect(dong).toHaveCount(ten.length);
  for (const t of ten) await expect(page.getByRole("button", { name: new RegExp(`^Sửa bé ${t} · Lớp [1-5]$`) })).toBeVisible();
  for (const t of khong) {
    await expect(page.getByText(new RegExp(`^${t} · Lớp [1-5]$`))).toHaveCount(0);
    await expect(page.getByRole("button", { name: new RegExp(`^Sửa bé ${t} · Lớp [1-5]$`) })).toHaveCount(0);
    await expect(page.getByRole("button", { name: new RegExp(`^Xoá bé ${t} · Lớp [1-5]$`) })).toHaveCount(0);
  }
}
/** Mọi thứ trên máy thuộc về một bé: hồ sơ, tiến độ, câu trả lời, lượt học */
async function tatCaCuaBe(page: Page, id: string) {
  const loc = async (kho: string, khoa: string) => (await docKho(page, kho)).filter((x) => x[khoa] === id).sort((a, b) => String(a.id).localeCompare(String(b.id)));
  return { be: await loc("be", "id"), tienDo: await loc("tienDo", "beId"), traLoi: await loc("traLoi", "beId"), luotHoc: await loc("luotHoc", "beId") };
}
/** A đăng nhập, tạo bé Na bằng giao diện, học một lượt, đợi lên máy chủ, đăng xuất giữ dữ liệu */
async function aTaoBeRoiDangXuat(page: Page, a: Awaited<ReturnType<typeof taoNguoiDung>>) {
  await dangNhapUI(page, a.email);
  await expect(page).not.toHaveURL(/dang-nhap/, { timeout: 25_000 });
  await moMan(page, "/ho-so-be", "Thêm bé");
  await themBe(page, "Na", 2);
  await chiThay(page, ["Na"], []);
  await lamMotLuot(page, "T2-01");
  // Một lần đợi cho cả hai phía, để khi hỏng thấy được máy chủ nhận bao nhiêu và máy còn bao nhiêu dòng chưa gửi
  await expect.poll(async () => ({
    mayChu: await dem(a.phien, "tra_loi"),
    chuaGui: [...(await docKho(page, "traLoi")), ...(await docKho(page, "luotHoc"))].filter((x) => x.daGui !== true).length,
  }), { timeout: 30_000, message: "bé và lượt học của A đã đồng bộ" }).toEqual({ mayChu: 10, chuaGui: 0 });
  const id = (await docKho(page, "be")).find((b) => b.bietDanh === "Na")!.id as string;
  await dangXuatGiu(page);
  const truoc = await tatCaCuaBe(page, id);
  expect(truoc.be).toHaveLength(1);
  expect(truoc.traLoi).toHaveLength(10);
  expect(truoc.luotHoc).toHaveLength(1);
  return { id, truoc };
}
const beMayChu = async (p: { access_token: string }) => (await rest(p, "be?select=biet_danh,lop&order=biet_danh")).json as { biet_danh: string; lop: number }[];

test("(HS-1) B chưa có bé: thấy form thêm bé, không thấy bé của A; B thêm, sửa, xoá bé của mình thì bé của A còn nguyên; A đăng nhập lại thấy bé của A", async ({ page }) => {
  test.setTimeout(300_000);
  const a = await taoNguoiDung({ ten: "hs1-a" }), b = await taoNguoiDung({ ten: "hs1-b" });
  try {
    const { id, truoc } = await aTaoBeRoiDangXuat(page, a);
    const aConNguyen = async (khi: string) => {
      expect(await tatCaCuaBe(page, id), `dữ liệu của bé A trên máy không đổi ${khi}`).toEqual(truoc);
      expect(await beMayChu(a.phien), `bé của A trên máy chủ không đổi ${khi}`).toEqual([{ biet_danh: "Na", lop: 2 }]);
    };
    await dangNhapGiu(page, b.email);

    await moMan(page, "/ho-so-be", "Thêm bé"); // B chưa có bé: mở thẳng form
    await expect(page.getByText(/^Na · Lớp [1-5]$/)).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^(Sửa|Xoá) bé/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Huỷ" }), "không có danh sách để quay về").toHaveCount(0);

    await themBe(page, "Bo", 1);
    await chiThay(page, ["Bo"], ["Na"]);
    await page.getByRole("button", { name: "Thêm bé" }).click();
    await themBe(page, "Bi", 3);
    await chiThay(page, ["Bo", "Bi"], ["Na"]);
    await expect.poll(() => beMayChu(b.phien)).toEqual([{ biet_danh: "Bi", lop: 3 }, { biet_danh: "Bo", lop: 1 }]);
    await aConNguyen("sau khi B thêm bé");

    await page.getByRole("button", { name: /^Sửa bé Bo · Lớp [1-5]$/ }).click();
    await page.getByLabel(/Biệt danh/).fill("Bom");
    await page.getByRole("radio", { name: "Lớp 4" }).check({ force: true });
    await page.getByRole("button", { name: "Lưu" }).click();
    await chiThay(page, ["Bom", "Bi"], ["Na", "Bo"]);
    await expect.poll(() => beMayChu(b.phien)).toEqual([{ biet_danh: "Bi", lop: 3 }, { biet_danh: "Bom", lop: 4 }]);
    await aConNguyen("sau khi B sửa bé");

    for (const [ten, conLai] of [["Bom", ["Bi"]], ["Bi", []]] as const) {
      await page.getByRole("button", { name: new RegExp(`^Xoá bé ${ten} · Lớp [1-5]$`) }).click();
      await page.getByRole("button", { name: "Xoá bé và dữ liệu học" }).click();
      if (conLai.length) await chiThay(page, [...conLai], ["Na", ten]);
      await expect.poll(async () => (await beMayChu(b.phien)).map((x) => x.biet_danh)).toEqual([...conLai]);
      await aConNguyen(`sau khi B xoá bé ${ten}`);
    }
    // Xoá hết bé của mình: quay lại form thêm bé, không lộ bé của A
    await expect(tieuDeThem(page)).toBeVisible();
    await expect(page.getByText(/^Na · Lớp [1-5]$/)).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^(Sửa|Xoá) bé/ })).toHaveCount(0);
    expect((await docKho(page, "be")).map((x) => x.bietDanh), "trên máy chỉ còn bé của A").toEqual(["Na"]);

    await moMan(page, "/tai-khoan", "Tài khoản", true);
    await dangXuatGiu(page);
    await dangNhapUI(page, a.email);
    await vaoChonBe(page); // máy không còn bé của tài khoản khác nên không hỏi
    await expect(page.getByRole("button", { name: /Na/ })).toBeVisible();
    await moMan(page, "/ho-so-be", "Hồ sơ của các bé");
    await chiThay(page, ["Na"], ["Bom", "Bi"]);
    await aConNguyen("sau khi A đăng nhập lại");
  } finally { await a.don(); await b.don(); }
});

test("(HS-2) B đã có bé: mở hồ sơ bé chỉ thấy bé của B; A đăng nhập lại chỉ thấy bé của A, bé của B còn trên máy", async ({ page }) => {
  test.setTimeout(300_000);
  const a = await taoNguoiDung({ ten: "hs2-a" }), b = await taoNguoiDung({ ten: "hs2-b" });
  try {
    await taoBeCoDuLieu(b.phien, "Cam", 2, 3);
    const { id, truoc } = await aTaoBeRoiDangXuat(page, a);
    await dangNhapGiu(page, b.email);
    await vaoChonBe(page);
    await moMan(page, "/ho-so-be", "Hồ sơ của các bé");
    await chiThay(page, ["Cam"], ["Na"]);
    expect(await tatCaCuaBe(page, id)).toEqual(truoc);

    await moMan(page, "/tai-khoan", "Tài khoản", true);
    await dangXuatGiu(page);
    await dangNhapGiu(page, a.email);
    await vaoChonBe(page);
    await moMan(page, "/ho-so-be", "Hồ sơ của các bé");
    await chiThay(page, ["Na"], ["Cam"]);
    expect(await tatCaCuaBe(page, id)).toEqual(truoc);
    expect((await docKho(page, "be")).map((x) => x.bietDanh).sort()).toEqual(["Cam", "Na"]);
  } finally { await a.don(); await b.don(); }
});
