import { afterEach, describe, expect, it, vi } from "vitest";
import { dichVuChuaCauHinh, moDichVu } from "../src/luu-tru/tai-khoan";
import { khoTam } from "../src/luu-tru/kho";
import type { Be } from "../src/luu-tru/kieu-luu";

const { taoGia } = vi.hoisted(() => ({ taoGia: vi.fn() }));
vi.mock("../src/luu-tru/tai-khoan-supabase", () => ({ taoDichVuSupabase: taoGia }));

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); taoGia.mockReset(); });

const be: Be = { id: "a", bietDanh: "Bi", conVat: "meo", lop: 1, amThanh: true };

describe("dichVuChuaCauHinh", () => {
  it("coBackend là false và trạng thái đồng bộ là chua-cau-hinh", () => {
    const dv = dichVuChuaCauHinh();
    expect(dv.coBackend).toBe(false);
    expect(dv.trangThaiDongBo()).toEqual({ loai: "chua-cau-hinh" });
  });

  it("mọi hàm trả lỗi đúng dạng, không ném lỗi, không gọi fetch", async () => {
    const fetchGia = vi.fn(() => { throw new Error("fetch không được gọi"); });
    vi.stubGlobal("fetch", fetchGia);
    const dv = dichVuChuaCauHinh(), kho = khoTam();

    const loiApi = { ok: false, loi: { ma: "LOI_MAY_CHU", thongBao: expect.stringMatching(/\S/), thuLai: false } };
    const loiDn = { ok: false, loi: "LOI_MAY_CHU" };

    for (const [ten, kq] of [
      ["dongYHienTai", await dv.dongYHienTai()],
      ["ghiDongY", await dv.ghiDongY("2026-12", true)],
      ["dsBe", await dv.dsBe()],
      ["luuBe", await dv.luuBe(be)],
      ["xoaBe", await dv.xoaBe("a")],
      ["dongBoNgay", await dv.dongBoNgay(kho, "a")],
      ["dongBoNgay (không beId)", await dv.dongBoNgay(kho)],
      ["chuyenTienDoThu", await dv.chuyenTienDoThu(kho)],
      ["baoCao", await dv.baoCao("a", "2026-12-01", "2026-12-16", "Asia/Ho_Chi_Minh")],
      ["xuatDuLieu", await dv.xuatDuLieu()],
      ["xoaGiaDinh", await dv.xoaGiaDinh("XOA")],
    ] as const) expect(kq, ten).toEqual(loiApi);

    for (const [ten, kq] of [
      ["dangKy", await dv.dangKy("a@b.vn", "mat-khau-dai-1")],
      ["dangNhap", await dv.dangNhap("a@b.vn", "mat-khau-dai-1")],
      ["guiLaiMaXacMinh", await dv.guiLaiMaXacMinh("a@b.vn")],
      ["xacMinhMa", await dv.xacMinhMa("a@b.vn", "123456", "dang-ky")],
      ["quenMatKhau", await dv.quenMatKhau("a@b.vn")],
      ["datMatKhauMoi", await dv.datMatKhauMoi("mat-khau-moi-1", true)],
      ["doiEmail", await dv.doiEmail("c@d.vn", "mat-khau-hien-tai-1")],
      ["doiMatKhau", await dv.doiMatKhau("mat-khau-moi-1", "mat-khau-hien-tai-1")],
    ] as const) expect(kq, ten).toEqual(loiDn);

    expect(await dv.phien()).toBeNull();
    await expect(dv.dangXuat()).resolves.toBeUndefined();
    expect(fetchGia).not.toHaveBeenCalled();
  });

  it("demChuaGui của bản chưa cấu hình trả 0 và không gọi fetch (không có gì để gửi)", async () => {
    const fetchGia = vi.fn(() => { throw new Error("fetch không được gọi"); });
    vi.stubGlobal("fetch", fetchGia);
    const kho = khoTam();
    await kho.luuBe(be);
    await expect(dichVuChuaCauHinh().demChuaGui(kho)).resolves.toBe(0);
    await expect(dichVuChuaCauHinh().beCuaTaiKhoanNay(kho)).resolves.toEqual([]);
    expect(fetchGia).not.toHaveBeenCalled();
  });

  it("ngheDoiPhien và ngheDongBo trả hàm huỷ gọi được, không gọi cb", () => {
    const dv = dichVuChuaCauHinh(), cb = vi.fn();
    const huy1 = dv.ngheDoiPhien(cb), huy2 = dv.ngheDongBo(cb);
    expect(typeof huy1).toBe("function");
    expect(typeof huy2).toBe("function");
    expect(() => { huy1(); huy2(); }).not.toThrow();
    expect(cb).not.toHaveBeenCalled();
  });

  it("baoDuLieuMoi không làm gì: không ném lỗi, không đụng kho, không gọi fetch, trạng thái giữ nguyên", async () => {
    const fetchGia = vi.fn(); vi.stubGlobal("fetch", fetchGia);
    vi.useFakeTimers();
    try {
      const dv = dichVuChuaCauHinh(), kho = khoTam();
      const cham = vi.spyOn(kho, "dsTraLoiChuaGui");
      expect(dv.baoDuLieuMoi(kho, "a")).toBeUndefined();
      await vi.advanceTimersByTimeAsync(120_000);
      expect(cham).not.toHaveBeenCalled();
      expect(fetchGia).not.toHaveBeenCalled();
      expect(dv.trangThaiDongBo()).toEqual({ loai: "chua-cau-hinh" });
    } finally { vi.useRealTimers(); }
  });
});

describe("moDichVu", () => {
  it("không có VITE_SUPABASE_URL thì trả bản chưa cấu hình và không gọi fetch", async () => {
    const fetchGia = vi.fn(); vi.stubGlobal("fetch", fetchGia);
    vi.stubEnv("VITE_SUPABASE_URL", ""); vi.stubEnv("VITE_SUPABASE_ANON_KEY", "khoa-gia");
    const dv = await moDichVu();
    expect(dv.coBackend).toBe(false);
    expect(dv.trangThaiDongBo()).toEqual({ loai: "chua-cau-hinh" });
    expect(fetchGia).not.toHaveBeenCalled();
    expect(taoGia).not.toHaveBeenCalled();
  });

  it("có đủ URL và khoá thì dùng dịch vụ Supabase, truyền đúng hai giá trị", async () => {
    const thatGia = { coBackend: true };
    taoGia.mockReturnValue(thatGia);
    vi.stubEnv("VITE_SUPABASE_URL", "http://127.0.0.1:54321"); vi.stubEnv("VITE_SUPABASE_ANON_KEY", "khoa-gia");
    expect(await moDichVu()).toBe(thatGia);
    expect(taoGia).toHaveBeenCalledWith("http://127.0.0.1:54321", "khoa-gia");
  });

  it("dịch vụ Supabase ném lỗi khi khởi tạo thì lùi về bản chưa cấu hình, không sập", async () => {
    taoGia.mockImplementation(() => { throw new Error("hỏng"); });
    vi.stubEnv("VITE_SUPABASE_URL", "http://127.0.0.1:54321"); vi.stubEnv("VITE_SUPABASE_ANON_KEY", "khoa-gia");
    expect((await moDichVu()).coBackend).toBe(false);
  });

  it("có URL mà thiếu khoá thì cũng chưa cấu hình", async () => {
    vi.stubEnv("VITE_SUPABASE_URL", "http://127.0.0.1:54321"); vi.stubEnv("VITE_SUPABASE_ANON_KEY", "");
    expect((await moDichVu()).coBackend).toBe(false);
    expect(taoGia).not.toHaveBeenCalled();
  });
});
