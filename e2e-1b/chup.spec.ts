// Chụp mười màn hình 1B (bình thường và lỗi) ở 390px và 1280px vào anh-chup/1b/. Chỉ chạy khi đặt CHUP=1.
import { moCong } from "../e2e/chung";
import { test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { MAN_HINH, mayMoi, taoNguon, donXacMinh, emailXacMinh, type Nguon } from "./man-hinh";
import { dangNhapUI, lamMotLuot, taoBeCoDuLieu, taoNguoiDung, quaCong } from "./chung";

test.skip(!process.env.CHUP, "Chỉ chụp ảnh khi đặt CHUP=1");

for (const [rong, cao] of [[390, 844], [1280, 800]] as const) {
  test(`chụp mười màn hình ở ${rong}px`, async ({ browser }) => {
    test.setTimeout(600_000);
    mkdirSync("anh-chup/1b", { recursive: true });
    const ng: Nguon = await taoNguon();
    try {
      for (const man of MAN_HINH) {
        const m = await mayMoi(browser, rong, cao, man.phien === "khong" ? undefined : man.phien === "khoi-phuc" ? ng.phienKhoiPhuc : ng.phien, man.phien === "khoi-phuc");
        try {
          await man.binhThuong(m.page, ng);
          await m.page.evaluate(() => document.fonts.ready); await m.page.waitForTimeout(300);
          await m.page.screenshot({ path: `anh-chup/1b/${man.ma}-${rong}-binh-thuong.png`, fullPage: true });
          await man.loi(m.page, ng); await m.page.waitForTimeout(300);
          await m.page.screenshot({ path: `anh-chup/1b/${man.ma}-${rong}-loi.png`, fullPage: true });
          if (man.ma === "g4") { const e = emailXacMinh(m.page); if (e) void donXacMinh(e); }
        } finally { await m.ctx.close(); }
      }
    } finally { await ng.don(); }
  });
}

// Các hộp hỏi và form thêm ở vòng ba: xoá bé, đổi email, đổi mật khẩu, đăng xuất, máy dùng chung, còn phần chưa gửi
for (const [rong, cao] of [[390, 844], [1280, 800]] as const) {
  test(`chụp các hộp hỏi và form mới ở ${rong}px`, async ({ browser }) => {
    test.setTimeout(600_000);
    mkdirSync("anh-chup/1b", { recursive: true });
    const ng: Nguon = await taoNguon();
    const chup = (page: import("@playwright/test").Page, ten: string) => page.screenshot({ path: `anh-chup/1b/${ten}-${rong}.png`, fullPage: true });
    try {
      // Hồ sơ bé: hộp hỏi xoá bé; Tài khoản: form đổi email, đổi mật khẩu, hộp đăng xuất
      const m = await mayMoi(browser, rong, cao, ng.phien);
      try {
        const g8 = MAN_HINH.find((x) => x.ma === "g8")!;
        await g8.binhThuong(m.page, ng);
        await m.page.getByRole("button", { name: /^Xoá bé Mít · Lớp [1-5]$/ }).click();
        await m.page.getByRole("dialog", { name: /^Xoá bé Mít · Lớp [1-5]\?$/ }).waitFor(); await m.page.waitForTimeout(300);
        await chup(m.page, "g8-hop-xoa-be");
        await m.page.keyboard.press("Escape");
        await m.page.getByRole("link", { name: "Tài khoản" }).click();
        await m.page.getByRole("heading", { name: "Tài khoản", exact: true, level: 1 }).waitFor();
        await chup(m.page, "g10-co-muc-ho-so-cac-be");
        await m.page.getByRole("button", { name: "Đổi email" }).click();
        await m.page.waitForTimeout(250); await chup(m.page, "g10-form-doi-email");
        await m.page.getByLabel("Email mới").fill("khong-phai-email");
        await m.page.getByRole("button", { name: "Gửi mã tới email mới" }).click();
        await m.page.waitForTimeout(300); await chup(m.page, "g10-form-doi-email-loi");
        await m.page.getByRole("button", { name: "Huỷ" }).click();
        await m.page.getByRole("button", { name: "Đổi mật khẩu" }).click();
        await m.page.waitForTimeout(250); await chup(m.page, "g10-form-doi-mat-khau");
        await m.page.getByLabel("Mật khẩu mới").fill("ngan");
        await m.page.getByRole("button", { name: "Lưu mật khẩu mới" }).click();
        await m.page.waitForTimeout(300); await chup(m.page, "g10-form-doi-mat-khau-loi");
        await m.page.getByRole("button", { name: "Huỷ" }).click();
        await m.page.getByRole("button", { name: "Đăng xuất" }).click();
        await m.page.getByRole("dialog", { name: "Xoá dữ liệu học trên máy này không?" }).waitFor(); await m.page.waitForTimeout(300);
        await chup(m.page, "g10-hop-dang-xuat");
      } finally { await m.ctx.close(); }
      // Còn phần chưa gửi (mất mạng rồi học một lượt)
      const m2 = await mayMoi(browser, rong, cao);
      const b = await taoNguoiDung({ ten: "chup-v3" });
      try {
        await taoBeCoDuLieu(b.phien, "Na", 1, 2);
        await dangNhapUI(m2.page, b.email);
        await m2.page.getByRole("heading", { name: "Ai vào vườn hôm nay?" }).waitFor({ timeout: 20_000 });
        await m2.page.getByRole("button", { name: /Na/ }).click(); await m2.page.waitForURL(/\/vuon/);
        await m2.ctx.setOffline(true);
        await lamMotLuot(m2.page, "T2-01");
        await m2.page.evaluate(() => { history.pushState(null, "", "/tai-khoan"); dispatchEvent(new PopStateEvent("popstate")); }); await quaCong(m2.page);
        await m2.page.getByRole("button", { name: "Đăng xuất" }).click();
        await m2.page.getByRole("button", { name: "Đăng xuất và xoá dữ liệu trên máy" }).click();
        await m2.page.getByRole("dialog", { name: "Còn phần chưa gửi lên tài khoản" }).waitFor({ timeout: 20_000 }); await m2.page.waitForTimeout(300);
        await chup(m2.page, "g10-hop-con-phan-chua-gui");
        await m2.ctx.setOffline(false);
        await m2.page.getByRole("button", { name: /Vẫn xoá, bỏ \d+ phần chưa gửi/ }).click();
        // Máy dùng chung: người khác đăng nhập
        const c = await taoNguoiDung({ ten: "chup-n2" });
        try {
          await m2.page.waitForTimeout(500);
          // dữ liệu đã xoá ở trên: tạo lại một bé thuộc tài khoản b ở máy này để B' đăng nhập thấy hộp hỏi
          await dangNhapUI(m2.page, b.email);
          await m2.page.getByRole("heading", { name: "Ai vào vườn hôm nay?" }).waitFor({ timeout: 20_000 });
          // Chặng 3 (C9): "Phụ huynh" không còn dẫn thẳng tới Tài khoản mà qua cổng phụ huynh rồi tới góc phụ huynh
          await m2.page.getByRole("link", { name: "Phụ huynh" }).click();
          await moCong(m2.page);
          await m2.page.getByRole("link", { name: "Tài khoản" }).click();
          await m2.page.getByRole("button", { name: "Đăng xuất" }).click();
          await m2.page.getByRole("button", { name: "Đăng xuất, giữ dữ liệu trên máy" }).click();
          await m2.page.waitForTimeout(500);
          await dangNhapUI(m2.page, c.email);
          await m2.page.getByRole("dialog", { name: "Máy này còn dữ liệu học của tài khoản khác" }).waitFor({ timeout: 20_000 }); await m2.page.waitForTimeout(300);
          await chup(m2.page, "g3-hop-may-dung-chung");
        } finally { await c.don(); }
      } finally { await m2.ctx.close(); await b.don(); }
    } finally { await ng.don(); }
  });
}
