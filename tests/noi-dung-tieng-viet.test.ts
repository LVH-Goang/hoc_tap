/**
 * Câu soạn sẵn đi qua lượt luyện tập (src/luyen-tap/nguon.ts, luot.ts) và việc xáo lựa chọn (src/noi-dung/xao.ts).
 * Dùng dữ liệu giả ở đúng mức tối thiểu máy kiểm tra cho phép: mỗi bài 5/7/4 câu, mỗi nhóm (mức, mẫu) từ 2 câu.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { tienDoMoi, type TienDo } from "../src/luu-tru/kieu-luu";
import { dauVet, dungCau, hatCauTuongTu, luotHopLe, moLuot, taoLuot } from "../src/luyen-tap/luot";
import { NGUON } from "../src/luyen-tap/nguon";
import { bam, xao } from "../src/noi-dung/xao";
import { BO_SINH } from "../src/toan";
import type { CauHoi, Lop, MucDo } from "../src/kieu";

const gia = vi.hoisted(() => {
  const mot = (ma: string, mucDo: number, mau: string, i: number) => {
    const id = `${ma}-${mau}${i}`;
    return { id, maBai: ma, mucDo, mau, dang: "chon", de: `Câu ${id}`, luaChon: ["x", "y", "z"], dapAn: "x", giaiThich: ["Một.", "Hai."], trangThai: "cho-duyet" };
  };
  const nhieu = (ma: string, nhom: [number, string, number][]) => nhom.flatMap(([mucDo, mau, n]) => Array.from({ length: n }, (_, i) => mot(ma, mucDo, mau, i)));
  const du: [number, string, number][] = [[1, "a", 2], [1, "b", 3], [2, "c", 2], [2, "d", 2], [2, "e", 3], [3, "f", 2], [3, "g", 2]];
  const cau = [
    ...["V1-01", "V3-01", "V3-02", "V5-01"].flatMap((ma) => nhieu(ma, du)),
    // Bài thiếu hẳn một hoặc hai mức
    ...nhieu("V2-01", [[1, "a", 6], [2, "c", 6]]), // không có mức 3
    ...nhieu("V2-02", [[1, "a", 6], [3, "f", 6]]), // không có mức 2
    ...nhieu("V2-03", [[2, "c", 6], [3, "f", 6]]), // không có mức 1
    ...nhieu("V2-04", [[3, "f", 12]]),
    ...nhieu("V2-05", [[1, "a", 1], [2, "c", 2]]), // chỉ 3 câu
  ];
  return { cau, goc: [...cau], mot };
});
vi.mock("../src/noi-dung", () => ({ CAU_TV: gia.cau, CAU_KHAC: [] }));

const TV = ["V1-01", "V3-01", "V3-02", "V5-01"];
const HOM = "2026-12-18";
const moiCau = gia.goc as unknown as CauHoi[];
const cuaBai = (ma: string) => moiCau.filter((c) => c.maBai === ma);
const mucOn = (maBai: string, mucDo: MucDo, mau: string) => ({ maBai, mucDo, mau, bac: 0, ngayOn: HOM });
const voiOn = (...ds: ReturnType<typeof mucOn>[]): TienDo => ({ ...tienDoMoi("a"), on: Object.fromEntries(ds.map((m) => [`${m.maBai}|${m.mucDo}|${m.mau}`, m])) });
const lopCua = (ma: string) => Number(ma[1]) as Lop;
/** Mức và mẫu ghi trong lượt phải đúng của câu lấy được, và hạt phải trỏ lại đúng câu đó */
const khop = (l: ReturnType<typeof taoLuot>) => {
  for (const c of l.cau) expect(dungCau(c), `${c.maBai} hạt ${c.hat}`).toMatchObject({ maBai: c.maBai, mucDo: c.mucDo, mau: c.mau });
};

