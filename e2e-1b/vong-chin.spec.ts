// Vòng chín: token hết hạn lúc mất mạng thì phụ huynh vẫn là chủ của bé. Trước khi sửa, thư viện trả phiên rỗng, bé nhà mình bị coi là
// "của tài khoản khác" và "Đăng xuất và xoá dữ liệu trên máy" không xoá gì (máy dùng chung còn nguyên dữ liệu của bé).
// "Mất mạng" = chặn mọi yêu cầu tới Supabase. Không tải lại trang: tab đang mở lúc token hết hạn.
import { expect, test, type Page } from "@playwright/test";
import { KHOA_PHIEN, ORIGIN_SB, dangNhapUI, docKho, lamMotLuot, taoBeCoDuLieu, taoNguoiDung, quaCong } from "./chung";

const chuaGui = async (page: Page) => {
  const tl = (await docKho(page, "traLoi")).filter((x) => x.daGui !== true && x.biTuChoi !== true).length;
  const lh = (await docKho(page, "luotHoc")).filter((x) => x.daGui !== true && x.biTuChoi !== true).length;
  return tl + lh;
};

for (const hocThem of [true, false]) {
  test(`(P9) token hết hạn lúc mất mạng, ${hocThem ? "còn phần chưa gửi" : "không còn gì chưa gửi"}: 'Đăng xuất và xoá dữ liệu trên máy' vẫn xoá bé của mình`, async ({ page, context }) => {
    test.setTimeout(400_000);
    const u = await taoNguoiDung({ ten: "het-han-offline" });
    try {
      await taoBeCoDuLieu(u.phien, "Na", 1, 2);
      await dangNhapUI(page, u.email);
      await expect(page.getByRole("heading", { name: "Ai vào vườn hôm nay?", level: 1 })).toBeVisible({ timeout: 20_000 });
      await page.getByRole("button", { name: /Na/ }).click(); await page.waitForURL(/\/vuon/);

      let lamMoi = 0, lanDau = 0;
      await context.route((url) => url.origin === ORIGIN_SB, (r) => {
        if (/\/auth\/v1\/token/.test(r.request().url())) { lamMoi++; lanDau ||= Date.now(); }
        return r.abort("connectionrefused");
      });
      if (hocThem) await lamMotLuot(page, "T2-01");
      const chua = await chuaGui(page);
      if (hocThem) expect(chua).toBeGreaterThanOrEqual(11); else expect(chua).toBe(0);
      // Cho token hết hạn ngay trong tab đang mở
      await page.evaluate((k) => { const p = JSON.parse(localStorage.getItem(k)!); p.expires_at = Math.floor(Date.now() / 1000) - 3600; localStorage.setItem(k, JSON.stringify(p)); }, KHOA_PHIEN);
      await page.evaluate(() => { history.pushState(null, "", "/tai-khoan"); dispatchEvent(new PopStateEvent("popstate")); });
      // Đợi thư viện thử làm mới token và bỏ cuộc: nó tự thử lại trong khoảng 30 giây
      await expect.poll(() => lamMoi, { timeout: 60_000, message: "thư viện phải thử làm mới token đã hết hạn" }).toBeGreaterThan(0);
      // Một đợt thử lại kéo dài tối đa 30 giây (khoảng cách giữa hai lần tới gần 13 giây, nên "im một lúc" chưa phải là xong). Đợi qua hẳn đợt đầu.
      await expect.poll(() => Date.now() - lanDau, { timeout: 60_000, intervals: [1000] }).toBeGreaterThan(35_000);

      await quaCong(page, 60_000);
      await expect(page.getByRole("heading", { name: "Tài khoản", exact: true, level: 1 }), "mất mạng không được coi là đã đăng xuất").toBeVisible({ timeout: 60_000 });
      await page.getByRole("button", { name: "Đăng xuất" }).click();
      await page.getByRole("button", { name: "Đăng xuất và xoá dữ liệu trên máy" }).click();
      // Mỗi lần hỏi phiên thư viện lại thử mạng (tới khoảng 30 giây) nên phải đợi lâu hơn thường
      if (hocThem) {
        const hop = page.getByRole("dialog", { name: "Còn phần chưa gửi lên tài khoản" });
        await expect(hop, "còn phần chưa gửi thì phải cảnh báo").toBeVisible({ timeout: 90_000 });
        // Hộp và ô trạng thái đếm cả tiến độ (sao, đồ trang trí, huy hiệu) chưa gửi: học lúc mất mạng thì đúng thêm 1 phần ngoài câu và lượt
        await expect(hop).toContainText(`Còn ${chua + 1} phần`);
        expect((await docKho(page, "be")).map((b) => b.bietDanh), "chưa xác nhận thì chưa xoá").toEqual(["Na"]);
        await hop.getByRole("button", { name: `Vẫn xoá, bỏ ${chua + 1} phần chưa gửi` }).click();
      }
      await expect.poll(async () => (await docKho(page, "be")).map((b) => b.bietDanh), { timeout: 120_000, message: "bé của mình phải bị xoá khỏi máy" }).toEqual([]);
      expect(await docKho(page, "traLoi")).toEqual([]);
      expect(await docKho(page, "luotHoc")).toEqual([]);
      await expect.poll(() => page.evaluate((k) => localStorage.getItem(k), KHOA_PHIEN), { timeout: 60_000, message: "phiên được gỡ khỏi máy" }).toBeNull();
    } finally { await u.don(); }
  });
}
