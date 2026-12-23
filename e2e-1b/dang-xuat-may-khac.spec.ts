// Màn 6 (C13b): đặt mật khẩu mới thì các máy khác bị đăng xuất. "Máy khác" là một phiên đăng nhập thật lấy bằng API,
// kiểm thẳng máy chủ xem phiên đó còn dùng được không.
// Đã bỏ ô chọn "Đăng xuất các máy khác" (19/12/2026): máy chủ xác thực tự thu hồi phiên khác khi đổi mật khẩu nên
// bỏ dấu không có tác dụng gì. Màn hình chỉ báo trước, nên trường hợp "bỏ dấu thì phiên vẫn còn" không còn nữa.
// Vì máy chủ tự thu hồi, chỉ nhìn phiên thì không biết web có làm gì: đếm cả yêu cầu đăng xuất phạm vi "others".
import { expect, test, type Page } from "@playwright/test";
import { ANON, SB, dangNhapApi, docMa, donDep, fetchTin, moMan, taoNguoiDung, type Phien } from "./chung";

const MOI = "mat-khau-moi-67890";

/** Phiên của máy khác còn làm mới được không (mã HTTP của máy chủ xác thực) */
const lamMoi = async (p: Phien) => (await fetchTin(`${SB}/auth/v1/token?grant_type=refresh_token`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json" }, body: JSON.stringify({ refresh_token: p.refresh_token }) })).status;
const xemToi = async (p: Phien) => (await fetchTin(`${SB}/auth/v1/user`, { headers: { apikey: ANON, authorization: `Bearer ${p.access_token}` } })).status;

async function toiManDatMatKhau(page: Page, u: { email: string; daDung: Set<string> }) {
  await moMan(page, "/quen-mat-khau", "Quên mật khẩu");
  await page.getByLabel("Email").fill(u.email);
  await page.getByRole("button", { name: "Gửi mã" }).click();
  await expect(page.getByRole("heading", { name: "Nhập mã để đặt mật khẩu mới" })).toBeVisible();
  const { ma } = await docMa(u.email, u.daDung);
  await page.getByLabel("Mã số").fill(ma);
  await page.getByRole("button", { name: "Tiếp tục" }).click();
  await expect(page).toHaveURL(/#\/dat-mat-khau$/);
  await page.getByLabel("Mật khẩu mới").fill(MOI);
}

test("đặt mật khẩu mới: báo trước và đăng xuất phiên ở máy khác", async ({ page }) => {
  const u = await taoNguoiDung({ ten: "may-khac" });
  try {
    const mayKhac = await dangNhapApi(u.email);
    expect(await xemToi(mayKhac), "trước đó máy khác đang đăng nhập").toBe(200);
    await toiManDatMatKhau(page, u);
    await expect(page.getByText("Các máy khác sẽ được đăng xuất")).toBeVisible();
    await expect(page.getByRole("checkbox"), "không còn ô chọn").toHaveCount(0);
    let goiMayKhac = 0;
    page.on("request", (q) => { if (/\/auth\/v1\/logout\?.*scope=others/.test(q.url())) goiMayKhac++; });
    await page.getByRole("button", { name: "Lưu mật khẩu mới" }).click();
    await expect(page).not.toHaveURL(/dat-mat-khau/);
    expect(goiMayKhac, "số lần web xin đăng xuất các máy khác").toBe(1);
    expect(await xemToi(mayKhac), "mã truy cập của máy khác phải hết dùng được").toBeGreaterThanOrEqual(400);
    expect(await lamMoi(mayKhac), "máy khác không làm mới phiên được nữa").toBeGreaterThanOrEqual(400);
  } finally { await donDep(u.email, MOI); await donDep(u.email); }
});