describe("câu soạn sẵn làm nguồn đề", () => {
  it("hạt là số băm từ mã câu: ra đúng câu đó, dù hỏi mức hay mẫu nào", () => {
    for (const c of moiCau) {
      expect(bam(c.id)).toBeGreaterThanOrEqual(0);
      expect(Number.isInteger(bam(c.id)) && bam(c.id) < 2 ** 31).toBe(true);
      for (const m of [1, 2, 3] as MucDo[]) expect(NGUON[c.maBai].sinhDe(bam(c.id), m).id).toBe(c.id);
    }
  });
  it("hạt lạ vẫn ra một câu của bài, cùng hạt cùng câu", () => {
    for (const ma of TV) for (const hat of [0, 1, 7, -3, 100_003, 2 ** 31]) {
      const c = NGUON[ma].sinhDe(hat, 2);
      expect(NGUON[ma].sinhDe(hat, 2)).toBe(c);
      expect(c).toMatchObject({ maBai: ma, mucDo: 2 });
    }
  });
  it("hatCo liệt kê đúng các câu theo mức và mẫu", () => {
    const ids = (ds: number[]) => ds.map((h) => NGUON["V3-01"].sinhDe(h, 1).id);
    expect(ids(NGUON["V3-01"].hatCo!())).toEqual(cuaBai("V3-01").map((c) => c.id));
    expect(ids(NGUON["V3-01"].hatCo!(2))).toEqual(cuaBai("V3-01").filter((c) => c.mucDo === 2).map((c) => c.id));
    expect(ids(NGUON["V3-01"].hatCo!(2, "d"))).toEqual(["V3-01-d0", "V3-01-d1"]);
    expect(NGUON["V3-01"].hatCo!(1, "d")).toEqual([]);
  });
  it("Toán vẫn còn đủ trong nguồn chung", () => {
    for (const ma of Object.keys(BO_SINH)) expect(NGUON[ma]).toBe(BO_SINH[ma]);
  });
});

describe("lượt 10 câu Tiếng Việt", () => {
  it("cùng hạt ra cùng lượt, khác hạt thì có lượt khác", () => {
    const l = (hat: number) => taoLuot("V3-01", 3, tienDoMoi("a"), hat, HOM).cau;
    expect(l(42)).toEqual(l(42));
    expect(new Set(Array.from({ length: 20 }, (_, i) => JSON.stringify(l(i)))).size).toBeGreaterThan(1);
  });
  it("chưa có phần yếu: 10 câu của bài, không trùng, 2 câu thử thách, dựng lại được", () => {
    for (const ma of TV) for (let hat = 0; hat < 300; hat++) {
      const l = taoLuot(ma, lopCua(ma), tienDoMoi("a"), hat, HOM);
      expect(l.cau).toHaveLength(10);
      expect(l.cau.every((c) => c.maBai === ma)).toBe(true);
      expect(new Set(l.cau.map((c) => dauVet(dungCau(c)))).size, `${ma} hạt ${hat}`).toBe(10);
      expect(l.cau.filter((c) => c.vai === "thu-thach").map((c) => c.mucDo)).toEqual([3, 3]);
      expect(luotHopLe(l)).toBe(true);
      khop(l);
    }
  });
  it("phần yếu nằm ngay trong bài đang làm: vẫn không trùng câu", () => {
    for (const [mucDo, mau] of [[1, "a"], [2, "c"], [3, "f"]] as [MucDo, string][]) for (let hat = 0; hat < 300; hat++) {
      const l = taoLuot("V3-01", 3, voiOn(mucOn("V3-01", mucDo, mau)), hat, HOM);
      expect(new Set(l.cau.map((c) => dungCau(c).id)).size, `mức ${mucDo} mẫu ${mau} hạt ${hat}`).toBe(10);
      khop(l);
    }
  });
  it.each([["V2-01", "không có mức 3"], ["V2-02", "không có mức 2"], ["V2-03", "không có mức 1"], ["V2-04", "chỉ có mức 3"]])(
    "bài %s %s: vẫn ra lượt 10 câu hợp lệ, không trùng", (ma) => {
      for (let hat = 0; hat < 50; hat++) {
        const l = taoLuot(ma, 2, tienDoMoi("a"), hat, HOM);
        expect(l.cau).toHaveLength(10);
        expect(new Set(l.cau.map((c) => dungCau(c).id)).size).toBe(10);
        expect(luotHopLe(l)).toBe(true);
        khop(l);
      }
    });
  it("bài ít hơn 10 câu: được lặp nhưng lượt vẫn hợp lệ và dùng hết câu", () => {
    const l = taoLuot("V2-05", 2, tienDoMoi("a"), 3, HOM);
    expect(l.cau).toHaveLength(10);
    expect(new Set(l.cau.map((c) => dungCau(c).id)).size).toBe(3);
    expect(luotHopLe(l)).toBe(true);
    khop(l);
  });
  it("câu tương tự khác câu gốc, cùng bài, cùng mức, cùng mẫu", () => {
    for (const c of moiCau.filter((x) => TV.includes(x.maBai))) {
      const goc = { maBai: c.maBai, mucDo: c.mucDo, mau: c.mau, hat: bam(c.id), vai: "bai-nay" as const };
      const moi = dungCau({ ...goc, hat: hatCauTuongTu(goc) });
      expect(moi.id).not.toBe(c.id);
      expect(moi).toMatchObject({ maBai: c.maBai, mucDo: c.mucDo, mau: c.mau });
    }
  });
  it("nhóm chỉ một câu thì câu tương tự lấy câu khác cùng mức", () => {
    const moi = dungCau({ maBai: "V2-05", mucDo: 1, mau: "a", hat: hatCauTuongTu({ maBai: "V2-05", mucDo: 2, mau: "c", hat: bam("V2-05-c0"), vai: "bai-nay" }) });
    expect(moi.id).toBe("V2-05-c1");
    const mot = { maBai: "V2-05", mucDo: 1 as const, mau: "a", hat: bam("V2-05-a0"), vai: "bai-nay" as const };
    expect(hatCauTuongTu(mot)).toBe(mot.hat); // không còn câu nào khác cùng mức
  });
});

