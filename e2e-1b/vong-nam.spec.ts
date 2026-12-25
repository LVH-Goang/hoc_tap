// Vòng năm: "Không chuyển, xoá" chỉ xoá bé học thử, không đụng bé của chính tài khoản còn phần chưa gửi (V-I);
// có mạng lại sau khi tải lại thì tự gửi, không cần bấm gì (V-F); lệnh xoá bé của tài khoản A không bị gửi bằng phiên của B (V-H).
// "Mất mạng" = chặn mọi yêu cầu tới Supabase (trang vẫn tải được từ máy chạy web).
import { moCong } from "../e2e/chung";
import { expect, test, type BrowserContext, type Page, type Route } from "@playwright/test";
import { KHOA_PHIEN, MAT_KHAU, ORIGIN_SB, dangNhapApi, dangNhapUI, dem, docCaiDat, docKho, docMa, donDep, emailMoi, lamMotLuot, moMan, taoBeCoDuLieu, taoNguoiDung, quaCong } from "./chung";

const chanSupabase = async (ctx: BrowserContext) => {
  const h = (r: Route) => r.abort("connectionrefused");
  const khop = (u: URL) => u.origin === ORIGIN_SB;
  await ctx.route(khop, h);
  return () => ctx.unroute(khop, h);
};
const vaoChonBe = (page: Page) => expect(page.getByRole("heading", { name: "Ai vào vườn hôm nay?", level: 1 })).toBeVisible({ timeout: 20_000 });
const hashTaiKhoan = async (page: Page) => {
  await page.evaluate(() => { history.pushState(null, "", "/tai-khoan"); dispatchEvent(new PopStateEvent("popstate")); }); await quaCong(page);
  await expect(page.getByRole("heading", { name: "Tài khoản", exact: true, level: 1 })).toBeVisible({ timeout: 20_000 });
};
const chuaGuiThat = async (page: Page) => {
  const tl = (await docKho(page, "traLoi")).filter((x) => x.daGui !== true && x.biTuChoi !== true).length;
  const lh = (await docKho(page, "luotHoc")).filter((x) => x.daGui !== true && x.biTuChoi !== true).length;
  return tl + lh;
};
/** Đợi đăng xuất XONG (phiên đã gỡ khỏi máy). click() trả về trước khi việc đăng xuất chạy xong: bỏ chặn mạng hay tải lại trang lúc đó thì
 *  người cũ vẫn còn đăng nhập và máy gửi lệnh của họ, đúng như thiết kế, nên test sẽ lúc qua lúc hỏng. */
const daDangXuat = (page: Page) => expect.poll(() => page.evaluate((k) => localStorage.getItem(k), KHOA_PHIEN), { message: "đăng xuất xong" }).toBeNull();
const dongBoNgay = async (page: Page) => {
  await page.getByRole("button", { name: "Đồng bộ ngay" }).click();
  await expect(page.getByText("Đã đồng bộ xong.")).toBeVisible({ timeout: 20_000 });
};

