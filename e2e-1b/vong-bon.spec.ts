// Vòng bốn: phần chưa gửi phải được đếm thật sau khi tải lại trang (N-A), hàng xoá và dừng đồng bộ cũng tính (V-B, V-D),
// bé tạo lúc mất mạng có chủ ngay nên không sang tài khoản khác trên máy dùng chung (N-B).
// "Mất mạng" ở đây là chặn mọi yêu cầu tới Supabase (trang vẫn tải được từ máy chạy web, nên tải lại trang được).
import { moCong } from "../e2e/chung";
import { expect, test, type BrowserContext, type Page, type Route } from "@playwright/test";
import { ORIGIN_SB, dangNhapUI, dem, docKho, lamMotLuot, rest, taoBeCoDuLieu, taoNguoiDung, quaCong } from "./chung";

const chanSupabase = async (ctx: BrowserContext) => {
  const h = (r: Route) => r.abort("connectionrefused");
  const khop = (u: URL) => u.origin === ORIGIN_SB; // cùng một hàm cho route và unroute (Playwright so sánh theo tham chiếu)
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
const moHopDangXuatXoa = async (page: Page) => {
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await page.getByRole("button", { name: "Đăng xuất và xoá dữ liệu trên máy" }).click();
};
const hopCanhBao = (page: Page) => page.getByRole("dialog", { name: "Còn phần chưa gửi lên tài khoản" });
const soTrongHop = async (page: Page) => Number((await hopCanhBao(page).innerText()).match(/Còn (\d+) phần/)?.[1]);
const dongBoNgay = async (page: Page) => {
  await page.getByRole("button", { name: "Đồng bộ ngay" }).click();
  await expect(page.getByText("Đã đồng bộ xong.")).toBeVisible({ timeout: 20_000 });
};

test("(N-A) học lúc mất mạng rồi tải lại trang: Tài khoản không nói 'Đã đồng bộ', đăng xuất và xoá máy hiện cảnh báo đúng số", async ({ page, context }) => {
  test.setTimeout(300_000);
  const u = await taoNguoiDung({ ten: "tai-lai-chua-gui" });
  try {
    await taoBeCoDuLieu(u.phien, "Na", 1, 2);
    const truoc = await dem(u.phien, "tra_loi");
    await dangNhapUI(page, u.email);
    await vaoChonBe(page);
    await page.getByRole("button", { name: /Na/ }).click(); await page.waitForURL(/\/vuon/);
    const bo = await chanSupabase(context);
    await lamMotLuot(page, "T2-01");
    const chua = await chuaGuiThat(page);
    expect(chua).toBeGreaterThanOrEqual(11);
    await page.reload();
    await hashTaiKhoan(page);
    await page.waitForTimeout(2500); // cho động cơ tính lại trạng thái sau khi tải lại
    await expect.soft(page.getByText("Đã đồng bộ.", { exact: false }), "còn dòng chưa gửi mà báo đã đồng bộ").toHaveCount(0);
    await expect.soft(page.getByText("Chưa đăng nhập nên tiến độ", { exact: false }), "đang đăng nhập (đầu trang ghi email) mà ô Đồng bộ nói 'Chưa đăng nhập'").toHaveCount(0);
    await expect.soft(page.getByText(new RegExp(`${chua + 1} phần`)).first(), "trạng thái phải nói đúng số phần đang chờ gửi").toBeVisible({ timeout: 3000 });
    await moHopDangXuatXoa(page);
    await expect(hopCanhBao(page)).toBeVisible({ timeout: 20_000 });
    expect(await soTrongHop(page), "số trong hộp phải bằng số dòng thật chưa gửi, cộng tiến độ").toBe(chua + 1);
    await page.getByRole("button", { name: "Chờ gửi xong rồi hãy đăng xuất" }).click();
    expect(await chuaGuiThat(page), "chờ thì dữ liệu còn nguyên").toBe(chua);
    // Có mạng: gửi nốt, máy chủ đủ câu
    await bo();
    await dongBoNgay(page);
    await expect.poll(() => dem(u.phien, "tra_loi")).toBe(truoc + 10);
    expect(await chuaGuiThat(page)).toBe(0);
  } finally { await u.don(); }
});

test("(V-B) xoá bé lúc mất mạng rồi đăng xuất và xoá dữ liệu máy: có cảnh báo vì lệnh xoá chưa gửi được", async ({ page, context }) => {
  test.setTimeout(300_000);
  const u = await taoNguoiDung({ ten: "xoa-roi-thoat" });
  try {
    await taoBeCoDuLieu(u.phien, "Na", 1, 2); await taoBeCoDuLieu(u.phien, "Mít", 1, 4);
    await dangNhapUI(page, u.email);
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
    expect(await dem(u.phien, "be"), "máy chủ chưa nhận lệnh xoá").toBe(2);
    await page.getByRole("link", { name: "Tài khoản" }).click();
    await expect(page.getByRole("heading", { name: "Tài khoản", exact: true, level: 1 })).toBeVisible();
    await moHopDangXuatXoa(page);
    await expect(hopCanhBao(page), "lệnh xoá bé chưa gửi được là một phần chưa gửi").toBeVisible({ timeout: 20_000 });
    expect(await soTrongHop(page)).toBe(1);
    await page.getByRole("button", { name: "Chờ gửi xong rồi hãy đăng xuất" }).click();
    await bo();
    await dongBoNgay(page);
    await expect.poll(() => dem(u.phien, "be")).toBe(1);
    // Hết hàng chờ: đăng xuất và xoá không còn cảnh báo
    await moHopDangXuatXoa(page);
    await expect(hopCanhBao(page)).toHaveCount(0);
    await expect(page).toHaveURL(/\/(gioi-thieu)?$|\/$/, { timeout: 15_000 });
  } finally { await u.don(); }
});

test("(V-D) bấm 'Dừng đồng bộ', học một lượt, đăng xuất và xoá dữ liệu máy: có cảnh báo, số đúng, và không có gì lên máy chủ", async ({ page }) => {
  test.setTimeout(300_000);
  const u = await taoNguoiDung({ ten: "dung-dong-bo" });
  try {
    await taoBeCoDuLieu(u.phien, "Na", 1, 2);
    const truoc = await dem(u.phien, "tra_loi");
    await dangNhapUI(page, u.email);
    await vaoChonBe(page);
    await page.getByRole("link", { name: "Phụ huynh" }).click();
    await moCong(page);
    await page.getByRole("link", { name: "Tài khoản", exact: true }).click();
    await page.getByRole("button", { name: "Dừng đồng bộ" }).click();
    await expect(page.getByText("Đã dừng đồng bộ.", { exact: false })).toBeVisible();
    await page.getByRole("link", { name: "Về chọn bé" }).click(); await vaoChonBe(page);
    await page.getByRole("button", { name: /Na/ }).click(); await page.waitForURL(/\/vuon/);
    await lamMotLuot(page, "T2-01");
    const chua = await chuaGuiThat(page);
    expect(chua).toBeGreaterThanOrEqual(11);
    await page.waitForTimeout(4000);
    expect(await dem(u.phien, "tra_loi"), "đã dừng đồng bộ thì không được gửi").toBe(truoc);
    await hashTaiKhoan(page);
    await moHopDangXuatXoa(page);
    await expect(hopCanhBao(page), "dừng đồng bộ không có nghĩa là dữ liệu đã an toàn").toBeVisible({ timeout: 20_000 });
    // Hộp và ô trạng thái đếm cả tiến độ (sao, đồ trang trí, huy hiệu) chưa gửi: học lúc mất mạng thì đúng thêm 1 phần ngoài câu và lượt
    expect(await soTrongHop(page)).toBe(chua + 1);
    await page.getByRole("button", { name: "Chờ gửi xong rồi hãy đăng xuất" }).click();
    expect(await chuaGuiThat(page)).toBe(chua);
  } finally { await u.don(); }
});

test("(N-B) A tạo bé lúc mất mạng, đăng xuất giữ dữ liệu, B đăng nhập: B hỏi hộp máy dùng chung, bé của A không lên tài khoản B", async ({ page, context }) => {
  test.setTimeout(300_000);
  const a = await taoNguoiDung({ ten: "tao-be-offline-a" });
  const b = await taoNguoiDung({ ten: "tao-be-offline-b" });
  try {
    await taoBeCoDuLieu(a.phien, "NaCu", 1, 2);
    const beA = await dem(a.phien, "be");
    await dangNhapUI(page, a.email);
    await vaoChonBe(page);
    await page.getByRole("link", { name: "Phụ huynh" }).click();
    await moCong(page);
    await page.getByRole("link", { name: "Tài khoản", exact: true }).click();
    await page.getByRole("link", { name: "Mở hồ sơ các bé" }).click();
    await expect(page.getByRole("heading", { name: "Hồ sơ của các bé", level: 1 })).toBeVisible();
    const bo = await chanSupabase(context);
    await page.getByRole("button", { name: "Thêm bé" }).click();
    await page.getByRole("radio", { name: "Lớp 3" }).check({ force: true });
    await page.getByLabel(/Biệt danh/).fill("BeOffline");
    await page.getByRole("button", { name: "Lưu" }).click();
    await expect(page.getByText(/^BeOffline · Lớp 3$/)).toBeVisible();
    expect(await dem(a.phien, "be"), "bé mới chưa lên máy chủ").toBe(beA);
    const khoBe = await docKho(page, "be");
    const moi = khoBe.find((x) => x.bietDanh === "BeOffline"); expect(moi).toBeTruthy();
    // chủ được ghi NGAY (không chờ máy chủ)
    expect(await page.evaluate((id) => new Promise<string | undefined>((ok, loi) => {
      const y = indexedDB.open("khu-vuon-hoc-tap"); y.onerror = () => loi(y.error);
      y.onsuccess = () => { const q = y.result.transaction("caiDat").objectStore("caiDat").get(`beChu:${id}`); q.onsuccess = () => { y.result.close(); ok(q.result); }; q.onerror = () => loi(q.error); };
    }), moi!.id), "beChu của bé tạo offline phải là tài khoản A ngay").toBe(a.phien.user.id);
    await page.getByRole("link", { name: "Tài khoản" }).click();
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await page.getByRole("button", { name: "Đăng xuất, giữ dữ liệu trên máy" }).click();
    await bo();
    await dangNhapUI(page, b.email);
    const hop = page.getByRole("dialog", { name: "Máy này còn dữ liệu học của tài khoản khác" });
    await expect(hop).toBeVisible({ timeout: 20_000 });
    await expect(hop).toContainText("BeOffline");
    await expect(page.getByRole("button", { name: "Giữ trên máy, chỉ học thử" })).toBeFocused();
    await page.getByRole("button", { name: "Giữ trên máy, chỉ học thử" }).click();
    await vaoChonBe(page);
    await page.getByRole("link", { name: "Phụ huynh" }).click();
    await moCong(page);
    await page.getByRole("link", { name: "Tài khoản", exact: true }).click();
    await dongBoNgay(page);
    await page.waitForTimeout(3000);
    expect(await dem(b.phien, "be"), "bé của A không được lên tài khoản B").toBe(0);
    expect((await rest(b.phien, "be?select=biet_danh")).json).toEqual([]);
    expect(await dem(a.phien, "be"), "bé offline của A cũng không lên tài khoản A qua B").toBe(beA);
  } finally { await a.don(); await b.don(); }
});

test("(N-A) học lúc mất mạng, bỏ chặn rồi tải lại ngay: không lúc nào Tài khoản báo 'Đã đồng bộ' khi còn dòng chưa gửi; cuối cùng dữ liệu lên đủ", async ({ page, context }) => {
  test.setTimeout(300_000);
  const u = await taoNguoiDung({ ten: "tai-lai-co-mang" });
  try {
    await taoBeCoDuLieu(u.phien, "Na", 1, 2);
    const truoc = await dem(u.phien, "tra_loi");
    await dangNhapUI(page, u.email);
    await vaoChonBe(page);
    await page.getByRole("button", { name: /Na/ }).click(); await page.waitForURL(/\/vuon/);
    const bo = await chanSupabase(context);
    await lamMotLuot(page, "T2-01");
    expect(await chuaGuiThat(page)).toBeGreaterThanOrEqual(11);
    await bo();
    await page.reload(); // ngay sau khi lượt học kết thúc, trước khi hẹn thử lại kịp chạy
    await hashTaiKhoan(page);
    const sai: string[] = [];
    for (let i = 0; i < 30; i++) {
      const chu = await page.getByRole("region", { name: "Đồng bộ" }).getByRole("status").innerText().catch(() => "");
      const chua = await chuaGuiThat(page);
      if (chua > 0 && /Đã đồng bộ/.test(chu)) sai.push(`lần ${i}: "${chu}" nhưng còn ${chua} dòng chưa gửi`);
      await page.waitForTimeout(250);
    }
    expect(sai, "báo đã đồng bộ khi còn dòng chưa gửi").toEqual([]);
    await expect.poll(() => dem(u.phien, "tra_loi"), { timeout: 40_000, message: "máy tự gửi nốt sau khi tải lại, hoặc bấm đồng bộ" }).toBe(truoc + 10).catch(async () => {
      await page.getByRole("button", { name: "Đồng bộ ngay" }).click();
      await expect(page.getByText("Đã đồng bộ xong.")).toBeVisible({ timeout: 20_000 });
      await expect.poll(() => dem(u.phien, "tra_loi")).toBe(truoc + 10);
    });
  } finally { await u.don(); }
});
