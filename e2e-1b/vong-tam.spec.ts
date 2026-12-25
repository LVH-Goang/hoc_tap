// Vòng tám: máy dùng chung. B "Đăng xuất và xoá dữ liệu trên máy", "Xoá toàn bộ dữ liệu gia đình" hay "Không chuyển, xoá" không được đụng
// bé của A đang giữ trên máy cùng phần chưa gửi; A đăng nhập lại thì gửi đủ. "Mất mạng" = chặn mọi yêu cầu tới Supabase.
import { expect, test, type BrowserContext, type Page, type Route } from "@playwright/test";
import { KHOA_PHIEN, ORIGIN_SB, dangNhapUI, dem, docKho, lamMotLuot, taoBeCoDuLieu, taoNguoiDung, thuDangNhapApi, MAT_KHAU, quaCong } from "./chung";

const CHUYEN = "Chuyển tiến độ học thử vào tài khoản?";
const chanSupabase = async (ctx: BrowserContext) => {
  const h = (r: Route) => r.abort("connectionrefused");
  const khop = (u: URL) => u.origin === ORIGIN_SB;
  await ctx.route(khop, h);
  return () => ctx.unroute(khop, h);
};
const vaoChonBe = (page: Page) => expect(page.getByRole("heading", { name: "Ai vào vườn hôm nay?", level: 1 })).toBeVisible({ timeout: 20_000 });
const taiKhoan = async (page: Page) => {
  await page.evaluate(() => { history.pushState(null, "", "/tai-khoan"); dispatchEvent(new PopStateEvent("popstate")); }); await quaCong(page);
  await expect(page.getByRole("heading", { name: "Tài khoản", exact: true, level: 1 })).toBeVisible({ timeout: 20_000 });
};
/** click() trả về trước khi đăng xuất xong: phải đợi phiên được gỡ khỏi máy */
const daDangXuat = (page: Page) => expect.poll(() => page.evaluate((k) => localStorage.getItem(k), KHOA_PHIEN), { message: "đăng xuất xong" }).toBeNull();
const beNa = async (page: Page) => (await docKho(page, "be")).find((b) => b.bietDanh === "Na");
/** Dữ liệu trên máy của một bé: hồ sơ, số câu và lượt, số dòng chưa gửi */
const cuaBe = async (page: Page, id: string) => {
  const tl = (await docKho(page, "traLoi")).filter((x) => x.beId === id), lh = (await docKho(page, "luotHoc")).filter((x) => x.beId === id);
  return { coHoSo: (await docKho(page, "be")).some((b) => b.id === id), cau: tl.length, luot: lh.length, chua: [...tl, ...lh].filter((x) => x.daGui !== true && x.biTuChoi !== true).length };
};
async function hocThu(page: Page) {
  await page.goto("/");
  await page.getByRole("link", { name: "Học thử ngay" }).click();
  await page.getByRole("radio", { name: "Lớp 1" }).check({ force: true });
  await page.getByLabel(/Biệt danh/).fill("Thu");
  await page.getByRole("button", { name: "Vào vườn" }).click();
  await page.waitForURL(/\/vuon/);
  await lamMotLuot(page, "T1-01");
}
/** A đăng nhập, học một lượt bằng Na lúc mất mạng, đăng xuất giữ dữ liệu; mạng có lại. Trả về mã bé và ảnh chụp dữ liệu của bé */
async function aHocRoiGiuLai(page: Page, ctx: BrowserContext, email: string, coHocThu = false) {
  if (coHocThu) await hocThu(page);
  await dangNhapUI(page, email);
  if (coHocThu) {
    await expect(page.getByRole("heading", { name: CHUYEN })).toBeVisible({ timeout: 25_000 });
    await page.getByRole("button", { name: "Để sau, giữ trên máy" }).click();
  }
  await vaoChonBe(page);
  const bo = await chanSupabase(ctx);
  await page.getByRole("button", { name: /Na/ }).click(); await page.waitForURL(/\/vuon/);
  await lamMotLuot(page, "T2-01");
  const id = (await beNa(page))!.id as string;
  await taiKhoan(page);
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await page.getByRole("button", { name: "Đăng xuất, giữ dữ liệu trên máy" }).click();
  await daDangXuat(page);
  const truoc = await cuaBe(page, id);
  expect(truoc.chua, "bé Na còn 10 câu và 1 lượt chưa gửi").toBeGreaterThanOrEqual(11);
  await bo();
  return { id, truoc };
}
/** B đăng nhập trên cùng máy và chọn giữ dữ liệu của người khác */
async function bDangNhapGiu(page: Page, email: string) {
  await dangNhapUI(page, email);
  await expect(page.getByRole("dialog", { name: "Máy này còn dữ liệu học của tài khoản khác" })).toBeVisible({ timeout: 25_000 });
  await page.getByRole("button", { name: "Giữ trên máy, chỉ học thử" }).click();
}
const moXoaMay = async (page: Page) => {
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await page.getByRole("button", { name: "Đăng xuất và xoá dữ liệu trên máy" }).click();
};
async function aQuayLaiGuiDu(page: Page, a: Awaited<ReturnType<typeof taoNguoiDung>>, id: string, truocMayChu: number) {
  await dangNhapUI(page, a.email);
  await vaoChonBe(page);
  await taiKhoan(page);
  await page.getByRole("button", { name: "Đồng bộ ngay" }).click();
  await expect(page.getByText("Đã đồng bộ xong.")).toBeVisible({ timeout: 20_000 });
  await expect.poll(() => dem(a.phien, "tra_loi"), { timeout: 30_000, message: "A đăng nhập lại thì gửi đủ" }).toBe(truocMayChu + 10);
  expect((await cuaBe(page, id)).chua).toBe(0);
}