describe("bản sau thêm, bớt, xếp lại câu", () => {
  afterEach(() => { gia.cau.splice(0, gia.cau.length, ...gia.goc); vi.resetModules(); });
  const napLai = async (doi: (ds: typeof gia.cau) => typeof gia.cau) => {
    gia.cau.splice(0, gia.cau.length, ...doi([...gia.goc]));
    vi.resetModules();
    return import("../src/luyen-tap/luot");
  };
  const lamDo = () => {
    const luot = taoLuot("V3-01", 3, tienDoMoi("a"), 11, HOM);
    return { luot, ids: luot.cau.map((c) => dungCau(c).id) };
  };

  it("thêm câu lên đầu và đảo thứ tự: lượt dở vẫn đúng từng câu cũ", async () => {
    const { luot, ids } = lamDo();
    const moi = await napLai((ds) => [gia.mot("V3-01", 1, "a", 9), gia.mot("V3-01", 2, "c", 9), ...ds.reverse()]);
    expect(moi.luotHopLe(luot)).toBe(true);
    expect(luot.cau.map((c) => moi.dungCau(c).id)).toEqual(ids);
  });
  it("bớt những câu không nằm trong lượt: lượt dở vẫn đúng câu cũ", async () => {
    const { luot, ids } = lamDo();
    const moi = await napLai((ds) => ds.filter((c) => c.maBai !== "V3-01" || ids.includes(c.id)));
    expect(moi.luotHopLe(luot)).toBe(true);
    expect(luot.cau.map((c) => moi.dungCau(c).id)).toEqual(ids);
  });
  it("bớt một câu đang nằm trong lượt: lượt không còn hợp lệ, mở bài ra lượt mới", async () => {
    const { luot, ids } = lamDo();
    const moi = await napLai((ds) => ds.filter((c) => c.id !== ids[4]));
    expect(moi.luotHopLe(luot)).toBe(false);
    const td: TienDo = { ...tienDoMoi("a"), luotDo: { "V3-01": luot } };
    const sau = moi.moLuot(td, "V3-01", 3, 11).luot!;
    expect(sau.id).not.toBe(luot.id);
    expect(moi.luotHopLe(sau)).toBe(true);
  });
  it("chưa đổi gì thì mở bài làm tiếp đúng lượt cũ", () => {
    const { luot } = lamDo();
    expect(moLuot({ ...tienDoMoi("a"), luotDo: { "V3-01": luot } }, "V3-01", 3, 99).luot).toBe(luot);
  });
});

