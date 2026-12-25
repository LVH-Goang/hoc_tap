// Vòng ba: đường đi bằng nút bấm tới Hồ sơ bé và Xoá bé (N4), xoá bé nói thật và xếp hàng xoá (N3), đổi tài khoản trên máy dùng chung (N2),
// cảnh báo phần chưa gửi khi đăng xuất (V3), ô mật khẩu hiện tại khi đổi email và mật khẩu (V4).
import { moCong } from "../e2e/chung";
import { expect, test, type Page } from "@playwright/test";
import {
  MAT_KHAU, demThu, dem, docCaiDat, docKho, docMa, dangNhapUI, donDep, emailMoi, lamMotLuot, rest, taoBeCoDuLieu, taoNguoiDung, thuDangNhapApi, quaCong,
} from "./chung";

const vaoChonBe = (page: Page) => expect(page.getByRole("heading", { name: "Ai vào vườn hôm nay?", level: 1 })).toBeVisible({ timeout: 20_000 });
const vaoTaiKhoanTuChonBe = async (page: Page) => {
  await page.getByRole("link", { name: "Phụ huynh" }).click();
  await moCong(page);
  await page.getByRole("link", { name: "Tài khoản", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Tài khoản", exact: true, level: 1 })).toBeVisible();
};
const vaoHoSoTuTaiKhoan = async (page: Page) => {
  await page.getByRole("link", { name: "Mở hồ sơ các bé" }).click();
  await expect(page.getByRole("heading", { name: "Hồ sơ của các bé", level: 1 })).toBeVisible();
};
const dongBoNgay = async (page: Page) => {
  await page.getByRole("button", { name: "Đồng bộ ngay" }).click();
  await expect(page.getByText("Đã đồng bộ xong.")).toBeVisible({ timeout: 20_000 });
};
const idCuaBe = async (page: Page, ten: string) => (await docKho(page, "be")).find((b) => b.bietDanh === ten)?.id as string | undefined;

test("(N4, N3) từ Chọn bé bấm nút tới Hồ sơ bé rồi Xoá bé: hộp hỏi nói thật, bé biến mất ở máy và máy chủ, đồng bộ không kéo về lại", async ({ page }) => {
  test.setTimeout(180_000);
  const u = await taoNguoiDung({ ten: "xoa-be" });
  try {
    await taoBeCoDuLieu(u.phien, "Na", 2, 2); await taoBeCoDuLieu(u.phien, "Mít", 2, 4);
    await dangNhapUI(page, u.email);
    await vaoChonBe(page);
    await expect(page.getByText("Mít", { exact: true })).toBeVisible();
    await vaoTaiKhoanTuChonBe(page);
    await vaoHoSoTuTaiKhoan(page);
    await page.getByRole("button", { name: /^Xoá bé Mít · Lớp [1-5]$/ }).click();
    const hop = page.getByRole("dialog", { name: /^Xoá bé Mít · Lớp [1-5]\?$/ });
    await expect(hop).toBeVisible();
    // Lời xoá phải nói thật: xoá khỏi máy ngay, trong tài khoản xoá khi đồng bộ được, có nhắc mất mạng, không hứa "xoá ngay lập tức mọi nơi"
    await expect(hop).toContainText(/xoá khỏi máy này ngay/);
    await expect(hop).toContainText(/trong tài khoản/i);
    await expect(hop).toContainText(/mất mạng/);
    await expect(hop).toContainText(/Không khôi phục được/);
    await page.getByRole("button", { name: "Xoá bé và dữ liệu học" }).click();
    await expect(page.getByText(/Đã xoá bé Mít · Lớp [1-5] khỏi máy này\./, { exact: false })).toBeVisible();
    await expect.poll(() => dem(u.phien, "be"), { message: "máy chủ còn đủ bé sau khi xoá Mít" }).toBe(1);
    expect((await rest(u.phien, "be?select=biet_danh")).json).toEqual([{ biet_danh: "Na" }]);
    expect(await idCuaBe(page, "Mít")).toBeUndefined();
    // Đồng bộ rồi quay lại: bé không về lại
    await page.getByRole("link", { name: "Tài khoản" }).click();
    await expect(page.getByRole("heading", { name: "Tài khoản", exact: true, level: 1 })).toBeVisible();
    await dongBoNgay(page);
    await page.getByRole("link", { name: "Về chọn bé" }).click();
    await vaoChonBe(page);
    await expect(page.getByText("Na", { exact: true })).toBeVisible();
    await expect(page.getByText("Mít", { exact: true })).toHaveCount(0);
    expect(await dem(u.phien, "be")).toBe(1);
  } finally { await u.don(); }
});

test("(N3) xoá bé lúc mất mạng: nói đúng là sẽ xoá trong tài khoản khi có mạng, máy chủ còn bé, có mạng rồi đồng bộ thì xoá, bé không về lại", async ({ page, context }) => {
  test.setTimeout(180_000);
  const u = await taoNguoiDung({ ten: "xoa-offline" });
  try {
    await taoBeCoDuLieu(u.phien, "Na", 2, 2); await taoBeCoDuLieu(u.phien, "Mít", 2, 4);
    await dangNhapUI(page, u.email);
    await vaoChonBe(page);
    await vaoTaiKhoanTuChonBe(page); await vaoHoSoTuTaiKhoan(page);
    const mitId = await idCuaBe(page, "Mít"); expect(mitId).toBeTruthy();
    await context.setOffline(true);
    await page.getByRole("button", { name: /^Xoá bé Mít · Lớp [1-5]$/ }).click();
    await page.getByRole("button", { name: "Xoá bé và dữ liệu học" }).click();
    await expect(page.getByText("Máy đang không có mạng nên trong tài khoản sẽ xoá khi có mạng trở lại.", { exact: false })).toBeVisible();
    expect(await idCuaBe(page, "Mít"), "bé phải mất khỏi máy ngay").toBeUndefined();
    expect(await docCaiDat(page, "beXoaCho"), "lệnh xoá phải được xếp hàng và sống qua tải lại").toContain(mitId);
    expect(await dem(u.phien, "be"), "máy chủ chưa được xoá khi mất mạng").toBe(2);
    await context.setOffline(false);
    await page.getByRole("link", { name: "Tài khoản" }).click();
    await expect(page.getByRole("heading", { name: "Tài khoản", exact: true, level: 1 })).toBeVisible();
    await dongBoNgay(page);
    await expect.poll(() => dem(u.phien, "be")).toBe(1);
    expect(await idCuaBe(page, "Mít")).toBeUndefined();
    expect(await docCaiDat(page, "beXoaCho") ?? "").toBe("");
    // Tải lại trang rồi đồng bộ lại: vẫn không về
    await page.reload(); await quaCong(page); await expect(page.getByRole("heading", { name: "Tài khoản", exact: true, level: 1 })).toBeVisible({ timeout: 15_000 });
    await dongBoNgay(page);
    expect(await idCuaBe(page, "Mít")).toBeUndefined();
    expect(await dem(u.phien, "be")).toBe(1);
  } finally { await u.don(); }
});

/** Đăng nhập A, học dở, đăng xuất giữ dữ liệu trên máy; trả về để B đăng nhập vào cùng máy */
async function mayConDuLieuCuaA(page: Page) {
  const a = await taoNguoiDung({ ten: "may-chung-a" });
  const b = await taoNguoiDung({ ten: "may-chung-b" });
  await taoBeCoDuLieu(a.phien, "NaCuaA", 2, 2);
  await dangNhapUI(page, a.email);
  await vaoChonBe(page);
  await expect(page.getByText("NaCuaA", { exact: true })).toBeVisible();
  await vaoTaiKhoanTuChonBe(page);
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await page.getByRole("button", { name: "Đăng xuất, giữ dữ liệu trên máy" }).click();
  await expect(page).toHaveURL(/\/(gioi-thieu|)$|\/$/);
  expect(await idCuaBe(page, "NaCuaA"), "bé của A còn trên máy sau khi giữ dữ liệu").toBeTruthy();
  return { a, b };
}

test("(N2) máy dùng chung: B đăng nhập thấy hộp hỏi, nút mặc định là 'Giữ trên máy, chỉ học thử', dữ liệu của A không lên tài khoản B dù đồng bộ và học thêm", async ({ page }) => {
  test.setTimeout(300_000);
  const { a, b } = await mayConDuLieuCuaA(page);
  try {
    const demA = { be: await dem(a.phien, "be"), tl: await dem(a.phien, "tra_loi"), lh: await dem(a.phien, "luot_hoc") };
    await dangNhapUI(page, b.email);
    const hop = page.getByRole("dialog", { name: "Máy này còn dữ liệu học của tài khoản khác" });
    await expect(hop).toBeVisible({ timeout: 20_000 });
    await expect(hop).toContainText("NaCuaA");
    await expect(page.getByRole("button", { name: "Giữ trên máy, chỉ học thử" }), "lựa chọn an toàn phải được chọn sẵn").toBeFocused();
    await page.getByRole("button", { name: "Giữ trên máy, chỉ học thử" }).click();
    await vaoChonBe(page);
    // Bé của A vẫn còn trên máy để học thử; B bấm đồng bộ
    await vaoTaiKhoanTuChonBe(page);
    await dongBoNgay(page);
    // và học thêm một lượt bằng bé của A trong lúc B đăng nhập
    await page.getByRole("link", { name: "Về chọn bé" }).click(); await vaoChonBe(page);
    await page.getByRole("button", { name: /NaCuaA/ }).click(); await page.waitForURL(/\/vuon/);
    await lamMotLuot(page, "T2-01");
    await page.waitForTimeout(6000);
    await page.evaluate(() => { history.pushState(null, "", "/tai-khoan"); dispatchEvent(new PopStateEvent("popstate")); }); await quaCong(page);
    await expect(page.getByRole("heading", { name: "Tài khoản", exact: true, level: 1 })).toBeVisible();
    await dongBoNgay(page);
    expect(await dem(b.phien, "be"), "tài khoản B không được có bé của A").toBe(0);
    expect(await dem(b.phien, "tra_loi")).toBe(0);
    expect(await dem(b.phien, "luot_hoc")).toBe(0);
    expect({ be: await dem(a.phien, "be"), tl: await dem(a.phien, "tra_loi"), lh: await dem(a.phien, "luot_hoc") }, "tài khoản A không bị đụng").toEqual(demA);
    expect(await idCuaBe(page, "NaCuaA")).toBeTruthy();
  } finally { await a.don(); await b.don(); }
});

test("(N2) máy dùng chung: chọn 'Xoá dữ liệu đó khỏi máy này' thì bé của A mất khỏi máy, tài khoản A còn nguyên, B không có gì", async ({ page }) => {
  test.setTimeout(240_000);
  const { a, b } = await mayConDuLieuCuaA(page);
  try {
    const demA = await dem(a.phien, "tra_loi"), beA = await dem(a.phien, "be");
    await dangNhapUI(page, b.email);
    await expect(page.getByRole("dialog", { name: "Máy này còn dữ liệu học của tài khoản khác" })).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: "Xoá dữ liệu đó khỏi máy này" }).click();
    await vaoChonBe(page).catch(() => {}); // B chưa có bé: có thể sang Hồ sơ bé
    await page.waitForTimeout(3000);
    expect(await idCuaBe(page, "NaCuaA"), "bé của A phải mất khỏi máy").toBeUndefined();
    expect(await dem(a.phien, "tra_loi"), "xoá ở máy không được xoá trên tài khoản A").toBe(demA);
    expect(await dem(a.phien, "be")).toBe(beA);
    expect(await dem(b.phien, "be")).toBe(0);
  } finally { await a.don(); await b.don(); }
});

