import { afterEach, describe, expect, it, vi } from "vitest";
import type { KhoDuLieu } from "../src/luu-tru/kho";
import { boPinDenHan, CHO_BO_PIN, datLaiPinBangMa, datPin, daDatPin, kiemTraPin, xinBoPin, laPinHopLe, SO_LAN_SAI_TOI_DA, THOI_GIAN_KHOA } from "../src/luu-tru/pin";
import { tienDoMoi } from "../src/luu-tru/kieu-luu";
import { demOnTheoMon, ghiTraLoi, luotOnDo, moLuot, moLuotOn, mucOnDenHan, sangCau, taoLuotOn } from "../src/luyen-tap/luot";
import { NGUON } from "../src/luyen-tap/nguon";
import { BO_SINH } from "../src/toan";
import { khoaOn } from "../src/luyen-tap/lich-on";

const khoGia = (): KhoDuLieu => { const m = new Map<string, string>(); return { docCaiDat: async (k: string) => m.get(k), luuCaiDat: async (k: string, v: string) => { m.set(k, v); } } as unknown as KhoDuLieu; };

describe("mã PIN phụ huynh", () => {
  it("chỉ nhận đúng 4 chữ số", () => { expect(laPinHopLe("1234")).toBe(true); for (const x of ["123", "12345", "12a4", "", " 123"]) expect(laPinHopLe(x)).toBe(false); });
  it("đặt rồi kiểm tra đúng/sai; không lưu PIN dạng chữ", async () => {
    const k = khoGia();
    expect(await daDatPin(k)).toBe(false);
    const r = await datPin(k, "2468"); expect(r.ok).toBe(true);
    expect(await daDatPin(k)).toBe(true);
    expect((await kiemTraPin(k, "2468")).trangThai).toBe("dung");
    expect(await kiemTraPin(k, "1111")).toEqual({ trangThai: "sai", conLai: SO_LAN_SAI_TOI_DA - 1 });
    expect(JSON.stringify(await k.docCaiDat("pinPhuHuynh"))).not.toContain("2468");
  });
  it("sai đủ lần thì bị khoá, hết hạn thì thử lại được", async () => {
    const k = khoGia(); await datPin(k, "2468"); const t0 = 1_000_000;
    for (let i = 0; i < SO_LAN_SAI_TOI_DA - 1; i++) await kiemTraPin(k, "0000", t0);
    expect((await kiemTraPin(k, "0000", t0)).trangThai).toBe("bi-khoa");
    expect((await kiemTraPin(k, "2468", t0 + 1000)).trangThai).toBe("bi-khoa"); // đúng PIN cũng không vào khi đang khoá
    expect((await kiemTraPin(k, "2468", t0 + THOI_GIAN_KHOA + 1)).trangThai).toBe("dung");
  });
  it("đổi PIN phải đúng PIN cũ", async () => {
    const k = khoGia(); await datPin(k, "2468");
    expect(await datPin(k, "1357", "0000")).toEqual({ ok: false, loi: "sai-pin-cu" });
    expect((await datPin(k, "1357", "2468")).ok).toBe(true);
    expect((await kiemTraPin(k, "1357")).trangThai).toBe("dung");
  });
  it("quên PIN: mã khôi phục dùng một lần", async () => {
    const k = khoGia(); const r = await datPin(k, "2468"); if (!r.ok) throw 0;
    expect(await datLaiPinBangMa(k, "SAISAIS2", "1111")).toEqual({ ok: false, loi: "sai-ma" });
    const d = await datLaiPinBangMa(k, r.maKhoiPhuc.toLowerCase(), "1111"); expect(d.ok).toBe(true);
    expect((await kiemTraPin(k, "1111")).trangThai).toBe("dung");
    expect((await datLaiPinBangMa(k, r.maKhoiPhuc, "2222")).ok).toBe(false); // mã cũ đã bị thay
  });
});

