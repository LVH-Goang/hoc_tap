import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { docCacTep, maBiLo, tachNoiDung } from "../scripts/tach-noi-dung";
import type { GoiNoiDung } from "../src/luu-tru/noi-dung-tra-phi";
import { tienDoMoi, type TraLoiLuu } from "../src/luu-tru/kieu-luu";

/** Bản bán gói: web chỉ có bài miễn phí, phần còn lại do máy chủ gửi. Kiểm tra tách đúng, không lọt, ghép lại y như cũ. */
const tep = docCacTep(), { congKhai, goi } = tachNoiDung(tep);
const giaLap = () => { for (const [ten, f] of congKhai) vi.doMock(`../src/noi-dung/${ten}.json`, () => ({ default: f })); };
const nap = async () => ({ nd: await import("../src/noi-dung"), khoa: await import("../src/luyen-tap/khoa-goi"), nguon: await import("../src/luyen-tap/nguon"), de: await import("../src/luyen-tap/de-kiem-tra"), giay: await import("../src/luyen-tap/giay-khen") });
const go = () => { for (const ten of congKhai.keys()) vi.doUnmock(`../src/noi-dung/${ten}.json`); globalThis.__goiNoiDung = undefined; vi.resetModules(); };
beforeEach(() => { go(); });
afterEach(() => { go(); });