test("(V-I) trên máy có bé của chính tài khoản còn phần chưa gửi và bé học thử: 'Không chuyển, xoá' chỉ xoá bé học thử, dữ liệu chưa gửi còn nguyên và sau đó lên máy chủ", async ({ page, context }) => {
  test.setTimeout(300_000);
  const email = emailMoi("khong-chuyen-giu-be");
  try {
    // Học thử một lượt với bé "Thu" khi chưa đăng nhập, rồi đăng ký tới màn hỏi chuyển tiến độ
    await page.goto("/");
    await page.getByRole("link", { name: "Học thử ngay" }).click();
    await page.getByRole("radio", { name: "Lớp 1" }).check({ force: true });
    await page.getByLabel(/Biệt danh/).fill("Thu");
    await page.getByRole("button", { name: "Vào vườn" }).click();
    await page.waitForURL(/\/vuon/);
    await lamMotLuot(page, "T1-01");
    await moMan(page, "/dang-ky", "Tạo tài khoản phụ huynh");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Mật khẩu", { exact: true }).fill(MAT_KHAU);
    await page.getByRole("button", { name: "Tạo tài khoản" }).click();
    await expect(page.getByRole("heading", { name: "Nhập mã xác minh" })).toBeVisible();
    await page.getByLabel("Mã số").fill((await docMa(email)).ma);
    await page.getByRole("button", { name: "Xác minh" }).click();
    await expect(page.getByRole("heading", { name: "Cho phép lưu dữ liệu học của bé" })).toBeVisible();
    await page.getByRole("checkbox", { name: /Tôi là phụ huynh và đồng ý/ }).check();
    await page.getByRole("button", { name: "Đồng ý và tiếp tục" }).click();
    const tieuDe = page.getByRole("heading", { name: "Chuyển tiến độ học thử vào tài khoản?" });
    await expect(tieuDe).toBeVisible();
    // Mất mạng; tạo thêm bé Na của chính tài khoản (có chủ ngay) và học một lượt
    const bo = await chanSupabase(context);
    await page.evaluate(() => { history.pushState(null, "", "/be-moi"); dispatchEvent(new PopStateEvent("popstate")); });
    await page.getByRole("radio", { name: "Lớp 2" }).check({ force: true });
    await page.getByLabel(/Biệt danh/).fill("Na");
    await page.getByRole("button", { name: "Vào vườn" }).click();
    await page.waitForURL(/\/vuon/);
    const idNa = (await docKho(page, "be")).find((b) => b.bietDanh === "Na")!.id as string;
    // lamMotLuot tải lại trang: đợi máy nhớ bé Na là bé đang học, không thì lượt này tính cho bé Thu. Không đợi chủ của bé: chủ phải được ghi ngay.
    await expect.poll(() => docCaiDat(page, "beDangHoc")).toBe(idNa);
    await lamMotLuot(page, "T2-01");
    const chuaCuaNa = async () => {
      const tl = (await docKho(page, "traLoi")).filter((x) => x.beId === idNa && x.daGui !== true && x.biTuChoi !== true).length;
      const lh = (await docKho(page, "luotHoc")).filter((x) => x.beId === idNa && x.daGui !== true && x.biTuChoi !== true).length;
      return tl + lh;
    };
    const chuaNa = await chuaCuaNa();
    expect(chuaNa, "bé Na học lúc mất mạng còn 11 dòng chưa gửi (10 câu và 1 lượt)").toBeGreaterThanOrEqual(11);
    // Vào lại màn chuyển tiến độ: chỉ liệt kê bé học thử
    await page.evaluate(() => { history.pushState(null, "", "/chuyen-tien-do"); dispatchEvent(new PopStateEvent("popstate")); });
    await quaCong(page); // màn này nay cũng sau cổng PIN
    await expect(tieuDe).toBeVisible({ timeout: 20_000 });
    const ds = page.getByRole("list", { name: "Các bé trên máy này" });
    await expect(ds).toContainText("Thu");
    await expect(ds, "bé của chính tài khoản không phải là bé học thử").not.toContainText("Na");
    await page.getByRole("button", { name: "Không chuyển" }).click();
    await page.getByRole("dialog", { name: "Xoá tiến độ học thử trên máy này?" }).getByRole("button", { name: "Xoá tiến độ trên máy" }).click();
    await expect(page.getByRole("heading", { name: "Hồ sơ của các bé", level: 1 })).toBeVisible({ timeout: 20_000 });
    // Bé học thử mất, bé của tài khoản và phần chưa gửi còn
    expect((await docKho(page, "be")).map((b) => b.bietDanh), "chỉ còn bé của tài khoản").toEqual(["Na"]);
    expect(await chuaCuaNa(), "dữ liệu chưa gửi của bé Na không được mất").toBe(chuaNa);
    expect((await docKho(page, "traLoi")).every((x) => x.beId === idNa), "không còn câu của bé học thử").toBe(true);
    // Có mạng lại: phần chưa gửi lên máy chủ đủ
    await bo();
    await hashTaiKhoan(page);
    await dongBoNgay(page);
    const p = await dangNhapApi(email);
    await expect.poll(() => dem(p, "tra_loi")).toBe(10);
    expect(await dem(p, "be"), "bé Na lên máy chủ, bé học thử không lên").toBe(1);
  } finally { await donDep(email); }
});