test("(V3) đăng xuất và xoá dữ liệu máy khi còn phần chưa gửi: cảnh báo đúng số, nút an toàn chọn sẵn, chọn chờ thì dữ liệu còn, gửi xong mới đăng xuất không cảnh báo", async ({ page, context }) => {
  test.setTimeout(300_000);
  const u = await taoNguoiDung({ ten: "chua-gui" });
  try {
    await taoBeCoDuLieu(u.phien, "Na", 2, 2);
    const truoc = await dem(u.phien, "tra_loi");
    await dangNhapUI(page, u.email);
    await vaoChonBe(page);
    await page.getByRole("button", { name: /Na/ }).click(); await page.waitForURL(/\/vuon/);
    await context.setOffline(true);
    await lamMotLuot(page, "T2-01");
    const chua = (await docKho(page, "traLoi")).filter((x) => x.daGui !== true).length;
    expect(chua).toBeGreaterThanOrEqual(10);
    await page.evaluate(() => { history.pushState(null, "", "/tai-khoan"); dispatchEvent(new PopStateEvent("popstate")); }); await quaCong(page);
    await expect(page.getByRole("heading", { name: "Tài khoản", exact: true, level: 1 })).toBeVisible();
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await page.getByRole("button", { name: "Đăng xuất và xoá dữ liệu trên máy" }).click();
    const hop = page.getByRole("dialog", { name: "Còn phần chưa gửi lên tài khoản" });
    await expect(hop).toBeVisible({ timeout: 20_000 });
    await expect(hop).toContainText(/Còn \d+ phần học của bé chưa gửi/);
    const so = Number((await hop.innerText()).match(/Còn (\d+) phần/)?.[1]);
    const luotChua = (await docKho(page, "luotHoc")).filter((x) => x.daGui !== true).length;
    expect(so).toBeGreaterThan(0);
    // Hộp và ô trạng thái đếm cả tiến độ (sao, đồ trang trí, huy hiệu) chưa gửi: học lúc mất mạng thì đúng thêm 1 phần ngoài câu và lượt
    expect.soft(so, `số "phần chưa gửi" trong hộp phải bằng số dòng thật chưa gửi (${chua} câu + ${luotChua} lượt + 1 tiến độ)`).toBe(chua + luotChua + 1);
    await expect.soft(page.getByRole("button", { name: "Chờ gửi xong rồi hãy đăng xuất" }), "nút an toàn phải được chọn sẵn").toBeFocused();
    await page.getByRole("button", { name: "Chờ gửi xong rồi hãy đăng xuất" }).click();
    await expect(hop).toBeHidden();
    expect((await docKho(page, "traLoi")).length, "chờ thì không xoá gì").toBeGreaterThanOrEqual(10);
    await expect(page.getByRole("heading", { name: "Tài khoản", exact: true, level: 1 })).toBeVisible();
    // Có mạng, gửi nốt, rồi đăng xuất và xoá: không còn cảnh báo, máy chủ đủ 10 câu
    await context.setOffline(false);
    await dongBoNgay(page);
    await expect.poll(() => dem(u.phien, "tra_loi")).toBe(truoc + chua);
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await page.getByRole("button", { name: "Đăng xuất và xoá dữ liệu trên máy" }).click();
    await expect(page.getByRole("dialog", { name: "Còn phần chưa gửi lên tài khoản" })).toHaveCount(0);
    await expect(page).toHaveURL(/\/(gioi-thieu)?$|\/$/, { timeout: 15_000 });
    expect(await idCuaBe(page, "Na")).toBeUndefined();
    expect(await dem(u.phien, "tra_loi"), "đủ mọi câu đã học lên máy chủ trước khi xoá").toBe(truoc + chua);
  } finally { await u.don(); }
});

