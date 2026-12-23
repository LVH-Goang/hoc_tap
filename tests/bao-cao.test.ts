import { describe, expect, it } from "vitest";
import { tienDoMoi, type LuotHoc, type TienDo, type TraLoiLuu } from "../src/luu-tru/kieu-luu";
import { lapBaoCao } from "../src/luyen-tap/bao-cao";

const NAY = "2026-12-18";
let so = 0;
const dong = (o: Partial<TraLoiLuu> = {}): TraLoiLuu => ({
  id: `tl${++so}`, beId: "a", luotId: "l1", maBai: "T1-01", mau: "m1", mucDo: 1, hatGiong: 1, dapAnBe: "3",
  dung: true, lanThu: 1, tuongTu: false, luc: `${o.ngay ?? NAY}T03:00:00.000Z`, ngay: NAY, giay: 10, ...o,
});
const luot = (o: Partial<LuotHoc> = {}): LuotHoc => ({
  id: `lh${++so}`, beId: "a", maBai: "T1-01", batDau: `${NAY}T03:00:00.000Z`, ketThuc: `${NAY}T03:05:00.000Z`, soCau: 10, soDung: 10, ...o,
});
const td = (o: Partial<TienDo> = {}): TienDo => ({ ...tienDoMoi("a"), ...o });
const bai = (ngayDat: string[] = []) => ({ daHocGiang: true, soLuot: 1, diemGanNhat: 5, ngayDat });
const on = (maBai: string, ngayOn: string) => ({ maBai, mucDo: 1 as const, mau: "m1", bac: 0, ngayOn });
const giay = (b: ReturnType<typeof lapBaoCao>) => b.theoNgay.reduce((t, n) => t + n.giayLam, 0);

describe("khoảng 7 và 30 ngày", () => {
  it.each([
    [7, "2026-12-12", "2026-12-11"],
    [30, "2026-11-19", "2026-11-18"],
  ] as const)("%i ngày: lấy cả ngày đầu, bỏ ngày trước đó và ngày sau hôm nay", (soNgay, dau, truoc) => {
    const tl = [dau, truoc, NAY, "2026-12-19"].map((ngay, i) => dong({ ngay, hatGiong: i, dung: false, mau: `m-${ngay}` }));
    const b = lapBaoCao(td(), tl, [], soNgay, NAY);
    expect([b.tuNgay, b.denNgay, b.theoNgay.length]).toEqual([dau, NAY, soNgay]);
    expect([b.theoNgay[0].ngay, b.theoNgay[soNgay - 1].ngay]).toEqual([dau, NAY]);
    expect([b.soCau, b.soDung, giay(b)]).toEqual([2, 0, 20]);
    expect(b.loiHayGap.map((x) => x.mau).sort()).toEqual([`m-${dau}`, `m-${NAY}`].sort());
  });

  it("chưa học gì thì mọi ngày bằng 0", () => {
    const b = lapBaoCao(td(), [], [], 7, NAY);
    expect(b.theoNgay.every((n) => n.giayLam === 0 && n.soCau === 0)).toBe(true);
    expect([b.soCau, b.soDung, b.baiVung, b.baiCanLuyen, b.loiHayGap]).toEqual([0, 0, [], [], []]);
  });
});

describe("số câu và thời gian", () => {
  it("giây cộng dồn giữa các lần thử chỉ tính một lần, thứ tự dòng không quan trọng", () => {
    const b = lapBaoCao(td(), [dong({ lanThu: 2, giay: 25, luc: `${NAY}T03:00:20.000Z` }), dong({ dung: false, giay: 10 })], [], 7, NAY);
    expect([b.soCau, b.soDung, giay(b)]).toEqual([1, 0, 25]);
  });

  it("một câu tối đa 120 giây", () => {
    expect(giay(lapBaoCao(td(), [dong({ giay: 3600 })], [], 7, NAY))).toBe(120);
  });

  it("câu khác lượt, mức hay mẫu thì tính riêng", () => {
    const tl = [dong(), dong({ luotId: "l2" }), dong({ mucDo: 2 }), dong({ mau: "m2" }), dong({ maBai: "T1-02" })];
    const b = lapBaoCao(td(), tl, [], 7, NAY);
    expect([b.soCau, giay(b)]).toEqual([5, 50]);
  });

  it("câu tương tự không vào số câu, số đúng, lỗi; thời gian vẫn tính", () => {
    const tl = [dong({ dung: false }), dong({ tuongTu: true, giay: 30 }), dong({ tuongTu: true, hatGiong: 2, dung: false, giay: 5 })];
    const b = lapBaoCao(td(), tl, [], 7, NAY);
    expect([b.soCau, b.soDung, giay(b)]).toEqual([1, 0, 45]);
    expect(b.loiHayGap[0].soLan).toBe(1);
  });

  it("câu làm qua nửa đêm: thời gian tính vào ngày thử đầu", () => {
    const b = lapBaoCao(td(), [dong({ ngay: "2026-12-17", dung: false, giay: 8 }), dong({ lanThu: 2, giay: 40 })], [], 7, NAY);
    expect(b.theoNgay.slice(-2).map((n) => [n.giayLam, n.soCau])).toEqual([[40, 1], [0, 0]]);
  });
});

