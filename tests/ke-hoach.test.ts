import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CauHoi, Lop } from "../src/kieu";
import { danhDauViec, docKeHoach, ghiKeHoach, quenBe, docDauVao, ghiDauVao } from "../src/luu-tru/ke-hoach-ngay";
import { tienDoMoi, type TraLoiLuu } from "../src/luu-tru/kieu-luu";
import { MON_DAU_VAO, baiHongCuaDe, cacCau, chamDe, docDeDo, ghiKetQuaDe, taoDe } from "../src/luyen-tap/de-kiem-tra";
import { baiGoiY, cacViec, lapKeHoach, monHomNay } from "../src/luyen-tap/ke-hoach";
import { cauCuaSo, docTraLoi, lapSoCauSai } from "../src/luyen-tap/so-cau-sai";
import { traLoiDeLuu } from "../src/luyen-tap/cham";
import { NGUON } from "../src/luyen-tap/nguon";
import { monCuaBai } from "../src/noi-dung";

const LOP: Lop[] = [1, 2, 3, 4, 5], NGAY = "2026-12-24";
beforeEach(() => {
  const o = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => o.get(k) ?? null, setItem: (k: string, v: string) => void o.set(k, v), removeItem: (k: string) => void o.delete(k) });
});

describe("Kế hoạch hôm nay", () => {
  it("lập trong ngày thì giữ nguyên, sang ngày khác hoặc đổi lớp thì lập lại", () => {
    const td = tienDoMoi("be"), tro = ["a", "b", "c"];
    const k = lapKeHoach(null, "be", 3, td, NGAY, tro, null);
    const sau = { ...td, bai: { [k.maBai]: { daHocGiang: true, soLuot: 1, diemGanNhat: 10, ngayDat: [NGAY] } } };
    expect(lapKeHoach(k, "be", 3, sau, NGAY, tro, null)).toBe(k);
    expect(lapKeHoach(k, "be", 3, sau, "2026-12-25", tro, null).ngay).toBe("2026-12-25");
    expect(lapKeHoach(k, "be", 4, sau, NGAY, tro, null).maBai[1]).toBe("4");
  });
  it("mỗi năm ngày có hai ngày Toán, hai ngày Tiếng Việt, một ngày môn khác", () => {
    for (const lop of LOP) {
      const m = Array.from({ length: 5 }, (_, i) => monHomNay(lop, `2026-12-0${i + 1}`));
      expect(m.filter((x) => x === "toan")).toHaveLength(2);
      expect(m.filter((x) => x === "tieng-viet")).toHaveLength(2);
    }
  });
  it("không có câu đến hạn thì không có việc ôn; ôn hết thì việc ôn xong", () => {
    const k = lapKeHoach(null, "be", 2, tienDoMoi("be"), NGAY, ["a"], null);
    expect(cacViec(k, 0).map((v) => v.ma)).toEqual(["bai", "choi"]);
    expect(cacViec({ ...k, soOn: 3 }, 0)[0]).toEqual({ ma: "on", xong: true });
    expect(cacViec({ ...k, soOn: 3 }, 2)[0]).toEqual({ ma: "on", xong: false });
  });
  it("đánh dấu việc chỉ trong đúng ngày, và ghi bài bé đã học thật", () => {
    ghiKeHoach("be", { ngay: NGAY, lop: 3, maBai: "T3-01", tro: "a", soOn: 0, xong: [] });
    danhDauViec("be", "bai", "2026-12-25", "T3-02");
    expect(docKeHoach("be")!.xong).toEqual([]);
    danhDauViec("be", "bai", NGAY, "T3-02");
    danhDauViec("be", "bai", NGAY, "T3-03");
    expect(docKeHoach("be")).toMatchObject({ xong: ["bai"], maBai: "T3-02" });
    quenBe("be");
    expect(docKeHoach("be")).toBeNull();
  });
  it("dữ liệu hỏng thì coi như chưa có", () => {
    localStorage.setItem("ke-hoach-ngay:be", "{hỏng");
    expect(docKeHoach("be")).toBeNull();
    localStorage.setItem("dau-vao:be", '{"lop":9}');
    expect(docDauVao("be")).toBeNull();
  });
});

