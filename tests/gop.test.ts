import { describe, expect, it } from "vitest";
import { gopTienDo } from "../src/luyen-tap/gop";
import { tienDoMoi, type TienDo } from "../src/luu-tru/kieu-luu";

type Bai = TienDo["bai"][string];
type On = TienDo["on"][string];

const bai = (o: Partial<Bai> = {}): Bai => ({ daHocGiang: false, soLuot: 1, diemGanNhat: 5, ngayDat: [], ...o });
const on = (o: Partial<On> = {}): On => ({ maBai: "T1-04", mucDo: 1, mau: "m1", bac: 1, ngayOn: "2026-12-10", ...o });
const td = (o: Partial<TienDo> = {}): TienDo => ({ ...tienDoMoi("a"), ...o });
const luot = (id: string) => ({ id, maBai: "T1-04", batDau: "2026-12-16T00:00:00.000Z", cau: [], ketQua: [], viTri: 0, daSai: 0, hatTuongTu: null, xongCau: false });

describe("gopTienDo: quy tắc từng trường", () => {
  it("khác beId thì trả đúng bản của máy, không trộn", () => {
    const may = td({ beId: "a", sao: 3, bai: { x: bai() } });
    const khac = td({ beId: "b", sao: 99, bai: { y: bai() } });
    expect(gopTienDo(may, khac)).toEqual(may);
  });

  it("hai máy học hai bài khác nhau thì không mất bài nào", () => {
    const r = gopTienDo(td({ bai: { "T1-01": bai({ soLuot: 2, diemGanNhat: 8 }) } }), td({ bai: { "T1-02": bai({ soLuot: 3, diemGanNhat: 6 }) } }));
    expect(Object.keys(r.bai).sort()).toEqual(["T1-01", "T1-02"]);
    expect(r.bai["T1-01"]).toEqual(bai({ soLuot: 2, diemGanNhat: 8 }));
    expect(r.bai["T1-02"]).toEqual(bai({ soLuot: 3, diemGanNhat: 6 }));
  });

  it("bài chỉ có ở một máy được sao chép sâu, sửa kết quả không làm hỏng đầu vào", () => {
    const khac = td({ bai: { "T1-02": bai({ ngayDat: ["2026-12-01"] }) } });
    const r = gopTienDo(td(), khac);
    r.bai["T1-02"].ngayDat.push("2099-01-01");
    expect(khac.bai["T1-02"].ngayDat).toEqual(["2026-12-01"]);
  });

  it("cùng bài: soLuot lấy số lớn hơn, daHocGiang là hoặc", () => {
    const r = gopTienDo(td({ bai: { x: bai({ soLuot: 2, daHocGiang: false }) } }), td({ bai: { x: bai({ soLuot: 7, daHocGiang: true }) } }));
    expect(r.bai.x.soLuot).toBe(7);
    expect(r.bai.x.daHocGiang).toBe(true);
    const r2 = gopTienDo(td({ bai: { x: bai({ soLuot: 7, daHocGiang: true }) } }), td({ bai: { x: bai({ soLuot: 2, daHocGiang: false }) } }));
    expect(r2.bai.x.daHocGiang).toBe(true);
  });

  it("cùng bài: ngayDat là hợp không trùng và có thứ tự", () => {
    const r = gopTienDo(
      td({ bai: { x: bai({ ngayDat: ["2026-12-12", "2026-12-03", "2026-12-12"] }) } }),
      td({ bai: { x: bai({ ngayDat: ["2026-12-05", "2026-12-03"] }) } }),
    );
    expect(r.bai.x.ngayDat).toEqual(["2026-12-03", "2026-12-05", "2026-12-12"]);
  });

  describe("diemGanNhat", () => {
    const diem = (a: Partial<Bai>, b: Partial<Bai>) => gopTienDo(td({ bai: { x: bai(a) } }), td({ bai: { x: bai(b) } })).bai.x.diemGanNhat;
    it("một bên null thì lấy bên kia, cả hai chiều", () => {
      expect(diem({ diemGanNhat: null, soLuot: 9 }, { diemGanNhat: 4, soLuot: 1 })).toBe(4);
      expect(diem({ diemGanNhat: 4, soLuot: 1 }, { diemGanNhat: null, soLuot: 9 })).toBe(4);
    });
    it("cả hai null thì null", () => {
      expect(diem({ diemGanNhat: null }, { diemGanNhat: null })).toBeNull();
    });
    it("soLuot khác nhau thì lấy điểm của bên có nhiều lượt hơn, kể cả khi điểm thấp hơn", () => {
      expect(diem({ soLuot: 5, diemGanNhat: 3 }, { soLuot: 2, diemGanNhat: 10 })).toBe(3);
      expect(diem({ soLuot: 2, diemGanNhat: 10 }, { soLuot: 5, diemGanNhat: 3 })).toBe(3);
    });
    it("soLuot bằng nhau thì lấy điểm cao hơn, kể cả điểm 0", () => {
      expect(diem({ soLuot: 3, diemGanNhat: 4 }, { soLuot: 3, diemGanNhat: 9 })).toBe(9);
      expect(diem({ soLuot: 3, diemGanNhat: 9 }, { soLuot: 3, diemGanNhat: 4 })).toBe(9);
      expect(diem({ soLuot: 3, diemGanNhat: 0 }, { soLuot: 3, diemGanNhat: 0 })).toBe(0);
      expect(diem({ soLuot: 3, diemGanNhat: 0 }, { soLuot: 3, diemGanNhat: 2 })).toBe(2);
    });
  });

  describe("on", () => {
    const gopOn = (a: Partial<On>, b: Partial<On>) => gopTienDo(td({ on: { k: on(a) } }), td({ on: { k: on(b) } })).on.k;
    it("ngayOn muộn hơn thắng, cả hai chiều, dù bậc thấp hơn hay cao hơn", () => {
      expect(gopOn({ ngayOn: "2026-12-10", bac: 1 }, { ngayOn: "2026-12-14", bac: 4 })).toMatchObject({ ngayOn: "2026-12-14", bac: 4 });
      expect(gopOn({ ngayOn: "2026-12-14", bac: 4 }, { ngayOn: "2026-12-10", bac: 1 })).toMatchObject({ ngayOn: "2026-12-14", bac: 4 });
      expect(gopOn({ ngayOn: "2026-12-14", bac: 1 }, { ngayOn: "2026-12-10", bac: 4 })).toMatchObject({ ngayOn: "2026-12-14", bac: 1 });
    });
    it("ngayOn bằng nhau thì giữ bậc thấp hơn, cả hai chiều", () => {
      expect(gopOn({ bac: 3 }, { bac: 2 }).bac).toBe(2);
      expect(gopOn({ bac: 2 }, { bac: 3 }).bac).toBe(2);
    });
    it("khoá chỉ có ở một máy thì giữ nguyên", () => {
      const r = gopTienDo(td({ on: { p: on({ bac: 2 }) } }), td({ on: { q: on({ bac: 3 }) } }));
      expect(Object.keys(r.on).sort()).toEqual(["p", "q"]);
    });
    it("ngayOn bằng nhau và bậc bằng nhau thì kết quả như nhau ở cả hai chiều", () => {
      expect(gopOn({ bac: 2 }, { bac: 2 })).toEqual(on({ bac: 2 }));
    });
  });

  it("ngay: lấy lớn hơn từng trường, riêng soCau và giay", () => {
    const r = gopTienDo(
      td({ ngay: { d1: { soCau: 10, giay: 50 }, d2: { soCau: 3, giay: 9 } } }),
      td({ ngay: { d1: { soCau: 4, giay: 80 }, d3: { soCau: 7, giay: 20 } } }),
    );
    expect(r.ngay).toEqual({ d1: { soCau: 10, giay: 80 }, d2: { soCau: 3, giay: 9 }, d3: { soCau: 7, giay: 20 } });
  });

  it("sao lấy lớn hơn", () => {
    expect(gopTienDo(td({ sao: 3 }), td({ sao: 8 })).sao).toBe(8);
    expect(gopTienDo(td({ sao: 8 }), td({ sao: 3 })).sao).toBe(8);
  });

  it("giữ nguyên luot, luotCuoi, luotDo của máy, không lấy của máy kia", () => {
    const may = td({ luot: luot("may"), luotCuoi: luot("cuoi-may"), luotDo: { "T1-01": luot("do-may") } });
    const khac = td({ luot: luot("khac"), luotCuoi: luot("cuoi-khac"), luotDo: { "T1-02": luot("do-khac") } });
    const r = gopTienDo(may, khac);
    expect(r.luot).toEqual(may.luot);
    expect(r.luotCuoi).toEqual(may.luotCuoi);
    expect(r.luotDo).toEqual(may.luotDo);
    const r2 = gopTienDo(td(), khac);
    expect(r2.luot).toBeNull();
    expect(r2.luotCuoi).toBeNull();
    expect(r2.luotDo).toEqual({});
  });

  it("không sửa đối số", () => {
    const may = td({ sao: 1, bai: { x: bai({ ngayDat: ["2026-12-02"] }) }, on: { k: on() }, ngay: { d: { soCau: 1, giay: 1 } } });
    const khac = td({ sao: 9, bai: { x: bai({ soLuot: 5, ngayDat: ["2026-12-01"] }) }, on: { k: on({ ngayOn: "2026-12-20" }) }, ngay: { d: { soCau: 5, giay: 5 } } });
    const a = structuredClone(may), b = structuredClone(khac);
    gopTienDo(may, khac);
    expect(may).toEqual(a);
    expect(khac).toEqual(b);
  });
});