describe("bài vững và cần luyện", () => {
  it("vững khi đạt ở hai ngày; lượt gần nhất dưới 60% thì cần luyện, đúng 60% thì không", () => {
    const b = lapBaoCao(
      td({ bai: { "T1-01": bai(["2026-12-01", "2026-12-02"]), "T1-02": bai(["2026-12-01"]) } }), [],
      [
        luot({ maBai: "T1-03", soDung: 5 }),
        luot({ maBai: "T1-04", soDung: 6 }),
        luot({ maBai: "T1-05", soDung: 2, ketThuc: "2026-12-10T00:00:00.000Z" }),
        luot({ maBai: "T1-05", soDung: 9 }),
        luot({ maBai: "T1-06", soDung: 9, ketThuc: "2026-12-10T00:00:00.000Z" }),
        luot({ maBai: "T1-06", soDung: 2 }),
      ], 7, NAY,
    );
    expect(b.baiVung).toEqual(["T1-01"]);
    expect(b.baiCanLuyen).toEqual(["T1-03", "T1-06"]);
  });

  it("bài đã vững không đồng thời nằm ở cần luyện, dù lượt gần nhất dưới 60%", () => {
    const b = lapBaoCao(td({ bai: { "T1-01": bai(["2026-12-01", "2026-12-02"]) } }), [], [luot({ maBai: "T1-01", soDung: 2 })], 7, NAY);
    expect([b.baiVung, b.baiCanLuyen]).toEqual([["T1-01"], []]);
  });

  it("chưa vững mà phần ôn tới hạn thì cần luyện", () => {
    const b = lapBaoCao(td({
      bai: { "T1-01": bai(["2026-12-01", "2026-12-02"]) },
      on: { a: on("T1-01", NAY), b: on("T1-02", NAY), c: on("T1-03", "2026-12-19") },
    }), [], [], 7, NAY);
    expect(b.baiCanLuyen).toEqual(["T1-02"]);
  });
});

describe("lỗi hay gặp", () => {
  it("nhóm theo bài và mẫu, giữ lần sai gần nhất, sai nhiều xếp trước", () => {
    const tl = [
      dong({ mau: "m2", dung: false, hatGiong: 9 }),
      dong({ dung: false, hatGiong: 3, mucDo: 2, dapAnBe: "moi", ngay: "2026-12-17" }),
      dong({ dung: false, hatGiong: 2, dapAnBe: "cu", ngay: "2026-12-15" }),
      dong({ dung: false, lanThu: 2, hatGiong: 3, mucDo: 2 }),
    ];
    const b = lapBaoCao(td(), tl, [], 7, NAY);
    expect(b.loiHayGap.map((x) => [x.mau, x.soLan])).toEqual([["m1", 2], ["m2", 1]]);
    expect(b.loiHayGap[0]).toEqual({ maBai: "T1-01", mau: "m1", mucDo: 2, hatGiong: 3, dapAnBe: "moi", soLan: 2, lanCuoi: "2026-12-17T03:00:00.000Z" });
  });
});

describe("hai bé", () => {
  it("không trộn câu trả lời và lượt của bé khác", () => {
    const tl = [dong(), dong({ beId: "b", dung: false, giay: 90 })];
    const lh = [luot(), luot({ beId: "b", soDung: 0, ketThuc: "2026-12-18T09:00:00.000Z" })];
    const a = lapBaoCao(td(), tl, lh, 7, NAY), b = lapBaoCao(tienDoMoi("b"), tl, lh, 7, NAY);
    expect([a.soCau, a.soDung, giay(a), a.loiHayGap.length, a.baiCanLuyen]).toEqual([1, 1, 10, 0, []]);
    expect([b.soCau, b.soDung, giay(b), b.loiHayGap.length, b.baiCanLuyen]).toEqual([1, 0, 90, 1, ["T1-01"]]);
  });
});
