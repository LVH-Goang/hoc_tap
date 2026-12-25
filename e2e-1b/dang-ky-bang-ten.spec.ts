// Phụ huynh tự đăng ký bằng tên (không email), nhận mã khôi phục, quên mật khẩu tự đặt lại, lấy mã mới trong màn Tài khoản.
import { expect, test, type Page } from "@playwright/test";
import { ANON, ORIGIN_WEB, SB, dangNhapApi, demThu, donDep, moMan, ngauNhien, quaCong, sqlDb, thuDangNhapApi } from "./chung";
import { timTran } from "../e2e/chung";

const MK1 = "vuon rau nha minh", MK2 = "ca chep om dua 7", MK3 = "tre xanh dau ngo 3";
const docMaTrenMan = async (page: Page) => (await page.locator(".tk-ma dd").nth(1).innerText()).trim();
const anh = async (page: Page, ten: string) => {
  for (const rong of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width: rong, height: 800 });
    expect(await timTran(page), `${ten} ${rong}`).toEqual([]);
    if (process.env.CHUP && rong !== 390) await page.screenshot({ path: `anh-chup/dk-${ten}-${rong}.png` });
  }
};

test("đăng ký bằng tên, quên mật khẩu tự đặt lại bằng mã, lấy mã mới", async ({ page }) => {
  const ten = `me${ngauNhien()}`.slice(0, 30), email = `${ten}@phu-huynh.invalid`;
  let mk = MK1;
  sqlDb("delete from public.luot_dang_ky"); // các lần chạy trước trong cùng một giờ không tính vào giới hạn 5 lượt
  try {
    await moMan(page, "/dang-ky", "Tạo tài khoản phụ huynh");
    await anh(page, "dang-ky");
    await page.getByLabel("Tên đăng nhập hoặc email").fill(ten);
    await page.getByLabel("Mật khẩu", { exact: true }).fill(MK1);
    await page.getByRole("button", { name: "Tạo tài khoản" }).click();
    await expect(page.getByRole("heading", { name: "Giữ mã khôi phục" })).toBeVisible();
    const ma = await docMaTrenMan(page);
    expect(ma).toMatch(/^[A-Z2-9]{4}(-[A-Z2-9]{4}){2}$/);
    await anh(page, "ma");
    expect(await demThu(email)).toBe(0);
    await page.getByRole("button", { name: "Đã giữ mã, tiếp tục" }).click();
    await expect(page).toHaveURL(/\/dong-y$/);

    // Máy khác, quên mật khẩu
    const khac = await page.context().browser()!.newContext(), p2 = await khac.newPage();
    await moMan(p2, "/dang-nhap", "Phụ huynh đăng nhập");
    await p2.getByRole("link", { name: /Quên mật khẩu/ }).click();
    await p2.getByRole("button", { name: "Tài khoản dùng tên đăng nhập" }).click();
    const dat = p2.getByRole("button", { name: "Đặt mật khẩu mới" });
    await dat.click(); await expect(p2.getByRole("alert").first()).toBeVisible();
    await p2.getByLabel("Tên đăng nhập").fill(ten);
    await p2.getByLabel("Mã khôi phục").fill("AAAA-BBBB-CCCC");
    await p2.getByLabel("Mật khẩu mới").fill(MK2);
    await dat.click(); await expect(p2.getByText("Tên hoặc mã khôi phục chưa đúng")).toBeVisible();
    await anh(p2, "quen");
    await p2.getByLabel("Mã khôi phục").fill(ma.toLowerCase());
    await dat.click(); await expect(p2.getByRole("heading", { name: "Đã đổi mật khẩu" })).toBeVisible();
    mk = MK2;
    expect(await docMaTrenMan(p2)).not.toBe(ma);
    expect(await thuDangNhapApi(email, MK1)).toBe(false);
    await p2.getByRole("link", { name: "Đã giữ mã, đăng nhập" }).click();
    await p2.getByLabel("Email hoặc tên đăng nhập").fill(ten);
    await p2.getByLabel("Mật khẩu", { exact: true }).fill(MK2);
    await p2.getByRole("button", { name: "Đăng nhập" }).click();
    await expect(p2).toHaveURL(/\/dong-y$/);
    await p2.getByRole("checkbox", { name: /Tôi là phụ huynh và đồng ý/ }).check();
    await p2.getByRole("button", { name: "Đồng ý và tiếp tục" }).click();
    await expect(p2).toHaveURL(/\/ho-so-be$/);

    // Lấy mã mới ở màn Tài khoản
    await p2.goto("/tai-khoan"); await quaCong(p2);
    await p2.getByRole("button", { name: "Lấy mã mới" }).click();
    await p2.getByLabel("Mật khẩu hiện tại").fill("sai mat khau 1");
    await p2.getByRole("button", { name: "Tạo mã mới" }).click();
    await expect(p2.getByRole("alert").first()).toBeVisible();
    await p2.getByLabel("Mật khẩu hiện tại").fill(MK2);
    await p2.getByRole("button", { name: "Tạo mã mới" }).click();
    await expect(p2.locator(".tk-ma")).toBeVisible();
    await anh(p2, "tai-khoan");
    // Đổi mật khẩu thì mã khôi phục đổi theo, mã cũ hết dùng
    const maCu = await docMaTrenMan(p2); sqlDb("delete from public.luot_dang_ky");
    await p2.getByRole("button", { name: "Đã giữ mã" }).click();
    await p2.getByRole("button", { name: "Đổi mật khẩu" }).click();
    await p2.getByLabel("Mật khẩu hiện tại").fill(MK2); await p2.getByLabel("Mật khẩu mới").fill(MK3);
    await p2.getByRole("button", { name: "Lưu mật khẩu mới" }).click();
    await expect(p2.getByText("mã cũ hết dùng")).toBeVisible(); mk = MK3;
    const maMoi = await docMaTrenMan(p2); expect(maMoi).not.toBe(maCu);
    const datLai = (m: string) => p2.request.post(`${SB}/functions/v1/quen-mat-khau`, { headers: { apikey: ANON, origin: ORIGIN_WEB }, data: { viec: "dat-lai", ten, ma: m, matKhau: MK2 } }).then((r) => r.status());
    expect(await datLai(maCu), "mã cũ").toBe(400); expect(await datLai(maMoi), "mã mới").toBe(200); mk = MK2;
    expect((await dangNhapApi(email, MK2)).user.email).toBe(email);
    await khac.close();
  } finally { await donDep(email, mk); sqlDb("delete from public.luot_dang_ky"); }
});