describe("xáo lựa chọn", () => {
  const chung = { maBai: "V1-01", mau: "m", mucDo: 1 as const, de: "Đề", giaiThich: ["1", "2"], trangThai: "cho-duyet" as const };
  const xep = (id: string, ds: string[]): CauHoi => ({ ...chung, id, dang: "sap-xep", luaChon: [...ds], dapAn: [...ds] });
  const giongBo = (a: string[], b: string[]) => expect([...a].sort()).toEqual([...b].sort());

  it("sắp xếp: không bao giờ hiện sẵn đúng đáp án, đủ mảnh, cùng câu cùng thứ tự", () => {
    for (const ds of [["a", "b", "c"], ["Em", "yêu", "bà", "lắm."]]) for (let i = 0; i < 500; i++) {
      const goc = xep(`c${i}`, ds), ra = xao(goc) as Extract<CauHoi, { dang: "sap-xep" }>;
      expect(ra.luaChon, `c${i}`).not.toEqual(ra.dapAn);
      giongBo(ra.luaChon, ds);
      expect(ra.dapAn).toEqual(ds);
      expect(xao(goc)).toEqual(ra);
      expect((goc as typeof ra).luaChon).toEqual(ds); // không sửa câu gốc
    }
  });
  it("chọn và nối: giữ nguyên bộ lựa chọn và đáp án", () => {
    for (let i = 0; i < 50; i++) {
      const c = xao({ ...chung, id: `c${i}`, dang: "chon", luaChon: ["x", "y", "z"], dapAn: "x" }) as Extract<CauHoi, { dang: "chon" }>;
      giongBo(c.luaChon, ["x", "y", "z"]);
      expect(c.dapAn).toBe("x");
      const n = xao({ ...chung, id: `n${i}`, dang: "noi", veTrai: ["1", "2"], luaChon: ["a", "b"], dapAn: ["a", "b"] }) as Extract<CauHoi, { dang: "noi" }>;
      giongBo(n.luaChon, ["a", "b"]);
      expect([n.veTrai, n.dapAn]).toEqual([["1", "2"], ["a", "b"]]);
    }
  });
  it("đáp án câu chọn không dồn vào một vị trí", () => {
    const viTri = [0, 0, 0];
    for (let i = 0; i < 300; i++) viTri[(xao({ ...chung, id: `V1-01-${i}`, dang: "chon", luaChon: ["x", "y", "z"], dapAn: "x" }) as { luaChon: string[] }).luaChon.indexOf("x")]++;
    expect(Math.min(...viTri)).toBeGreaterThan(50);
  });
});

describe("ôn phần yếu không trộn môn", () => {
  const maToan = (lop: number) => Object.keys(BO_SINH).find((m) => m.startsWith(`T${lop}-`))!;
  const mauToan = (ma: string) => Object.keys(BO_SINH[ma].mau[1])[0];
  const onCua = (td: TienDo, ma: string, lop: Lop) => taoLuot(ma, lop, td, 5, HOM).cau.filter((c) => c.vai === "on").map((c) => c.maBai).sort();

  it("lượt Tiếng Việt chỉ ôn Tiếng Việt, không lấy bài lớp trên", () => {
    const td = voiOn(mucOn(maToan(1), 1, mauToan(maToan(1))), mucOn("V1-01", 1, "a"), mucOn("V5-01", 1, "a"), mucOn("V3-02", 1, "b"));
    expect(onCua(td, "V3-01", 3)).toEqual(["V1-01", "V3-02"]);
  });
  it("chỉ có phần yếu môn Toán thì lượt Tiếng Việt toàn câu của bài", () => {
    const td = voiOn(mucOn(maToan(1), 1, mauToan(maToan(1))), mucOn(maToan(3), 1, mauToan(maToan(3))));
    expect(taoLuot("V3-01", 3, td, 5, HOM).cau.every((c) => c.maBai === "V3-01")).toBe(true);
  });
  it("lượt Toán không ôn câu Tiếng Việt", () => {
    const ma = maToan(3), td = voiOn(mucOn("V3-01", 1, "a"), mucOn("V1-01", 1, "a"));
    expect(taoLuot(ma, 3, td, 5, HOM).cau.every((c) => c.maBai === ma)).toBe(true);
  });
  it("phần yếu trỏ mẫu đã bỏ thì lờ đi, không làm sập lượt", () => {
    expect(onCua(voiOn(mucOn("V3-02", 1, "mau-da-bo"), mucOn("V4-09", 1, "a")), "V3-01", 3)).toEqual([]);
  });
});