test("(V3) chọn 'Vẫn xoá, bỏ N phần chưa gửi': phần chưa gửi mất thật ở máy và không có trên máy chủ (đúng như đã cảnh báo)", async ({ page, context }) => {
  test.setTimeout(240_000);
  const u = await taoNguoiDung({ ten: "van-xoa" });
  try {
    await taoBeCoDuLieu(u.phien, "Na", 2, 2);
    const truoc = await dem(u.phien, "tra_loi");
    await dangNhapUI(page, u.email);
    await vaoChonBe(page);
    await page.getByRole("button", { name: /Na/ }).click(); await page.waitForURL(/\/vuon/);
    await context.setOffline(true);
    await lamMotLuot(page, "T2-01");
    await page.evaluate(() => { history.pushState(null, "", "/tai-khoan"); dispatchEvent(new PopStateEvent("popstate")); }); await quaCong(page);
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await page.getByRole("button", { name: "Đăng xuất và xoá dữ liệu trên máy" }).click();
    await expect(page.getByRole("dialog", { name: "Còn phần chưa gửi lên tài khoản" })).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: /Vẫn xoá, bỏ \d+ phần chưa gửi/ }).click();
    await expect(page).toHaveURL(/\/(gioi-thieu)?$|\/$/, { timeout: 15_000 });
    await context.setOffline(false);
    expect(await idCuaBe(page, "Na")).toBeUndefined();
    expect(await dem(u.phien, "tra_loi"), "câu chưa gửi không lên được máy chủ sau khi đã chọn bỏ").toBe(truoc);
  } finally { await u.don(); }
});