test("(V-F) học lúc mất mạng, tải lại trang vẫn mất mạng, rồi mạng quay lại: dữ liệu tự lên máy chủ, không cần bấm gì", async ({ page, context }) => {
  test.setTimeout(300_000);
  const u = await taoNguoiDung({ ten: "tu-gui-sau-tai-lai" });
  try {
    await taoBeCoDuLieu(u.phien, "Na", 1, 2);
    const truoc = await dem(u.phien, "tra_loi");
    await dangNhapUI(page, u.email);
    await vaoChonBe(page);
    await page.getByRole("button", { name: /Na/ }).click(); await page.waitForURL(/\/vuon/);
    const bo = await chanSupabase(context);
    await lamMotLuot(page, "T2-01");
    expect(await chuaGuiThat(page)).toBeGreaterThanOrEqual(11);
    await page.reload(); // vẫn mất mạng: hàng đợi trong bộ nhớ trống
    await hashTaiKhoan(page);
    await page.waitForTimeout(2500);
    expect(await dem(u.phien, "tra_loi"), "còn mất mạng nên chưa có gì lên").toBe(truoc);
    // Mạng quay lại thật: trình duyệt bắn sự kiện offline rồi online
    await context.setOffline(true);
    await bo();
    await context.setOffline(false);
    await expect.poll(() => dem(u.phien, "tra_loi"), { timeout: 45_000, message: "không bấm gì, dữ liệu phải tự lên máy chủ khi có mạng lại" }).toBe(truoc + 10);
    await expect.poll(() => chuaGuiThat(page), { timeout: 20_000 }).toBe(0);
    await expect(page.getByText("Đã đồng bộ.", { exact: false }).first()).toBeVisible({ timeout: 20_000 });
  } finally { await u.don(); }
});

test("(V-H) A xoá bé lúc mất mạng rồi đăng xuất giữ dữ liệu; B đăng nhập và đồng bộ: lệnh xoá của A không bị gửi bằng phiên của B; A quay lại thì lệnh xoá mới đi", async ({ page, context }) => {
  test.setTimeout(300_000);
  const a = await taoNguoiDung({ ten: "xoa-be-a" });
  const b = await taoNguoiDung({ ten: "xoa-be-b" });
  try {
    await taoBeCoDuLieu(a.phien, "Na", 1, 2); await taoBeCoDuLieu(a.phien, "Mít", 1, 4);
    expect(await dem(a.phien, "be")).toBe(2);
    await dangNhapUI(page, a.email);
    await vaoChonBe(page);
    await page.getByRole("link", { name: "Phụ huynh" }).click();
    await moCong(page);
    await page.getByRole("link", { name: "Tài khoản", exact: true }).click();
    await page.getByRole("link", { name: "Mở hồ sơ các bé" }).click();
    await expect(page.getByRole("heading", { name: "Hồ sơ của các bé", level: 1 })).toBeVisible();
    const bo = await chanSupabase(context);
    await page.getByRole("button", { name: /^Xoá bé Mít · Lớp [1-5]$/ }).click();
    await page.getByRole("button", { name: "Xoá bé và dữ liệu học" }).click();
    await expect(page.getByText(/Đã xoá bé Mít · Lớp [1-5] khỏi máy này\./, { exact: false })).toBeVisible();
    // vuon.xoaBe không chờ việc ghi hàng xoá xong mới báo trên màn hình: máy chậm thì đọc ngay sẽ chưa thấy. Đợi kho ghi, kỳ vọng giữ nguyên.
    await expect.poll(async () => (await docCaiDat(page, "beXoaCho")) ?? "", { message: "lệnh xoá đang chờ trên máy" }).toMatch(/^[0-9a-f-]{36}$/i);
    const cho = (await docCaiDat(page, "beXoaCho")) ?? "";
    await page.getByRole("link", { name: "Tài khoản" }).click();
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await page.getByRole("button", { name: "Đăng xuất, giữ dữ liệu trên máy" }).click();
    await daDangXuat(page);
    await bo();
    // B đăng nhập trên cùng máy, giữ dữ liệu của A, đồng bộ
    const xoa: string[] = [];
    page.on("request", (r) => { if (r.method() === "DELETE" && r.url().includes("/rest/v1/be")) xoa.push(r.url()); });
    await dangNhapUI(page, b.email);
    await expect(page.getByRole("dialog", { name: "Máy này còn dữ liệu học của tài khoản khác" })).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: "Giữ trên máy, chỉ học thử" }).click();
    await vaoChonBe(page);
    await hashTaiKhoan(page);
    await dongBoNgay(page);
    await page.waitForTimeout(3000);
    expect(xoa, "phiên của B không được gửi lệnh xoá bé của A").toEqual([]);
    expect(await dem(a.phien, "be"), "bé Mít của A còn trên máy chủ").toBe(2);
    expect(await docCaiDat(page, "beXoaCho"), "lệnh xoá của A vẫn chờ trên máy").toBe(cho);
    // A quay lại: lệnh xoá mới đi
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await page.getByRole("button", { name: "Đăng xuất, giữ dữ liệu trên máy" }).click();
    await daDangXuat(page);
    await dangNhapUI(page, a.email);
    await vaoChonBe(page);
    await hashTaiKhoan(page);
    await dongBoNgay(page);
    await expect.poll(() => dem(a.phien, "be"), { timeout: 30_000 }).toBe(1);
  } finally { await a.don(); await b.don(); }
});
