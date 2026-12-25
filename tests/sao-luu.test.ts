// Sao lưu ra tệp và nhập lại (C9), và hồ sơ bé sửa lúc hết phiên không bị máy chủ đè.
import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { taoDongCo, type MayChu } from "../src/luu-tru/dong-bo";
import { khoTam, moKho, type KhoDuLieu } from "../src/luu-tru/kho";
import { tienDoMoi, type Be, type LuotHoc, type TraLoiLuu } from "../src/luu-tru/kieu-luu";
import { docSaoLuu, nhapSaoLuu, xuatSaoLuu, TOI_DA_KI_TU, type TepSaoLuu } from "../src/luu-tru/sao-luu";

const U = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const BE_1 = U(1), BE_2 = U(2);
const ban = (id: string, ten = "Bé"): Be => ({ id, bietDanh: ten, conVat: "meo", lop: 2, amThanh: true });
const traLoi = (id: string, beId: string): TraLoiLuu => ({
  id, beId, luotId: U(900), maBai: "T1-01", mau: "dem", mucDo: 1, hatGiong: 1, dapAnBe: "3", dung: true, lanThu: 1, tuongTu: false,
  luc: "2026-12-10T01:00:00.000Z", ngay: "2026-12-10", giay: 4,
});
const luot = (id: string, beId: string): LuotHoc => ({ id, beId, maBai: "T1-01", batDau: "2026-12-10T01:00:00.000Z", ketThuc: "2026-12-10T01:05:00.000Z", soCau: 10, soDung: 8 });

let so = 0;
const kieu = [["IndexedDB", () => moKho(`sao-luu-${++so}`)], ["bộ nhớ tạm", async () => khoTam()]] as const;

async function khoCoDuLieu(k: KhoDuLieu) {
  await k.luuBe(ban(BE_1, "Na")); await k.luuBe(ban(BE_2, "Bo"));
  await k.luuTienDo({ ...tienDoMoi(BE_1), sao: 5 });
  await k.ghiTraLoi({ ...traLoi(U(10), BE_1), daGui: true }); await k.ghiTraLoi({ ...traLoi(U(11), BE_1), biTuChoi: true });
  await k.ghiLuotHoc({ ...luot(U(20), BE_1), daGui: true });
  await k.ghiTraLoi(traLoi(U(12), BE_2));
  await k.luuCaiDat(`beChu:${BE_1}`, "u-a");
  return k;
}
const chup = async (k: KhoDuLieu) => JSON.stringify([await k.dsBe(), await k.docTienDo(BE_1), await k.dsTraLoi(BE_1), await k.dsLuotHoc(BE_1), await k.dsTraLoi(BE_2)]);