describe("lượt ôn", () => {
  const mucOn = (maBai: string, ngayOn: string, k = 0) => ({ maBai, mucDo: 1 as const, mau: Object.keys(BO_SINH[maBai].mau[1])[k], bac: 0, ngayOn });
  it("không có gì đến hạn thì không mở lượt", () => {
    const td = tienDoMoi("u");
    expect(taoLuotOn(td, 3, 1, "2026-12-20")).toBeNull();
    expect(moLuotOn(td, 3, 1)).toBe(td);
    expect(demOnTheoMon(td, 3, "2026-12-20").tong).toBe(0);
  });
  it("chưa đến hạn thì không tính; lớp cao hơn bé thì bỏ", () => {
    const a = mucOn("T2-05", "2026-12-25"), b = mucOn("T5-01", "2026-12-01");
    const td = { ...tienDoMoi("u"), on: { [khoaOn(a)]: a, [khoaOn(b)]: b } };
    expect(mucOnDenHan(td, 3, "2026-12-20")).toEqual([]);
    expect(mucOnDenHan(td, 3, "2026-12-26").map((m) => m.maBai)).toEqual(["T2-05"]);
  });
  it("lượt ôn có tối đa 10 câu, đếm theo môn, và không tính vào độ vững của bài", () => {
    const on: Record<string, ReturnType<typeof mucOn>> = {};
    for (let i = 1; i <= 9; i++) { const m = mucOn(`T3-0${i}`, "2026-12-01"); on[khoaOn(m)] = m; }
    const td = { ...tienDoMoi("u"), on };
    expect(demOnTheoMon(td, 3, "2026-12-20")).toMatchObject({ tong: 9, theoMon: { T: 9 } });
    const l = taoLuotOn(td, 3, 1, "2026-12-20");
    if (!l) throw new Error("phải có lượt");
    expect(l.loai).toBe("on"); expect(l.cau.length).toBeLessThanOrEqual(10);
    const td2 = sangCau({ ...td, luot: { ...l, ketQua: l.cau.map(() => ({ dung: true, giay: 5, lanSai: 0 })) as never, viTri: l.cau.length - 1 } }, new Date(2026, 11, 20));
    expect(Object.keys(td2.bai)).toEqual([]);
  });
});

describe("mất cả PIN lẫn mã khôi phục", () => {
  it("xin bỏ PIN: chưa đủ giờ thì PIN còn, đủ giờ thì đặt được PIN mới; xin lại không kéo dài giờ chờ", async () => {
    const k = khoGia(), t0 = 5_000_000; await datPin(k, "1111");
    expect(await boPinDenHan(k, t0 + CHO_BO_PIN * 9)).toBe(false); // chưa xin thì không bao giờ tự bỏ
    expect(await xinBoPin(k, t0)).toBe(t0 + CHO_BO_PIN);
    expect(await xinBoPin(k, t0 + 1000)).toBe(t0 + CHO_BO_PIN);
    expect(await boPinDenHan(k, t0 + CHO_BO_PIN - 1)).toBe(false); expect(await daDatPin(k)).toBe(true);
    expect(await boPinDenHan(k, t0 + CHO_BO_PIN)).toBe(true); expect(await daDatPin(k)).toBe(false);
    expect((await datPin(k, "2468")).ok).toBe(true);
    expect(await boPinDenHan(k, t0 + CHO_BO_PIN * 9)).toBe(false); // PIN mới không bị yêu cầu cũ xoá mất
  });
  it("bé tự bấm xin bỏ: phụ huynh nhập đúng PIN thì yêu cầu bị huỷ và được báo", async () => {
    const k = khoGia(), t0 = 5_000_000; await datPin(k, "2468"); await xinBoPin(k, t0);
    expect(await kiemTraPin(k, "2468", t0 + 1000)).toEqual({ trangThai: "dung", daHuyXinBo: true });
    expect(await boPinDenHan(k, t0 + CHO_BO_PIN)).toBe(false);
  });
});

