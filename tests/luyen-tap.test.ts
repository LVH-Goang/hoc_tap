import { afterEach, describe, expect, it } from "vitest";
import { tienDoMoi, type TienDo } from "../src/luu-tru/kieu-luu";
import { capNhatOn, congNgay, denHan, ngayCua } from "../src/luyen-tap/lich-on";
import { dauVet, dungCau, ghiTraLoi, hatCauTuongTu, hetGio, lapLuotHoc, moLuot, sangCau, taoLuot, trangThaiBai } from "../src/luyen-tap/luot";
import { BO_SINH } from "../src/toan";

const MUI_GIO = process.env.TZ;
afterEach(() => { if (MUI_GIO === undefined) delete process.env.TZ; else process.env.TZ = MUI_GIO; });
const muc = { maBai: "T2-05", mucDo: 1 as const, mau: "m", bac: 0, ngayOn: "2026-12-17" };

describe("lịch ôn", () => {
  it("đúng hẹn ba lần (sau 1, 3, 7 ngày) thì bỏ khỏi danh sách ôn", () => {
    let m: typeof muc | null = muc, ngay = muc.ngayOn; const cach: number[] = [];
    while (m) { const sau = capNhatOn(m, true, ngay) as typeof muc | null; if (sau) { cach.push((Date.parse(sau.ngayOn) - Date.parse(ngay)) / 864e5); ngay = sau.ngayOn; } m = sau; }
    expect(cach).toEqual([3, 7]);
  });
  it("sai thì quay về 1 ngày", () => expect(capNhatOn({ ...muc, bac: 3 }, false, "2026-12-31")).toMatchObject({ bac: 0, ngayOn: "2027-01-01" }));
  it("làm trước hẹn không được nhảy cóc", () => expect(capNhatOn(muc, true, "2026-12-16")).toEqual(muc));
  it("qua nửa đêm là sang ngày mới", () => {
    expect(ngayCua(new Date(2026, 11, 16, 23, 59, 59))).toBe("2026-12-16");
    expect(ngayCua(new Date(2026, 11, 17, 0, 0, 1))).toBe("2026-12-17");
    expect(denHan(muc, "2026-12-16")).toBe(false); expect(denHan(muc, "2026-12-17")).toBe(true);
  });
  it("cộng ngày qua tháng, năm, năm nhuận", () => { expect(congNgay("2026-12-31", 1)).toBe("2027-01-01"); expect(congNgay("2028-02-28", 1)).toBe("2028-02-29"); });
  it("đổi múi giờ: ngày theo lịch trên máy, hẹn ôn không trôi", () => {
    const luc = new Date("2026-12-16T18:30:00Z");
    process.env.TZ = "Asia/Ho_Chi_Minh"; expect(luc.getHours()).toBe(1); expect(ngayCua(luc)).toBe("2026-12-17");
    process.env.TZ = "America/New_York"; expect(luc.getHours()).toBe(13); expect(ngayCua(luc)).toBe("2026-12-16");
    for (const tz of ["Asia/Ho_Chi_Minh", "America/New_York", "Pacific/Kiritimati"]) { process.env.TZ = tz; expect(congNgay("2026-03-08", 1)).toBe("2026-03-09"); }
  });
});