describe.each(kieu)("sao lưu, kho %s", (_, tao) => {
  it("xuất rồi nhập sang máy trống; nhập lần hai không nhân đôi", async () => {
    const nguon = await khoCoDuLieu(await tao());
    const chuoi = JSON.stringify(await xuatSaoLuu(nguon));
    expect(chuoi).not.toMatch(/daGui|biTuChoi|beChu|u-a/);
    const doc = docSaoLuu(chuoi);
    if (!doc.ok) throw new Error(doc.loi);
    const dich = await tao();
    expect(await nhapSaoLuu(dich, doc.gt)).toEqual({ beMoi: 2, beGop: 0, traLoiThem: 3, luotThem: 1, boQua: [] });
    expect((await dich.docTienDo(BE_1)).sao).toBe(5);
    expect(await dich.dsTraLoiChuaGui(BE_1, 10)).toHaveLength(2);
    expect(await dich.docCaiDat(`beChu:${BE_1}`) ?? "").toBe("");
    const sau = await chup(dich);
    expect(await nhapSaoLuu(dich, doc.gt)).toEqual({ beMoi: 0, beGop: 2, traLoiThem: 0, luotThem: 0, boQua: [] });
    expect(await chup(dich)).toBe(sau);
  });

  it("chỉ xuất bé được chọn", async () => {
    const tep = await xuatSaoLuu(await khoCoDuLieu(await tao()), [BE_2]);
    expect(tep.be.map((b) => b.hoSo.id)).toEqual([BE_2]);
    expect(JSON.stringify(tep)).not.toContain(BE_1);
  });

  it("gộp không đè: giữ hồ sơ, cờ đã gửi, sao lớn hơn và chủ của bé trên máy", async () => {
    const tep = await xuatSaoLuu(await khoCoDuLieu(await tao()), [BE_1]);
    const k = await tao();
    await k.luuBe(ban(BE_1, "TenMoi")); await k.luuCaiDat(`beChu:${BE_1}`, "u-a");
    await k.luuTienDo({ ...tienDoMoi(BE_1), sao: 9 });
    await k.ghiTraLoi({ ...traLoi(U(10), BE_1), dapAnBe: "cu", daGui: true });
    expect(await nhapSaoLuu(k, tep)).toEqual({ beMoi: 0, beGop: 1, traLoiThem: 1, luotThem: 1, boQua: [] });
    expect((await k.dsBe())[0].bietDanh).toBe("TenMoi");
    expect((await k.docTienDo(BE_1)).sao).toBe(9);
    expect((await k.dsTraLoi(BE_1)).find((x) => x.id === U(10))).toMatchObject({ dapAnBe: "cu", daGui: true });
    expect(await k.docCaiDat(`beChu:${BE_1}`)).toBe("u-a");
  });

  it("bé đang chờ xoá trên máy chủ thì không nhập", async () => {
    const tep = await xuatSaoLuu(await khoCoDuLieu(await tao()));
    const k = await tao();
    await k.luuCaiDat("beXoaCho", BE_1);
    expect(await nhapSaoLuu(k, tep)).toEqual({ beMoi: 1, beGop: 0, traLoiThem: 1, luotThem: 0, boQua: [BE_1] });
    expect((await k.dsBe()).map((b) => b.id)).toEqual([BE_2]);
    expect(await k.dsTraLoi(BE_1)).toEqual([]);
  });

  it("tệp hỏng giữa chừng thì không ghi gì", async () => {
    const tep = await xuatSaoLuu(await khoCoDuLieu(await tao()));
    tep.be[1].traLoi[0].beId = BE_1;
    const k = await tao();
    await expect(nhapSaoLuu(k, tep)).rejects.toThrow();
    expect(await k.dsBe()).toEqual([]);
    expect(await k.dsTraLoi(BE_1)).toEqual([]);
  });
});

describe("kiểm tệp trước khi ghi", () => {
  const goc = async () => xuatSaoLuu(await khoCoDuLieu(khoTam()));
  const sua: [string, (t: TepSaoLuu) => void][] = [
    ["sai loại", (t) => { (t as { loai: string }).loai = "khac"; }],
    ["phiên bản lạ", (t) => { (t as { phienBan: number }).phienBan = 2; }],
    ["mã bé không phải UUID", (t) => { t.be[0].hoSo.id = "a"; }],
    ["mau quá dài", (t) => { t.be[0].traLoi[0].mau = "x".repeat(81); }],
    ["đáp án quá dài", (t) => { t.be[0].traLoi[0].dapAnBe = "x".repeat(201); }],
    ["giây âm", (t) => { t.be[0].traLoi[0].giay = -1; }],
    ["giây quá lớn", (t) => { t.be[0].traLoi[0].giay = 86401; }],
    ["tiến độ của bé khác", (t) => { t.be[0].tienDo.beId = BE_2; }],
    ["lượt của bé khác", (t) => { t.be[0].luotHoc[0].beId = BE_2; }],
    ["hai mục cùng một bé", (t) => { t.be.push(t.be[0]); }],
  ];
  it.each(sua)("từ chối: %s", async (_, doi) => {
    const t = await goc();
    doi(t);
    expect(docSaoLuu(JSON.stringify(t))).toMatchObject({ ok: false });
  });
  it("từ chối tệp không phải JSON và tệp quá lớn", () => {
    expect(docSaoLuu("{")).toMatchObject({ ok: false });
    expect(docSaoLuu(" ".repeat(TOI_DA_KI_TU + 1))).toMatchObject({ ok: false });
  });
  it("dữ liệu trên máy vượt giới hạn thì được cắt khi xuất, tệp vẫn nhập được", async () => {
    const k = khoTam();
    await k.luuBe(ban(BE_1)); await k.ghiTraLoi({ ...traLoi(U(10), BE_1), dapAnBe: "x".repeat(500), giay: 100_000 });
    expect(docSaoLuu(JSON.stringify(await xuatSaoLuu(k)))).toMatchObject({ ok: true });
  });
});