describe("mở web qua http trong mạng nhà (không có crypto.subtle)", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("vẫn đặt và kiểm tra được PIN, vẫn không lưu PIN dạng chữ", async () => {
    vi.stubGlobal("crypto", { getRandomValues: <T extends ArrayBufferView>(a: T) => { const b = a as unknown as Uint8Array; for (let i = 0; i < b.length; i++) b[i] = i * 7 + 3; return a; } });
    const k = khoGia(), r = await datPin(k, "2468"); if (!r.ok) throw new Error("phải đặt được");
    expect((await kiemTraPin(k, "2468")).trangThai).toBe("dung"); expect((await kiemTraPin(k, "2469")).trangThai).toBe("sai");
    expect(await k.docCaiDat("pinPhuHuynh")).not.toContain("2468");
    expect((await datLaiPinBangMa(k, r.maKhoiPhuc, "1357")).ok).toBe(true);
  });
});

describe("lượt ôn không đè lượt bài đang dở", () => {
  const luc = new Date(2026, 11, 20, 9), H = "2026-12-01";
  const muc = (maBai: string, k = 0) => ({ maBai, mucDo: 1 as const, mau: Object.keys(BO_SINH[maBai].mau[1])[k], bac: 0, ngayOn: H });
  const gieo = (...ds: ReturnType<typeof muc>[]) => ({ ...tienDoMoi("u"), on: Object.fromEntries(ds.map((m) => [khoaOn(m), m])) });

  it("nghỉ bài, ôn (câu đầu cùng bài), rồi mở bài khác: cả lượt bài lẫn lượt ôn đều còn", () => {
    let td = moLuot(gieo(muc("T3-01"), muc("T3-02")), "T3-01", 3, 1, luc);
    td = ghiTraLoi(td, true, 5, luc); const luotBai = td.luot!;
    td = moLuotOn(td, 3, 2, luc); expect(td.luot!.maBai).toBe("T3-01");
    td = ghiTraLoi(td, true, 5, luc); const luotOn = td.luot!;
    td = moLuot(td, "T3-05", 3, 3, luc);
    expect(td.luotDo["T3-01"]).toEqual(luotBai); expect(luotOnDo(td)).toEqual(luotOn);
    expect(moLuot(td, "T3-01", 3, 4, luc).luot).toEqual(luotBai);
    expect(moLuotOn(td, 3, 4, luc).luot).toEqual(luotOn);
  });
  it("đang ôn mà mở chính bài của câu đầu thì được lượt của bài", () => {
    let td = moLuotOn(gieo(muc("T3-01")), 3, 1, luc); td = ghiTraLoi(td, false, 5, luc);
    const sau = moLuot(td, "T3-01", 3, 2, luc);
    expect(sau.luot!.loai).toBeUndefined(); expect(sau.luot!.cau).toHaveLength(10); expect(luotOnDo(sau)).toEqual(td.luot);
  });
  it("đang ôn dở Toán mà chọn Tiếng Việt thì mở đúng Tiếng Việt", () => {
    const v = Object.values(NGUON).find((b) => b.ma.startsWith("V3"))!, mucDo = ([1, 2, 3] as const).find((m) => Object.keys(v.mau[m]).length)!;
    const mv = { maBai: v.ma, mucDo, mau: Object.keys(v.mau[mucDo])[0], bac: 0, ngayOn: H }, td0 = gieo(muc("T3-01"));
    let td = moLuotOn({ ...td0, on: { ...td0.on, [khoaOn(mv)]: mv } }, 3, 1, luc, false, "T"); td = ghiTraLoi(td, false, 5, luc);
    expect(moLuotOn(td, 3, 2, luc, false, "V").luot!.cau.every((c) => c.maBai[0] === "V")).toBe(true);
    expect(moLuotOn(td, 3, 2, luc, false, "T")).toBe(td);
  });
  it("nhiều hơn 10 mục đến hạn thì lượt vẫn chỉ 10 câu", () => {
    const ds = Object.keys(BO_SINH).filter((m) => m.startsWith("T3-")).slice(0, 12).map((m) => muc(m)); expect(ds).toHaveLength(12);
    expect(moLuotOn(gieo(...ds), 3, 1, luc).luot!.cau).toHaveLength(10);
  });
});