test("(V4) đổi mật khẩu cần mật khẩu hiện tại: thiếu, sai thì không đổi; đúng thì đổi, mật khẩu cũ hết dùng", async ({ page }) => {
  test.setTimeout(180_000);
  const u = await taoNguoiDung({ ten: "doi-mk" });
  const MOI = "mat-khau-moi-67890";
  try {
    await taoBeCoDuLieu(u.phien, "Na", 1, 2);
    await dangNhapUI(page, u.email);
    await vaoChonBe(page);
    await vaoTaiKhoanTuChonBe(page);
    await page.getByRole("button", { name: "Đổi mật khẩu" }).click();
    const hienTai = page.getByLabel("Mật khẩu hiện tại"), moi = page.getByLabel("Mật khẩu mới");
    await expect(hienTai).toBeVisible(); await expect(moi).toBeVisible();
    // Thiếu mật khẩu hiện tại: báo ngay dưới ô, không gọi đổi
    await moi.fill(MOI);
    await page.getByRole("button", { name: "Lưu mật khẩu mới" }).click();
    await expect(page.getByRole("alert")).toContainText("Gõ mật khẩu hiện tại nhé");
    await expect(hienTai).toHaveAccessibleDescription(/Gõ mật khẩu hiện tại nhé/);
    await expect(hienTai).toBeFocused();
    expect(await thuDangNhapApi(u.email, MOI), "chưa được đổi").toBe(false);
    // Sai mật khẩu hiện tại
    await hienTai.fill("sai-mat-khau-hien-tai");
    await page.getByRole("button", { name: "Lưu mật khẩu mới" }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();
    await expect(page.getByText("Đã đổi mật khẩu.")).toHaveCount(0);
    expect(await thuDangNhapApi(u.email, MOI), "sai mật khẩu hiện tại thì không được đổi").toBe(false);
    expect(await thuDangNhapApi(u.email, MAT_KHAU)).toBe(true);
    // Đúng
    await hienTai.fill(MAT_KHAU);
    await page.getByRole("button", { name: "Lưu mật khẩu mới" }).click();
    await expect(page.getByText("Đã đổi mật khẩu.")).toBeVisible({ timeout: 15_000 });
    expect(await thuDangNhapApi(u.email, MOI)).toBe(true);
    expect(await thuDangNhapApi(u.email, MAT_KHAU), "mật khẩu cũ hết dùng").toBe(false);
  } finally { await donDep(u.email, MOI).catch(() => donDep(u.email)); }
});

test("(V4) đổi email cần mật khẩu hiện tại: thiếu hoặc sai thì không gửi mã; đúng thì gửi mã tới email mới và đổi được", async ({ page }) => {
  test.setTimeout(180_000);
  const u = await taoNguoiDung({ ten: "doi-email" });
  const emailMoiDoi = emailMoi("doi-email-moi");
  let emailCuoi = u.email;
  try {
    await taoBeCoDuLieu(u.phien, "Na", 1, 2);
    await dangNhapUI(page, u.email);
    await vaoChonBe(page);
    await vaoTaiKhoanTuChonBe(page);
    await page.getByRole("button", { name: "Đổi email" }).click();
    const moi = page.getByLabel("Email mới"), hienTai = page.getByLabel("Mật khẩu hiện tại");
    await moi.fill(emailMoiDoi);
    await page.getByRole("button", { name: "Gửi mã tới email mới" }).click();
    await expect(page.getByRole("alert")).toContainText("Gõ mật khẩu hiện tại nhé");
    await expect(hienTai).toHaveAccessibleDescription(/Gõ mật khẩu hiện tại nhé/);
    await hienTai.fill("sai-mat-khau-hien-tai");
    await page.getByRole("button", { name: "Gửi mã tới email mới" }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();
    await expect(page.getByLabel("Mã số trong email mới")).toHaveCount(0);
    await page.waitForTimeout(1500);
    expect(await demThu(emailMoiDoi), "sai mật khẩu thì không được gửi mã tới email mới").toBe(0);
    await hienTai.fill(MAT_KHAU);
    await page.getByRole("button", { name: "Gửi mã tới email mới" }).click();
    await expect(page.getByLabel("Mã số trong email mới")).toBeVisible({ timeout: 20_000 });
    const { ma } = await docMa(emailMoiDoi);
    await page.getByLabel("Mã số trong email mới").fill(ma);
    await page.getByRole("button", { name: "Xác nhận đổi email" }).click();
    await expect(page.getByText("Đã đổi email.")).toBeVisible({ timeout: 20_000 });
    expect(await thuDangNhapApi(emailMoiDoi, MAT_KHAU)).toBe(true);
    expect(await thuDangNhapApi(u.email, MAT_KHAU), "email cũ hết dùng").toBe(false);
    emailCuoi = emailMoiDoi;
  } finally { await donDep(emailCuoi).catch(() => {}); }
});