describe("sửa hồ sơ bé lúc hết phiên", () => {
  it("đăng nhập lại thì bản sửa lên máy chủ, không bị máy chủ đè; bé học thử không đổi chủ", async () => {
    const s = { uid: null as string | null };
    const tren = new Map<string, Be>([[BE_1, ban(BE_1)]]);
    const mayChu: MayChu = {
      async dongBo() { return { ok: true, gt: { daNhan: 0, trung: 0, loi: [], tienDo: [] } }; },
      async layThayDoi() { return { ok: true, gt: { luotHoc: [], traLoi: [], tienDoMay: [], conTroMoi: 0, conCon: false } }; },
      async dsBe() { return { ok: true, gt: [...tren.values()] }; },
      async luuBe(b) { tren.set(b.id, b); return { ok: true, gt: undefined }; },
      async xoaBe() { return { ok: true, gt: undefined }; },
    };
    const dc = taoDongCo({
      mayChu, daDangNhapNhanh: () => s.uid !== null, taiKhoanId: () => s.uid,
      dieuKien: async () => (s.uid === null ? "het-phien" : "san-sang"),
      dangOnline: () => true, ngheOnline: () => () => {}, datGio: () => 0, huyGio: () => {}, bayGio: () => new Date(),
    });
    const k = khoTam();
    await k.luuBe(ban(BE_1)); await k.luuCaiDat(`beChu:${BE_1}`, "u-a"); await k.luuBe(ban(BE_2));

    const sua = { ...ban(BE_1), phutMoiNgay: 20 };
    await k.luuBe(sua); await dc.luuBe(sua); // động cơ chưa biết kho: việc ghi cờ chờ đến khi biết
    await dc.luuBe({ ...ban(BE_2), phutMoiNgay: 15 });
    s.uid = "u-a";
    expect((await dc.dongBoNgay(k)).ok).toBe(true);

    expect((await k.dsBe()).find((b) => b.id === BE_1)).toEqual(sua);
    expect(tren.get(BE_1)).toEqual(sua);
    expect(tren.has(BE_2)).toBe(false);
    expect(await k.docCaiDat(`beChu:${BE_2}`) ?? "").toBe("");
  });
});

// ---------- Tệp sửa tay: mỗi ca đổi đúng một chỗ của một tệp hợp lệ ----------

describe("tệp có nội dung máy chủ không nhận hoặc làm hỏng vườn", () => {
  const cau = { maBai: "T1-01", mucDo: 1 as const, mau: "dem", hat: 1, vai: "bai-nay" as const };
  const luotDung = () => ({ id: U(901), maBai: "T1-01", batDau: "2026-12-10T01:00:00.000Z", cau: [cau], ketQua: [], viTri: 0, daSai: 0, hatTuongTu: null, xongCau: false });
  const baiDung = { daHocGiang: true, soLuot: 1, diemGanNhat: 8, ngayDat: ["2026-12-10"] };
  const onDung = { maBai: "T1-01", mucDo: 1 as const, mau: "dem", bac: 0, ngayOn: "2026-12-12" };
  /** n mục ôn hợp lệ, mỗi mục khoảng 250 byte */
  const nhieuOn = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => {
    const mau = `${"m".repeat(60)}${i}`;
    return [`T1-01|1|${mau}`, { ...onDung, mau }];
  }));
  const goc = async () => {
    const t = await xuatSaoLuu(await khoCoDuLieu(khoTam()), [BE_1]);
    t.be[0].tienDo.luot = luotDung();
    return t;
  };
  const doc = (t: unknown) => docSaoLuu(JSON.stringify(t)).ok;

  it("tệp gốc dùng để sửa là tệp hợp lệ, thêm ít mục ôn vẫn hợp lệ", async () => {
    const t = await goc();
    expect(doc(t)).toBe(true);
    t.be[0].tienDo.on = nhieuOn(200);
    expect(doc(t)).toBe(true);
  });

  const sua: [string, (t: TepSaoLuu) => void][] = [
    ["biệt danh có \\u0000", (t) => { t.be[0].hoSo.bietDanh = "Na\u0000"; }],
    ["đáp án có \\u0000", (t) => { t.be[0].traLoi[0].dapAnBe = "\u0000"; }],
    ["nửa cặp surrogate cao", (t) => { t.be[0].traLoi[0].dapAnBe = "a\ud800"; }],
    ["nửa cặp surrogate thấp", (t) => { t.be[0].hoSo.bietDanh = "\udc00a"; }],
    ["nửa cặp surrogate trong khoá tiến độ", (t) => { t.be[0].tienDo.on = { "T1-01|1|\ud800": onDung }; }],
    ["khoá constructor ở bai", (t) => { t.be[0].tienDo.bai = { constructor: baiDung } as never; }],
    ["khoá constructor ở on", (t) => { t.be[0].tienDo.on = { constructor: onDung } as never; }],
    ["khoá constructor ở ngay", (t) => { t.be[0].tienDo.ngay = { constructor: { soCau: 1, giay: 1 } } as never; }],
    ["khoá constructor ở luotDo", (t) => { t.be[0].tienDo.luotDo = { constructor: luotDung() } as never; }],
    ["viTri âm", (t) => { t.be[0].tienDo.luot!.viTri = -1; }],
    ["viTri âm ở lượt cuối", (t) => { t.be[0].tienDo.luotCuoi = { ...luotDung(), viTri: -1 }; }],
    ["tiến độ quá lớn", (t) => { t.be[0].tienDo.on = nhieuOn(2000); }],
  ];
  it.each(sua)("từ chối: %s", async (_, doi) => {
    const t = await goc();
    doi(t);
    expect(doc(t)).toBe(false);
  });

  it("dữ liệu hỏng đang nằm trên máy thì được lọc khi xuất, tệp nhập lại được và giữ phần lành", async () => {
    const nguon = khoTam();
    await nguon.luuBe(ban(BE_1, "Na\u0000\ud800"));
    await nguon.luuTienDo({
      ...tienDoMoi(BE_1), sao: 3,
      bai: { constructor: baiDung, "T1-01": baiDung },
      on: nhieuOn(2000),
      luot: { ...luotDung(), viTri: -1 },
    });
    await nguon.ghiTraLoi({ ...traLoi(U(10), BE_1), dapAnBe: "a\u0000b" });
    const k = docSaoLuu(JSON.stringify(await xuatSaoLuu(nguon)));
    if (!k.ok) throw new Error(k.loi);
    const dich = khoTam();
    expect(await nhapSaoLuu(dich, k.gt)).toMatchObject({ beMoi: 1, traLoiThem: 1 });
    const td = await dich.docTienDo(BE_1);
    expect(td.sao).toBe(3);
    expect(Object.keys(td.bai)).toEqual(["T1-01"]);
    expect(td.luot).toBeNull();
    expect((await dich.dsTraLoi(BE_1))[0].dapAnBe).toBe("ab");
    // Xuất lại từ máy vừa nhập vẫn nhập được
    expect(docSaoLuu(JSON.stringify(await xuatSaoLuu(dich))).ok).toBe(true);
  });
});