test("(T8-1) B đăng xuất và xoá dữ liệu trên máy: bé của A và phần chưa gửi còn nguyên; A đăng nhập lại thì gửi đủ", async ({ page, context }) => {
  test.setTimeout(300_000);
  const a = await taoNguoiDung({ ten: "t8-a" }), b = await taoNguoiDung({ ten: "t8-b" });
  try {
    await taoBeCoDuLieu(a.phien, "Na", 1, 2);
    const mc = await dem(a.phien, "tra_loi");
    const { id, truoc } = await aHocRoiGiuLai(page, context, a.email);
    await bDangNhapGiu(page, b.email);
    await vaoChonBe(page);
    await taiKhoan(page);
    await moXoaMay(page);
    await daDangXuat(page);
    expect(await cuaBe(page, id), "dữ liệu của bé A trên máy không đổi").toEqual(truoc);
    expect(await dem(b.phien, "be")).toBe(0);
    await aQuayLaiGuiDu(page, a, id, mc);
  } finally { await a.don(); await b.don(); }
});

test("(T8-2) B xoá toàn bộ dữ liệu gia đình: tài khoản B mất, bé của A trên máy và phần chưa gửi còn nguyên; A đăng nhập lại thì gửi đủ", async ({ page, context }) => {
  test.setTimeout(300_000);
  const a = await taoNguoiDung({ ten: "t8-xgd-a" }), b = await taoNguoiDung({ ten: "t8-xgd-b" });
  try {
    await taoBeCoDuLieu(a.phien, "Na", 1, 2);
    const mc = await dem(a.phien, "tra_loi");
    const { id, truoc } = await aHocRoiGiuLai(page, context, a.email);
    await bDangNhapGiu(page, b.email);
    await vaoChonBe(page);
    await taiKhoan(page);
    await page.getByRole("button", { name: "Xoá toàn bộ dữ liệu gia" }).click();
    await page.getByLabel("Gõ chữ XOA để xác nhận").fill("XOA");
    await page.getByRole("button", { name: "Xoá tất cả" }).click();
    await daDangXuat(page);
    await expect.poll(() => thuDangNhapApi(b.email, MAT_KHAU), { message: "tài khoản B đã bị xoá" }).toBe(false);
    expect(await cuaBe(page, id), "dữ liệu của bé A trên máy không đổi").toEqual(truoc);
    expect(await dem(a.phien, "be")).toBe(1);
    await aQuayLaiGuiDu(page, a, id, mc);
  } finally { await a.don(); await b.don(); }
});

test("(T8-3) máy có bé học thử và bé của A: B xoá máy chỉ được hỏi về bé học thử, 'Vẫn xoá' chỉ mất bé học thử", async ({ page, context }) => {
  test.setTimeout(300_000);
  const a = await taoNguoiDung({ ten: "t8-ht-a" }), b = await taoNguoiDung({ ten: "t8-ht-b" });
  try {
    await taoBeCoDuLieu(a.phien, "Na", 1, 2);
    const mc = await dem(a.phien, "tra_loi");
    const { id, truoc } = await aHocRoiGiuLai(page, context, a.email, true);
    await bDangNhapGiu(page, b.email);
    await expect(page.getByRole("heading", { name: CHUYEN })).toBeVisible({ timeout: 25_000 });
    await page.getByRole("button", { name: "Để sau, giữ trên máy" }).click();
    await taiKhoan(page);
    await moXoaMay(page);
    const hop = page.getByRole("dialog", { name: "Bé học thử chưa vào tài khoản" });
    await expect(hop).toContainText("Thu");
    await expect(hop, "bé của tài khoản khác không phải bé học thử").not.toContainText(/Bé [^.]*\bNa\b/);
    await hop.getByRole("button", { name: "Vẫn xoá, bỏ dữ liệu của bé" }).click();
    await daDangXuat(page);
    expect((await docKho(page, "be")).map((x) => x.bietDanh)).toEqual(["Na"]);
    expect(await cuaBe(page, id)).toEqual(truoc);
    await aQuayLaiGuiDu(page, a, id, mc);
  } finally { await a.don(); await b.don(); }
});

test("(T8-4) B bấm 'Không chuyển' ở màn chuyển tiến độ: chỉ xoá bé học thử, không liệt kê và không xoá bé của A", async ({ page, context }) => {
  test.setTimeout(300_000);
  const a = await taoNguoiDung({ ten: "t8-kc-a" }), b = await taoNguoiDung({ ten: "t8-kc-b" });
  try {
    await taoBeCoDuLieu(a.phien, "Na", 1, 2);
    const { id, truoc } = await aHocRoiGiuLai(page, context, a.email, true);
    await bDangNhapGiu(page, b.email);
    await expect(page.getByRole("heading", { name: CHUYEN })).toBeVisible({ timeout: 25_000 });
    const ds = page.getByRole("list", { name: "Các bé trên máy này" });
    await expect(ds).toContainText("Thu");
    await expect(ds).not.toContainText("Na");
    await page.getByRole("button", { name: "Không chuyển" }).click();
    await page.getByRole("dialog", { name: "Xoá tiến độ học thử trên máy này?" }).getByRole("button", { name: "Xoá tiến độ trên máy" }).click();
    await expect.poll(async () => (await docKho(page, "be")).map((x) => x.bietDanh)).toEqual(["Na"]);
    expect(await cuaBe(page, id)).toEqual(truoc);
    expect(await dem(b.phien, "be")).toBe(0);
  } finally { await a.don(); await b.don(); }
});