describe("tách nội dung trả phí", () => {
  it("bài bị tách đúng là các bài giao diện khoá, trừ Toán", async () => {
    const { nd, khoa } = await nap();
    const tach = [...congKhai.values()].flatMap((f) => f.traPhi).sort();
    expect(tach).toEqual(Object.keys(nd.BAI).filter((m) => !m.startsWith("T") && khoa.canGoi(m)).sort());
    expect(tach.length).toBeGreaterThan(80);
  });
  it("phần công khai không còn câu hỏi, bài đọc, bài giảng, từ vựng hay dàn ý của bài trả phí", () => {
    for (const [ten, f] of congKhai) {
      const goc = tep.get(ten)!, kin = new Set(f.traPhi), chu = JSON.stringify(f);
      expect(maBiLo(chu, goi, congKhai), ten).toEqual([]);
      expect(maBiLo(JSON.stringify(goc), goi, congKhai).length, ten).toBe(goc.cauHoi.filter((c) => kin.has(c.maBai)).length);
      for (const b of f.bai) if (kin.has(b.ma)) expect(Object.keys(b).sort()).toEqual(["baiGiang", "baiTruoc", "chuDe", "lop", "ma", "mon", "mucTieu", "ten", "trangThai"]);
      const docKin = goc.baiDoc.filter((d) => goc.cauHoi.some((c) => c.baiDoc === d.id) && goc.cauHoi.every((c) => c.baiDoc !== d.id || kin.has(c.maBai)));
      for (const d of docKin) expect(chu.includes(JSON.stringify((d as unknown as { chu: string }).chu)), d.id).toBe(false);
    }
  });
  it("web chưa có gói: đủ tên bài, bài miễn phí học được, bài trả phí báo thiếu và không lẫn vào đề", async () => {
    giaLap();
    const { nd, khoa, nguon, de } = await nap();
    const ma = Object.keys(nd.BAI);
    expect(nd.phienBanTraPhi).toBe(goi.phienBan);
    for (const m of ma) {
      expect(nd.thieuNoiDung(m), m).toBe(!m.startsWith("T") && khoa.canGoi(m));
      if (nd.thieuNoiDung(m)) expect(nguon.NGUON[m], m).toBeUndefined();
    }
    for (const lop of [1, 2, 3, 4, 5] as const) for (const mon of nd.monCuaLop(lop)) for (const loai of de.loaiDeCuaMon(mon)) {
      if (loai === "bai") continue;
      const chuDe = loai === "chu-de" ? nd.baiCuaLop(lop, mon)[0].chuDe : undefined;
      const d = de.taoDe(lop, mon, loai, 7, false, chuDe);
      expect(d.cau.every((c) => !nd.thieuNoiDung(c.maBai)), `${lop} ${mon} ${loai}`).toBe(true);
    }
    for (const lop of [2, 5] as const) expect(de.taoDe(lop, "tieng-viet", "dau-vao", 3, false).cau).toHaveLength(10);
  });
  it("có gói đã tải: bài, câu hỏi và thứ tự câu trong từng bài giống hệt web miễn phí", async () => {
    const goc = await nap();
    const mau = { bai: goc.nd.BAI, tv: goc.nd.CAU_TV, khac: goc.nd.CAU_KHAC };
    go(); giaLap(); globalThis.__goiNoiDung = JSON.parse(JSON.stringify(goi)) as GoiNoiDung;
    const { nd } = await nap();
    expect(nd.conThieuNoiDung()).toBe(false);
    expect(Object.keys(nd.BAI)).toEqual(Object.keys(mau.bai));
    expect(nd.BAI).toEqual(mau.bai); 
    const theoBai = (ds: { maBai: string }[]) => Object.keys(nd.BAI).map((m) => ds.filter((c) => c.maBai === m)); // NGUON chia câu theo bài, nên chỉ thứ tự trong bài là quan trọng
    expect(nd.CAU_TV.length).toBe(mau.tv.length); expect(theoBai(nd.CAU_TV)).toEqual(theoBai(mau.tv));
    expect(nd.CAU_KHAC.length).toBe(mau.khac.length); expect(theoBai(nd.CAU_KHAC)).toEqual(theoBai(mau.khac));
  });
  it("gói cất trên máy bị hỏng hay cũ hơn web thì chỉ thiếu đúng bài đó, bài khác vẫn học được", async () => {
    giaLap();
    const hong = JSON.parse(JSON.stringify(goi)) as GoiNoiDung & { tep: Record<string, { bai: unknown[]; cauHoi: { dang: string; maBai: string }[] }> };
    const cauHong = hong.tep["tieng-viet-lop-1-them"].cauHoi[0]; cauHong.dang = "la";
    const baiMoi = hong.tep["tieng-viet-lop-2-them"].bai.pop() as { ma: string }; delete hong.tep["tieng-viet-lop-3-them"];
    globalThis.__goiNoiDung = hong;
    const { nd } = await nap();
    const thieu = Object.keys(nd.BAI).filter(nd.thieuNoiDung);
    expect(thieu.sort()).toEqual([cauHong.maBai, baiMoi.ma, ...congKhai.get("tieng-viet-lop-3-them")!.traPhi].sort());
  });
  it("câu cũ ở bài thiếu nội dung được đếm riêng, không báo là đã hết", async () => {
    giaLap(); await nap();
    const { demOnThieu, demOnTheoMon } = await import("../src/luyen-tap/luot"), { demSaiThieu, lapSoCauSai } = await import("../src/luyen-tap/so-cau-sai");
    const td = tienDoMoi("be"), c = tep.get("tieng-viet-lop-3")!.cauHoi.find((x) => x.maBai === "V3-05")! as unknown as { mucDo: 1; mau: string };
    td.on["x"] = { maBai: "V3-05", mucDo: c.mucDo, mau: c.mau, bac: 0, ngayOn: "2026-12-01" } as never;
    expect(demOnTheoMon(td, 3, "2026-12-24").tong).toBe(0); expect(demOnThieu(td, 3, "2026-12-24")).toBe(1);
    const tl = [{ beId: "be", maBai: "V3-05", mucDo: c.mucDo, mau: c.mau, hatGiong: 1, dung: false, lanThu: 1, tuongTu: false, dapAnBe: "a", luc: "2026-12-01T00:00:00Z", ngay: "2026-12-01" }] as unknown as TraLoiLuu[];
    expect(lapSoCauSai("be", tl)).toHaveLength(0); expect(demSaiThieu("be", tl)).toBe(1);
  });
  it("trò chơi mượn mẫu ôn của bài khoá: vẫn tính câu trong ngày, không hẹn ôn câu không mở được", async () => {
    giaLap(); await nap();
    const { ghiTroChoi } = await import("../src/tro-choi/ghi-on-logic"), { nguonCuaTu } = await import("../src/tro-choi/chinh-ta-logic");
    const luc = new Date(2026, 11, 24, 9), sai = (lop: 1 | 3) => ghiTroChoi(tienDoMoi("be"), nguonCuaTu(lop, "nghỉ"), false, 5, luc);
    expect(Object.keys(sai(3).on)).toEqual([]); expect(Object.values(sai(3).ngay)[0].soCau).toBe(1);
    expect(Object.keys(sai(1).on)).toHaveLength(1); // V1-03 miễn phí nên vẫn hẹn ôn
  });
  it("giấy khen không coi bài thiếu nội dung là bài chỉ cần đọc", async () => {
    giaLap();
    const { nd, giay } = await nap();
    const td = tienDoMoi("be");
    for (const b of nd.baiCuaLop(3, "tieng-viet")) td.bai[b.ma] = { ngayDat: [], soLuot: 0, daHocGiang: true } as never;
    expect(giay.xetGiay(td, 3, "tieng-viet").dat).toBe(false);
  });
});