it("khoTam.ghiNhieu lỗi giữa chừng thì không ghi gì", async () => {
  const k = khoTam();
  await k.luuBe(ban(BE_2, "Bo")); await k.luuTienDo({ ...tienDoMoi(BE_2), sao: 4 });
  // Tiến độ của bé thứ hai hỏng tới mức gộp ném lỗi, sau khi bé thứ nhất đã gộp xong
  const hong = { ...tienDoMoi(BE_2), bai: null as never };
  await expect(k.ghiNhieu({
    be: [ban(BE_1, "Na")], tienDo: [{ ...tienDoMoi(BE_1), sao: 7 }, hong],
    traLoi: [traLoi(U(10), BE_1)], luotHoc: [luot(U(20), BE_1)],
  })).rejects.toThrow();
  expect((await k.dsBe()).map((b) => b.id)).toEqual([BE_2]);
  expect((await k.docTienDo(BE_1)).sao).toBe(0);
  expect((await k.docTienDo(BE_2)).sao).toBe(4);
  expect(await k.dsTraLoi(BE_1)).toEqual([]);
  expect(await k.dsLuotHoc(BE_1)).toEqual([]);
});

it("mỗi máy tối đa 3 bé: tệp có nhiều bé hơn thì nhận đủ 3, bé còn lại báo rõ lý do; bé đã có vẫn cập nhật", async () => {
  const { khoTam } = await import("../src/luu-tru/kho");
  const { nhapSaoLuu, xuatSaoLuu } = await import("../src/luu-tru/sao-luu");
  const { tienDoMoi } = await import("../src/luu-tru/kieu-luu");
  const nguon = khoTam(), dich = khoTam();
  for (let i = 1; i <= 4; i++) {
    const id = `10000000-0000-4000-8000-00000000000${i}`;
    await nguon.luuBe({ id, bietDanh: `Bé ${i}`, conVat: "meo", lop: 1, amThanh: true });
    await nguon.luuTienDo(tienDoMoi(id));
  }
  const tep = await xuatSaoLuu(nguon), kq = await nhapSaoLuu(dich, tep);
  expect(kq.beMoi).toBe(3);
  expect(kq.boQua).toHaveLength(1);
  expect(Object.values(kq.lyDo ?? {})).toEqual([expect.stringContaining("tối đa 3 bé")]);
  expect(await dich.dsBe()).toHaveLength(3);
  expect((await nhapSaoLuu(dich, tep)).beGop).toBe(3);
});
