import { describe, expect, it } from "vitest";
import { hanCuaQuyen } from "../src/luu-tru/goi-da-mua";
import * as web from "../src/luu-tru/ten-dang-nhap";
import * as mayChu from "../supabase/functions/_shared/tai-khoan-cap";
import { GIA_DINH_MAU_CUA_TOI, moThanhToanGiaLap, TAI_KHOAN_GIAO_VIEN_MAU, TAI_KHOAN_QUAN_TRI_MAU } from "../src/luu-tru/thanh-toan-gia-lap";

describe("tên đăng nhập của tài khoản cấp sẵn", () => {
  it("web và máy chủ dùng cùng quy ước", () => {
    expect(web.MIEN_TEN).toBe(mayChu.MIEN_TEN); expect(web.DANG_TEN.source).toBe(mayChu.DANG_TEN.source);
    expect(web.emailTuChuGo(" MeBong ")).toBe(mayChu.emailCuaTen("mebong"));
  });
  it("email thường giữ nguyên, tên thì đổi qua lại được", () => {
    expect(web.emailTuChuGo("Lan@Mail.com ")).toBe("lan@mail.com"); expect(web.tenTuEmail("lan@mail.com")).toBeNull();
    expect(web.tenTuEmail(web.emailTuChuGo("mebong3a"))).toBe("mebong3a"); expect(web.emailTuChuGo("  ")).toBe("");
  });
  it("gợi ý tên bỏ dấu, chữ hoa và khoảng trắng", () => { expect(web.suaTen("Mẹ Bống Đỏ 3A")).toBe("mebongdo3a"); });
  it("mật khẩu máy tạo: ba nhóm bốn chữ, không chữ dễ nhầm, không lặp", () => {
    const ds = Array.from({ length: 300 }, mayChu.taoMatKhau);
    for (const m of ds) expect(m).toMatch(/^[a-hj-km-np-z2-9]{4}(-[a-hj-km-np-z2-9]{4}){2}$/);
    expect(new Set(ds).size).toBe(300);
  });
});

it("mật khẩu tự đặt: đủ dài, không chứa tên, không lặp một chữ, không quá 72 byte", () => {
  const d = mayChu.matKhauDuoc;
  expect(d("con meo xanh", "mebong")).toBe(true);
  for (const x of ["ngan", "mebong12345", "aaaaaaaaaaaa", "ế".repeat(20) + "abcdefghijklm"]) expect(d(x, "mebong"), x).toBe(false);
});

it("mã khôi phục: gõ thường, thiếu gạch vẫn khớp; khác tên thì khác bản băm", async () => {
  const b = await mayChu.bamMa("mebong", "K7MW-P3XD-9HQA");
  expect(await mayChu.bamMa("mebong", " k7mw p3xd9hqa ")).toBe(b); expect(await mayChu.bamMa("mebong2", "K7MW-P3XD-9HQA")).not.toBe(b); expect(b).toMatch(/^[0-9a-f]{64}$/);
});

describe("VIP", () => {
  it("nhớ trên máy 30 ngày khi là VIP; gói thường theo hạn máy chủ; hết quyền thì xoá", () => {
    const luc = Date.parse("2026-12-24T00:00:00Z");
    expect(hanCuaQuyen({ conGoi: true, vip: true }, luc)).toBe("2027-01-23T00:00:00.000Z");
    expect(hanCuaQuyen({ conGoi: true, hetHanLuc: "2027-01-01T00:00:00Z" }, luc)).toBe("2027-01-01T00:00:00Z");
    expect(hanCuaQuyen({ conGoi: false, hetHanLuc: "2026-01-01T00:00:00Z" }, luc)).toBeUndefined();
  });
  it("bản giả lập: quản trị tích thì có quyền, bỏ tích thì hết; giáo viên không tích và không cấp tài khoản được", async () => {
    const g = moThanhToanGiaLap(), q = TAI_KHOAN_QUAN_TRI_MAU, gv = TAI_KHOAN_GIAO_VIEN_MAU;
    const quyen = async () => { const r = await g.thanhToan.quyenDung(); return r.ok && r.gt.conGoi; };
    await g.quanTri.dangNhap(gv.email, gv.matKhau, gv.maHaiLop);
    expect((await g.quanTri.datVip(GIA_DINH_MAU_CUA_TOI, true)).ok).toBe(false); expect((await g.quanTri.taoTaiKhoan("mebong", "", true)).ok).toBe(false);
    await g.quanTri.dangNhap(q.email, q.matKhau, q.maHaiLop);
    const truoc = await quyen();
    await g.quanTri.datVip(GIA_DINH_MAU_CUA_TOI, true); expect(await quyen()).toBe(true);
    await g.quanTri.datVip(GIA_DINH_MAU_CUA_TOI, false); expect(await quyen()).toBe(truoc);
    expect((await g.quanTri.taoTaiKhoan("mebong", "mẹ Lan", true)).ok).toBe(true); expect((await g.quanTri.taoTaiKhoan("mebong", "", false)).ok).toBe(false);
    const ds = await g.quanTri.dsTaiKhoan("lan"); expect(ds.ok && ds.gt.map((t) => [t.ten, t.vip])).toEqual([["mebong", true]]);
  });
});