// Dữ liệu ngẫu nhiên, hạt giống cố định (mulberry32). Miền giá trị nhỏ để các trường hợp bằng nhau xảy ra thường xuyên.
function ngauNhien(hat: number) {
  let s = hat >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function taoTd(rnd: () => number): TienDo {
  const n = (k: number) => Math.floor(rnd() * k), co = (xs: number) => rnd() < xs;
  const out = td({ sao: n(5) });
  // Dữ liệu thật: bài đã có lượt thì có điểm (luot.ts ghi soLuot và diemGanNhat cùng lúc), ngayDat thêm theo thứ tự ngày và không lặp.
  for (const m of ["B1", "B2", "B3"]) if (co(0.7)) {
    const soLuot = n(4);
    out.bai[m] = {
      daHocGiang: co(0.5), soLuot, diemGanNhat: soLuot === 0 ? null : n(4),
      ngayDat: ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"].filter(() => co(0.4)),
    };
  }
  // Cùng khoá thì cùng maBai, mucDo, mau (khoaOn); chỉ bac và ngayOn đổi theo từng lần ôn.
  for (const k of ["K1", "K2"]) if (co(0.7)) {
    out.on[k] = { maBai: "B1", mucDo: k === "K1" ? 1 : 2, mau: `m-${k}`, bac: n(3), ngayOn: `2026-12-1${n(3)}` };
  }
  for (const d of ["2026-12-01", "2026-12-02"]) if (co(0.7)) out.ngay[d] = { soCau: n(4), giay: n(4) };
  if (co(0.5)) out.luot = luot(`l${n(9)}`);
  if (co(0.5)) out.luotCuoi = luot(`c${n(9)}`);
  if (co(0.5)) out.luotDo = { "T1-01": luot(`d${n(9)}`) };
  return out;
}
const boLuot = ({ luot: _a, luotCuoi: _b, luotDo: _c, ...con }: TienDo) => con;
const LAN = 500;

describe("gopTienDo: tính chất (500 bộ ngẫu nhiên, hạt giống cố định)", () => {
  it("luỹ đẳng: gop(a,a) = a", () => {
    const rnd = ngauNhien(20261216);
    for (let i = 0; i < LAN; i++) { const a = taoTd(rnd); expect(gopTienDo(a, a), `bộ ${i}`).toEqual(a); }
  });

  it("giao hoán trên mọi trường trừ luot, luotCuoi, luotDo", () => {
    const rnd = ngauNhien(7);
    for (let i = 0; i < LAN; i++) {
      const a = taoTd(rnd), b = taoTd(rnd);
      expect(boLuot(gopTienDo(a, b)), `bộ ${i}\na=${JSON.stringify(a)}\nb=${JSON.stringify(b)}`).toEqual(boLuot(gopTienDo(b, a)));
    }
  });

  it("kết hợp: gop(gop(a,b),c) = gop(a,gop(b,c)) trên mọi trường trừ luot, luotCuoi, luotDo", () => {
    const rnd = ngauNhien(99);
    for (let i = 0; i < LAN; i++) {
      const a = taoTd(rnd), b = taoTd(rnd), c = taoTd(rnd);
      expect(boLuot(gopTienDo(gopTienDo(a, b), c)), `bộ ${i}\na=${JSON.stringify(a)}\nb=${JSON.stringify(b)}\nc=${JSON.stringify(c)}`).toEqual(boLuot(gopTienDo(a, gopTienDo(b, c))));
    }
  });

  it("gộp rồi gộp lại với bản cũ không đổi (chạy lại nhiều lần ra cùng kết quả)", () => {
    const rnd = ngauNhien(5);
    for (let i = 0; i < LAN; i++) {
      const a = taoTd(rnd), b = taoTd(rnd), g = gopTienDo(a, b);
      expect(boLuot(gopTienDo(g, b)), `bộ ${i}`).toEqual(boLuot(g));
      expect(boLuot(gopTienDo(g, a)), `bộ ${i}`).toEqual(boLuot(g));
    }
  });
});