const D = (ngay: number, gio = 9) => new Date(2026, 11, ngay, gio);
function lamLuot(td: TienDo, ma: string, soDung: number, luc: Date, giay = 10): TienDo {
  let t: TienDo = { ...td, luot: taoLuot(ma, 1, td, 1000 + luc.getDate(), ngayCua(luc), luc) };
  for (let i = 0; i < 10; i++) { t = ghiTraLoi(t, i < soDung, giay, luc); t = sangCau(t, luc); }
  return t;
}
describe("lượt 10 câu", () => {
  it("chưa có phần yếu thì cả 10 câu từ bài này, không trùng, có 2 câu thử thách", () => {
    for (const ma of Object.keys(BO_SINH)) {
      const l = taoLuot(ma, 5, tienDoMoi("a"), 7, "2026-12-16");
      expect(l.cau).toHaveLength(10); expect(l.cau.every((c) => c.maBai === ma)).toBe(true);
      expect(new Set(l.cau.map((c) => dauVet(dungCau(c)))).size, ma).toBe(10);
      expect(l.cau.filter((c) => c.vai === "thu-thach")).toHaveLength(2);
    }
  });
  it("có phần yếu tới hẹn thì ôn đúng 2 câu đúng kiểu đã sai; chưa tới hẹn thì không", () => {
    const mau = Object.keys(BO_SINH["T1-05"].mau[1]).slice(0, 1), td = tienDoMoi("a");
    const on = (maBai: string, m: string) => ({ maBai, mucDo: 1 as const, mau: m, bac: 0, ngayOn: "2026-12-16" });
    td.on = { x: on("T1-05", mau[0]), y: on("T1-01", Object.keys(BO_SINH["T1-01"].mau[1])[0]), z: on("T5-03", Object.keys(BO_SINH["T5-03"].mau[1])[0]) };
    const vai = (ngay: string) => taoLuot("T1-04", 1, td, 7, ngay).cau.filter((c) => c.vai === "on").map((c) => c.maBai).sort();
    expect(vai("2026-12-16")).toEqual(["T1-01", "T1-05"]); // không lấy bài lớp 5 cho bé lớp 1
    expect(vai("2026-12-15")).toEqual([]);
  });
  it("chỉ lần trả lời đầu được tính điểm và sao", () => {
    let td: TienDo = { ...tienDoMoi("a"), luot: taoLuot("T1-04", 1, tienDoMoi("a"), 1, "2026-12-16") };
    td = ghiTraLoi(td, false, 10, D(16)); td = ghiTraLoi(td, true, 10, D(16));
    expect(td.luot!.ketQua).toEqual([{ dung: false, sao: false, giay: 10 }]); expect(td.sao).toBe(0);
    expect(Object.values(td.on)).toMatchObject([{ bac: 0, ngayOn: "2026-12-17" }]);
  });
  it("bấm nhanh liên tục không được sao", () => { const td = lamLuot(tienDoMoi("a"), "T1-04", 10, D(16), 0.4); expect(td.sao).toBe(0); expect(td.luotCuoi!.ketQua.every((k) => k.dung)).toBe(true); });
  it("vững khi đạt 8/10 ở hai lượt thuộc hai ngày khác nhau", () => {
    let td = lamLuot(tienDoMoi("a"), "T1-04", 8, D(16)); expect(trangThaiBai(td, "T1-04")).toBe("dang-luyen");
    td = lamLuot(td, "T1-04", 10, D(16, 20)); expect(trangThaiBai(td, "T1-04")).toBe("dang-luyen");
    expect(trangThaiBai(lamLuot(td, "T1-04", 7, D(17)), "T1-04")).toBe("dang-luyen");
    td = lamLuot(td, "T1-04", 8, D(17)); expect(trangThaiBai(td, "T1-04")).toBe("vung"); expect(trangThaiBai(td, "T1-05")).toBe("moi");
  });
  it("bỏ máy lâu không bị tính thành giờ học; hết giờ theo phút phụ huynh đặt", () => {
    const td = lamLuot(tienDoMoi("a"), "T1-04", 10, D(16), 3600);
    expect(td.ngay["2026-12-16"]).toEqual({ soCau: 10, giay: 1200 });
    expect(hetGio(20, td, "2026-12-16")).toBe(true); expect(hetGio(21, td, "2026-12-16")).toBe(false); expect(hetGio(20, td, "2026-12-17")).toBe(false); expect(hetGio(undefined, td, "2026-12-16")).toBe(false);
  });
  it("mã lượt là UUID, giờ là UTC", () => {
    const td = lamLuot(tienDoMoi("a"), "T1-04", 9, D(16)), l = lapLuotHoc(td.luotCuoi!, D(16, 10));
    expect(l.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(l.batDau).toBe(D(16).toISOString()); expect(l.ketThuc).toBe(D(16, 10).toISOString()); expect(l).toMatchObject({ soCau: 10, soDung: 9 });
  });
  it("câu tương tự cùng kiểu nhưng khác đề", () => {
    for (const c of taoLuot("T3-10", 3, tienDoMoi("a"), 5, "2026-12-16").cau) { const b = dungCau({ ...c, hat: hatCauTuongTu(c) }); expect(b.mau).toBe(c.mau); expect(dauVet(b)).not.toBe(dauVet(dungCau(c))); }
  });
});

describe("mở bài khác khi đang làm dở", () => {
  const mo = (td: TienDo, ma: string) => moLuot(td, ma, 1, 5, D(16));
  it("cất lượt dở và mở lại đúng lượt đó", () => {
    let t = mo(tienDoMoi("a"), "T1-04"); t = sangCau(ghiTraLoi(t, true, 5, D(16)), D(16)); const a = t.luot;
    t = mo(t, "T1-05"); expect(t.luot!.maBai).toBe("T1-05"); expect(t.luotDo["T1-04"]).toEqual(a);
    t = mo(t, "T1-04"); expect(t.luot).toEqual(a); expect(t.luotDo).toEqual({});
  });
  it("lượt có mẫu câu không còn nữa thì tạo lượt mới", () => {
    const t = mo(tienDoMoi("a"), "T1-04"); t.luotDo["T1-05"] = { ...t.luot!, maBai: "T1-05", cau: [{ ...t.luot!.cau[0], mau: "da-bo" }] };
    expect(mo(t, "T1-05").luot!.cau).toHaveLength(10);
  });
});