describe("Bài kiểm tra đầu vào", () => {
  it("lớp nào cũng đủ 10 câu khác nhau, 4 câu lớp dưới từ lớp 2, không có tự luận, tải lại vẫn mở được", () => {
    for (const lop of LOP) for (const mon of MON_DAU_VAO) for (const hat of [1, 77, 999]) {
      const d = taoDe(lop, mon, "dau-vao", hat, true), cau = cacCau(d);
      expect(d.cau).toHaveLength(10);
      expect(d.tinhGio).toBe(false);
      expect(d.cau.filter((c) => Number(c.maBai[1]) === lop - 1)).toHaveLength(lop > 1 ? 4 : 0);
      expect(d.cau.every((c) => Number(c.maBai[1]) <= lop && monCuaBai(c.maBai) === mon)).toBe(true);
      expect(new Set(cau.map((c) => JSON.stringify([c.de, c.hinh, c.dapAn]))).size).toBe(10);
      expect(cau.some((c) => c.dang === "viet-cau" || c.dang === "giai-toan")).toBe(false);
      expect(docDeDo(JSON.stringify(d), lop)?.id).toBe(d.id);
    }
  });
  it("bài hổng xếp lớp dưới trước, và thành bài gợi ý cho tới khi bé đạt", () => {
    const d = taoDe(3, "toan", "dau-vao", 5, false), cau = cacCau(d);
    const phan = (c: CauHoi) => ("dapAn" in c && typeof c.dapAn === "string" && c.dang === "dien-so" ? c.dapAn.replace(/[{}]/g, "") : c.dapAn) as never;
    const dung = { ...d, traLoi: cau.map(phan) };
    const saiHai = { ...dung, traLoi: dung.traLoi.map((x, i) => (i === 1 || i === 8 ? null : x)) };
    expect(chamDe(dung).filter((k) => !k.dung)).toEqual([]);
    expect(baiHongCuaDe(dung)).toEqual([]);
    const hong = baiHongCuaDe(saiHai);
    expect(hong).toEqual([d.cau[1].maBai, d.cau[8].maBai]);
    const dv = { lop: 3, ngay: NGAY, hong: { toan: hong } }, td = tienDoMoi("be");
    ghiDauVao("be", dv);
    expect(docDauVao("be")).toEqual(dv);
    expect(baiGoiY(3, td, "toan", dv).ma).toBe(hong[0]);
    const dat = { ...td, bai: { [hong[0]]: { daHocGiang: true, soLuot: 1, diemGanNhat: 9, ngayDat: [NGAY] } } };
    expect(baiGoiY(3, dat, "toan", dv).ma).toBe(hong[1]);
    expect(baiGoiY(4, td, "toan", dv).ma[1]).toBe("4");
    expect(ghiKetQuaDe(td, saiHai).ngay).not.toEqual({});
  });
});

describe("Sổ câu sai", () => {
  const dong = (x: Partial<TraLoiLuu>): TraLoiLuu => ({ id: Math.random().toString(), beId: "be", luotId: "l", maBai: "T3-01", mau: Object.keys(NGUON["T3-01"].mau[1])[0], mucDo: 1, hatGiong: 5, dapAnBe: "1", dung: false, lanThu: 1, tuongTu: false, luc: "2026-12-20T01:00:00.000Z", ngay: "2026-12-20", giay: 3, ...x });
  it("gom theo câu, mới nhất trước, bỏ câu của bé khác, lần thử lại và câu không dựng lại được", () => {
    const so = lapSoCauSai("be", [
      dong({}), dong({ luc: "2026-12-21T01:00:00.000Z", dapAnBe: "2" }), dong({ lanThu: 2 }), dong({ beId: "khac", hatGiong: 9 }),
      dong({ hatGiong: 6, luc: "2026-12-22T01:00:00.000Z" }), dong({ mau: "mau-da-bo" }), dong({ maBai: "T9-99" }),
    ]);
    expect(so.map((c) => [c.hat, c.soLan])).toEqual([[6, 1], [5, 2]]);
    expect(so[1].dapAnBe).toBe("2");
    expect(cauCuaSo(so[0]).de).toBeTruthy();
  });
  it("làm đúng câu cùng kiểu sau lần sai cuối thì đánh dấu đã sửa được; đúng trước đó thì không", () => {
    const dungSau = dong({ dung: true, hatGiong: 50, luc: "2026-12-23T01:00:00.000Z" });
    const dungTruoc = dong({ dung: true, hatGiong: 50, luc: "2026-12-01T01:00:00.000Z" });
    expect(lapSoCauSai("be", [dong({}), dungSau])[0].daSua).toBe(true);
    expect(lapSoCauSai("be", [dong({}), dungTruoc])[0].daSua).toBe(false);
  });
  it("câu trả lời đã lưu đọc lại đúng ở mọi dạng câu", () => {
    const daXem = new Set<string>();
    for (const bo of Object.values(NGUON)) for (const muc of [1, 2, 3] as const) for (const hat of bo.hatCo?.(muc) ?? [1, 2, 3, 4, 5]) {
      const c = bo.sinhDe(hat, muc);
      if (c.dang === "viet-cau" || c.dang === "giai-toan") continue;
      daXem.add(c.dang);
      expect(docTraLoi(c, traLoiDeLuu(c, c.dapAn as never)), c.id).toEqual(c.dapAn);
    }
    expect(daXem.size).toBeGreaterThanOrEqual(6);
  });
});
