// Động cơ đồng bộ (src/luu-tru/dong-bo.ts) với máy chủ giả và đồng hồ giả. Viết từ quy tắc trong chú thích đầu file và tài liệu C13/C14,
// không sao chép logic. Mỗi test cố ý tìm chỗ gãy: bé của nhà khác, hàng xoá, dòng bị từ chối, thử lại, hết phiên, chưa đồng ý.
import { describe, expect, it } from "vitest";
import { taoDongCo, type DieuKien, type GoiGui, type KetQuaGui, type KetQuaMay, type MayChu, type PhuThuoc, type ThayDoi } from "../src/luu-tru/dong-bo";
import { khoTam, type KhoDuLieu } from "../src/luu-tru/kho";
import type { Be, LuotHoc, TraLoiLuu } from "../src/luu-tru/kieu-luu";

const U = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const BE_A = U(1), BE_B = U(2), BE_C = U(3);
const ban = (id: string, ten = "Bé"): Be => ({ id, bietDanh: ten, conVat: "meo", lop: 2, amThanh: true });
const traLoi = (id: string, beId: string, luc = "2026-12-10T01:00:00.000Z"): TraLoiLuu => ({
  id, beId, luotId: U(900), maBai: "T1-01", mau: "dem", mucDo: 1, hatGiong: 1, dapAnBe: "3", dung: true, lanThu: 1, tuongTu: false, luc, ngay: "2026-12-10", giay: 4,
});
const luot = (id: string, beId: string): LuotHoc => ({ id, beId, maBai: "T1-01", batDau: "2026-12-10T01:00:00.000Z", ketThuc: "2026-12-10T01:10:00.000Z", soCau: 10, soDung: 9 });
const loiMc = (ma: string, thuLai = true) => ({ ok: false as const, loi: { ma: ma as never, thongBao: "x", thuLai } });
const khong: ThayDoi = { luotHoc: [], traLoi: [], tienDoMay: [], conTroMoi: 0, conCon: false };

function tao() {
  const may = {
    be: new Map<string, Be>(),
    goiDongBo: [] as GoiGui[], luuBe: [] as string[], xoaBe: [] as string[], dsBe: 0,
    /** Kịch bản: trả về lỗi thay cho kết quả thật khi hàm trả khác undefined */
    loiDongBo: () => undefined as KetQuaMay<KetQuaGui> | undefined,
    loiLuuBe: (_b: Be) => undefined as KetQuaMay<void> | undefined,
    loiXoaBe: (_id: string) => undefined as KetQuaMay<void> | undefined,
    tuChoiId: new Set<string>(),
  };
  const mayChu: MayChu = {
    async dongBo(g) {
      may.goiDongBo.push(g);
      if (!may.be.has(g.beId)) return loiMc("KHONG_CO_QUYEN", false); // như máy chủ thật: bé chưa có hoặc của nhà khác trả cùng một lỗi
      const l = may.loiDongBo(); if (l) return l;
      const loi = [...g.traLoi, ...g.luotHoc].filter((x) => may.tuChoiId.has(x.id)).map((x) => ({ id: x.id, ma: "DU_LIEU_SAI" }));
      return { ok: true, gt: { daNhan: g.traLoi.length + g.luotHoc.length - loi.length, trung: 0, loi, tienDo: [] } };
    },
    async layThayDoi(a) { return may.be.has(a.beId) ? { ok: true, gt: khong } : loiMc("KHONG_CO_QUYEN", false); },
    async dsBe() { may.dsBe++; return { ok: true, gt: [...may.be.values()] }; },
    async luuBe(b) { may.luuBe.push(b.id); const l = may.loiLuuBe(b); if (l) return l; may.be.set(b.id, b); return { ok: true, gt: undefined }; },
    async xoaBe(id) { may.xoaBe.push(id); const l = may.loiXoaBe(id); if (l) return l; may.be.delete(id); return { ok: true, gt: undefined }; },
  };
  const s = { uid: "u-toi" as string | null, dk: "san-sang" as DieuKien, online: true, hen: [] as { viec: () => void; ms: number; id: number }[], tuNhat: 0, msDaHen: [] as number[], onlineCb: null as null | (() => void) };
  const pt: PhuThuoc = {
    mayChu,
    daDangNhapNhanh: () => s.uid !== null,
    taiKhoanId: () => s.uid,
    dieuKien: async () => (s.uid === null ? "chua-dang-nhap" : s.dk),
    dangOnline: () => s.online,
    ngheOnline: (cb) => { s.onlineCb = cb; return () => { s.onlineCb = null; }; },
    datGio: (viec, ms) => { const id = ++s.tuNhat; s.hen.push({ viec, ms, id }); s.msDaHen.push(ms); return id; },
    huyGio: (h) => { s.hen = s.hen.filter((x) => x.id !== h); },
    bayGio: () => new Date("2026-12-17T03:00:00.000Z"),
  };
  const dc = taoDongCo(pt);
  const kho = khoTam();
  return { may, s, dc, kho };
}
const nghi = async () => { for (let i = 0; i < 8; i++) await new Promise((r) => setTimeout(r, 0)); };
/** Chạy hẹn giờ gần nhất (ms nhỏ nhất) rồi đợi xong việc nền */
async function chayHen(s: ReturnType<typeof tao>["s"]) {
  s.hen.sort((a, b) => a.ms - b.ms);
  const h = s.hen.shift(); if (!h) throw new Error("không có hẹn giờ nào để chạy");
  h.viec(); await nghi();
}
const danhDauChu = (kho: KhoDuLieu, beId: string, uid: string) => kho.luuCaiDat(`beChu:${beId}`, uid);
/** Bé của tài khoản đang đăng nhập, mới tạo ở máy và chưa có trên máy chủ: có chủ và cờ chờ đưa lên (như luuBe lúc offline để lại) */
const beMoiCuaToi = async (kho: KhoDuLieu, be: Be, uid = "u-toi") => { await kho.luuBe(be); await danhDauChu(kho, be.id, uid); await kho.luuCaiDat(`beCho:${be.id}`, "1"); };

describe("N1: bé tạo lúc mất mạng vẫn lên máy chủ sau đó", () => {
  it("luuBe lúc offline báo lỗi nhưng giữ cờ; có mạng rồi đồng bộ thì bé lên máy chủ, cờ được gỡ, bé có chủ", async () => {
    const { may, s, dc, kho } = tao();
    await beMoiCuaToi(kho, ban(BE_A, "Na"));
    await dc.dongBoNgay(kho); // cho động cơ biết kho; chưa có gì phải gửi ngoài bé mới
    may.be.delete(BE_A); may.luuBe.length = 0;
    s.online = false;
    const kq = await dc.luuBe(ban(BE_A, "Na"));
    expect(kq.ok).toBe(false);
    expect(may.luuBe).toEqual([]);
    expect(await kho.docCaiDat(`beCho:${BE_A}`)).toBe("1");
    s.online = true;
    expect((await dc.dongBoNgay(kho)).ok).toBe(true);
    expect(may.luuBe).toContain(BE_A);
    expect(may.be.get(BE_A)?.bietDanh).toBe("Na");
    expect(await kho.docCaiDat(`beCho:${BE_A}`)).toBe("");
    expect(await kho.docCaiDat(`beChu:${BE_A}`)).toBe("u-toi");
  });

  it("một bé lỗi khi đưa lên không dừng các bé còn lại; kết quả báo lỗi nhưng bé sau vẫn lên", async () => {
    const { may, dc, kho } = tao();
    for (const id of [BE_A, BE_B, BE_C]) await beMoiCuaToi(kho, ban(id, id.slice(-1)));
    may.loiLuuBe = (b) => (b.id === BE_A ? loiMc("LOI_MAY_CHU") : undefined);
    const kq = await dc.dongBoNgay(kho);
    expect(kq.ok).toBe(false);
    expect(may.luuBe).toEqual(expect.arrayContaining([BE_A, BE_B, BE_C]));
    expect([...may.be.keys()].sort()).toEqual([BE_B, BE_C]);
    // Lần sau bé A thử lại và lên được
    may.loiLuuBe = () => undefined;
    expect((await dc.dongBoNgay(kho)).ok).toBe(true);
    expect(may.be.has(BE_A)).toBe(true);
  });

  it("lỗi hết phiên khi đưa bé lên thì dừng hẳn, không gọi tiếp các bé khác", async () => {
    const { may, dc, kho } = tao();
    for (const id of [BE_A, BE_B]) await beMoiCuaToi(kho, ban(id));
    may.loiLuuBe = () => loiMc("HET_PHIEN", false);
    const kq = await dc.dongBoNgay(kho);
    expect(kq).toMatchObject({ ok: false, loi: { ma: "HET_PHIEN" } });
    expect(may.luuBe).toHaveLength(1);
    expect(dc.trangThai()).toEqual({ loai: "het-phien" });
  });
});

describe("N2: bé của tài khoản khác không bao giờ bị gửi", () => {
  it("đồng bộ, chuyển tiến độ và hàng đợi nền đều bỏ qua bé có chủ khác; beCuaTaiKhoanKhac liệt kê đúng", async () => {
    const { may, s, dc, kho } = tao();
    await kho.luuBe(ban(BE_A, "CuaMinh")); await kho.luuBe(ban(BE_B, "CuaNguoiKhac"));
    await danhDauChu(kho, BE_A, "u-toi"); await danhDauChu(kho, BE_B, "u-khac"); may.be.set(BE_A, ban(BE_A, "CuaMinh")); // bé A đã có trên máy chủ
    await kho.ghiTraLoi(traLoi(U(10), BE_B)); await kho.ghiLuotHoc(luot(U(11), BE_B));
    await kho.ghiTraLoi(traLoi(U(12), BE_A));

    expect((await dc.dongBoNgay(kho)).ok).toBe(true);
    expect((await dc.chuyenTienDoThu(kho)).ok).toBe(true);
    dc.baoDuLieuMoi(kho, BE_B); dc.baoDuLieuMoi(kho, BE_A);
    while (s.hen.length) await chayHen(s);
    await dc.dongBoNgay(kho, BE_B);

    expect(may.luuBe).not.toContain(BE_B);
    expect(may.goiDongBo.filter((g) => g.beId === BE_B)).toEqual([]);
    expect(may.be.has(BE_B)).toBe(false);
    expect(may.goiDongBo.some((g) => g.beId === BE_A && g.traLoi.some((x) => x.id === U(12)))).toBe(true);
    // dòng của bé người khác vẫn nằm chờ trên máy, không mất
    expect((await kho.dsTraLoiChuaGui(BE_B, 10)).map((x) => x.id)).toEqual([U(10)]);
    expect((await dc.beCuaTaiKhoanKhac(kho)).map((b) => b.id)).toEqual([BE_B]);
  });

  it("bé học thử (chưa có chủ) KHÔNG bao giờ tự gửi: không qua dongBoNgay (có hay không beId), baoDuLieuMoi, đồng bộ nền; không nhận chủ. Chỉ chuyenTienDoThu mới gửi và nhận chủ", async () => {
    // Đổi thiết kế theo tài liệu C13b: học thử phải hỏi "chuyển tiến độ" chứ không tự lên tài khoản
    const { may, s, dc, kho } = tao();
    await kho.luuBe(ban(BE_A, "Thu")); await kho.ghiTraLoi(traLoi(U(10), BE_A)); await kho.ghiLuotHoc(luot(U(11), BE_A));
    expect((await dc.dongBoNgay(kho)).ok).toBe(true);
    expect((await dc.dongBoNgay(kho, BE_A)).ok).toBe(true);
    dc.baoDuLieuMoi(kho, BE_A);
    while (s.hen.length) await chayHen(s);
    s.online = false; s.online = true; s.onlineCb?.(); await nghi();
    dc.dieuKienDoi(); await nghi();
    expect(may.goiDongBo, "không gửi dữ liệu bé học thử").toEqual([]);
    expect(may.luuBe, "không đưa hồ sơ bé học thử lên").toEqual([]);
    expect(may.be.size).toBe(0);
    expect(await kho.docCaiDat(`beChu:${BE_A}`) ?? "", "không nhận chủ").toBe("");
    expect(await kho.docCaiDat(`beCho:${BE_A}`) ?? "", "không có cờ chờ đưa lên").toBe("");
    expect((await kho.dsTraLoiChuaGui(BE_A, 10)).map((x) => x.id)).toEqual([U(10)]);
    // Chuyển tiến độ: gửi và nhận chủ
    expect((await dc.chuyenTienDoThu(kho)).ok).toBe(true);
    expect(may.luuBe).toContain(BE_A);
    expect(may.goiDongBo.some((g) => g.beId === BE_A && g.traLoi.some((x) => x.id === U(10)))).toBe(true);
    expect(await kho.docCaiDat(`beChu:${BE_A}`)).toBe("u-toi");
    expect(await kho.dsTraLoiChuaGui(BE_A, 10)).toEqual([]);
    // Đổi sang tài khoản khác: bé đó giờ là của người khác
    s.uid = "u-khac";
    expect((await dc.beCuaTaiKhoanKhac(kho)).map((b) => b.id)).toEqual([BE_A]);
    const truoc = may.goiDongBo.length, truocBe = may.luuBe.length;
    await kho.ghiTraLoi(traLoi(U(13), BE_A));
    await dc.dongBoNgay(kho);
    expect(may.goiDongBo.length).toBe(truoc);
    expect(may.luuBe.length).toBe(truocBe);
  });

  it("chưa đăng nhập: không gọi máy chủ gì cả và không đặt hẹn giờ", async () => {
    const { may, s, dc, kho } = tao();
    s.uid = null;
    await kho.luuBe(ban(BE_A)); await kho.ghiTraLoi(traLoi(U(10), BE_A));
    dc.baoDuLieuMoi(kho, BE_A);
    expect(s.hen).toEqual([]);
    expect(await dc.luuBe(ban(BE_A))).toMatchObject({ ok: true });
    expect(await dc.xoaBe(BE_A)).toMatchObject({ ok: true });
    expect(await dc.dongBoNgay(kho)).toMatchObject({ ok: false, loi: { ma: "HET_PHIEN" } });
    expect(may.goiDongBo.length + may.luuBe.length + may.xoaBe.length + may.dsBe).toBe(0);
    expect(dc.trangThai()).toEqual({ loai: "chua-dang-nhap" });
  });
});

describe("N3: xoá bé khi chưa sẵn sàng thì xếp hàng xoá, gửi sau, và bé không bị kéo về", () => {
  it("chưa đồng ý: ghi vào beXoaCho; khi sẵn sàng máy chủ nhận lệnh xoá và bé không quay lại", async () => {
    const { may, s, dc, kho } = tao();
    await beMoiCuaToi(kho, ban(BE_A, "Na")); await beMoiCuaToi(kho, ban(BE_B, "Mit"));
    expect((await dc.dongBoNgay(kho)).ok).toBe(true); // hai bé đã lên máy chủ
    expect(may.be.size).toBe(2);
    s.dk = "chua-dong-y";
    const kq = await dc.xoaBe(BE_A); await kho.xoaBe(BE_A); // màn hình xoá luôn ở máy
    expect(kq.ok).toBe(true);
    expect(may.xoaBe).toEqual([]);
    expect((await kho.docCaiDat("beXoaCho"))?.split(",")).toContain(BE_A);
    s.dk = "san-sang";
    expect((await dc.dongBoNgay(kho)).ok).toBe(true);
    expect(may.xoaBe).toEqual([BE_A]);
    expect(may.be.has(BE_A)).toBe(false);
    expect((await kho.dsBe()).map((b) => b.id)).toEqual([BE_B]);
    expect(await kho.docCaiDat("beXoaCho")).toBe("");
  });

  it("máy chủ chưa xoá được thì bé vẫn nằm máy chủ nhưng KHÔNG được kéo về máy; lần sau xoá được", async () => {
    const { may, dc, kho } = tao();
    await beMoiCuaToi(kho, ban(BE_A, "Na"));
    await dc.dongBoNgay(kho);
    may.loiXoaBe = () => loiMc("LOI_MAY_CHU");
    const kq = await dc.xoaBe(BE_A); await kho.xoaBe(BE_A);
    expect(kq.ok).toBe(false);
    for (let i = 0; i < 3; i++) { await dc.dongBoNgay(kho); expect((await kho.dsBe()).map((b) => b.id), `lần ${i + 1}`).toEqual([]); }
    expect(may.be.has(BE_A)).toBe(true);
    may.loiXoaBe = () => undefined;
    expect((await dc.dongBoNgay(kho)).ok).toBe(true);
    expect(may.be.has(BE_A)).toBe(false);
    expect(await kho.dsBe()).toEqual([]);
  });

  it("hàng xoá sống qua tải lại trang: động cơ mới đọc beXoaCho từ kho", async () => {
    const { may, s, dc, kho } = tao();
    await beMoiCuaToi(kho, ban(BE_A)); await dc.dongBoNgay(kho);
    s.dk = "chua-dong-y"; await dc.xoaBe(BE_A); await kho.xoaBe(BE_A);
    // "tải lại trang": động cơ mới, cùng kho và cùng máy chủ
    const t2 = tao(); t2.may.be = may.be; t2.s.uid = "u-toi";
    expect(may.be.has(BE_A)).toBe(true);
    expect((await t2.dc.dongBoNgay(kho)).ok).toBe(true);
    expect(t2.may.xoaBe).toEqual([BE_A]);
    expect(may.be.has(BE_A)).toBe(false);
  });

  it("xoá bé của tài khoản khác chỉ xoá ở máy, không gọi máy chủ", async () => {
    const { may, dc, kho } = tao();
    await kho.luuBe(ban(BE_B)); await danhDauChu(kho, BE_B, "u-khac");
    await dc.dongBoNgay(kho);
    expect(await dc.xoaBe(BE_B)).toMatchObject({ ok: true });
    expect(may.xoaBe).toEqual([]);
  });
});

describe("V2: dòng máy chủ từ chối được đánh dấu biTuChoi, không phải daGui", () => {
  it("dòng bị từ chối ở lại trên máy với biTuChoi, dòng tốt là daGui, không gửi lại, trạng thái nói có dòng bị từ chối", async () => {
    const { may, dc, kho } = tao();
    await beMoiCuaToi(kho, ban(BE_A));
    await kho.ghiTraLoi(traLoi(U(10), BE_A, "2026-12-10T01:00:01.000Z"));
    await kho.ghiTraLoi(traLoi(U(11), BE_A, "2026-12-10T01:00:02.000Z"));
    await kho.ghiLuotHoc(luot(U(20), BE_A));
    may.tuChoiId.add(U(11)); may.tuChoiId.add(U(20));
    expect((await dc.dongBoNgay(kho)).ok).toBe(true);
    const tl = await kho.dsTraLoi(BE_A), lh = await kho.dsLuotHoc(BE_A);
    expect(tl.find((x) => x.id === U(10))).toMatchObject({ daGui: true });
    expect(tl.find((x) => x.id === U(10))?.biTuChoi).toBeFalsy();
    expect(tl.find((x) => x.id === U(11))?.daGui, "dòng bị từ chối không được coi là đã gửi").toBeFalsy();
    expect(tl.find((x) => x.id === U(11))?.biTuChoi).toBe(true);
    expect(lh[0]?.daGui).toBeFalsy(); expect(lh[0]?.biTuChoi).toBe(true);
    expect(await kho.dsTraLoiChuaGui(BE_A, 10)).toEqual([]);
    expect(dc.trangThai()).toMatchObject({ loai: "da-dong-bo", tuChoi: 2 });
    const truoc = may.goiDongBo.length;
    await dc.dongBoNgay(kho);
    const sau = may.goiDongBo.slice(truoc).flatMap((g) => [...g.traLoi, ...g.luotHoc].map((x) => x.id));
    expect(sau, "dòng bị từ chối không được gửi lại mãi").toEqual([]);
  });

  it("máy chủ trả ok nhưng thiếu dòng (không có trong loi) vẫn tính là đã nhận; chỉ dòng có trong loi mới bị từ chối", async () => {
    const { dc, kho } = tao();
    await beMoiCuaToi(kho, ban(BE_A)); await kho.ghiTraLoi(traLoi(U(10), BE_A));
    await dc.dongBoNgay(kho);
    expect((await kho.dsTraLoi(BE_A))[0]).toMatchObject({ daGui: true });
  });
});

describe("thử lại giãn dần, có mạng trở lại thì thử ngay", () => {
  it("lỗi máy chủ: hẹn 3 giây (gom), rồi 5, 10, 20, 40, 80, 160, 300, 300 giây; thành công thì về 5 giây", async () => {
    const { may, s, dc, kho } = tao();
    await beMoiCuaToi(kho, ban(BE_A)); await dc.dongBoNgay(kho); // đưa bé lên trước
    await kho.ghiTraLoi(traLoi(U(10), BE_A));
    may.loiDongBo = () => loiMc("LOI_MAY_CHU");
    s.msDaHen.length = 0;
    dc.baoDuLieuMoi(kho, BE_A);
    for (let i = 0; i < 9; i++) await chayHen(s);
    expect(s.msDaHen).toEqual([3000, 5000, 10000, 20000, 40000, 80000, 160000, 300000, 300000, 300000]);
    may.loiDongBo = () => undefined;
    await chayHen(s);
    expect((await kho.dsTraLoiChuaGui(BE_A, 10))).toEqual([]);
    expect(s.hen).toEqual([]);
    // Lỗi mới: sau hẹn gom 3 giây phải lại là 5 rồi 10 giây, không giữ mức 300 giây cũ
    await kho.ghiTraLoi(traLoi(U(11), BE_A, "2026-12-10T02:00:00.000Z"));
    may.loiDongBo = () => loiMc("LOI_MAY_CHU");
    s.msDaHen.length = 0;
    dc.baoDuLieuMoi(kho, BE_A); await chayHen(s); await chayHen(s);
    expect(s.msDaHen).toEqual([3000, 5000, 10000]);
  });

  it("có mạng trở lại: huỷ hẹn dài và thử ngay", async () => {
    const { may, s, dc, kho } = tao();
    await beMoiCuaToi(kho, ban(BE_A)); await dc.dongBoNgay(kho);
    await kho.ghiTraLoi(traLoi(U(10), BE_A));
    s.online = false;
    dc.baoDuLieuMoi(kho, BE_A); await chayHen(s);
    expect(dc.trangThai()).toMatchObject({ loai: "cho-mang" });
    const truoc = may.goiDongBo.length;
    s.online = true;
    expect(s.onlineCb).not.toBeNull();
    s.onlineCb!(); await nghi();
    expect(may.goiDongBo.length).toBeGreaterThan(truoc);
    expect(await kho.dsTraLoiChuaGui(BE_A, 10)).toEqual([]);
  });

  it("mất mạng thì không gọi máy chủ", async () => {
    const { may, s, dc, kho } = tao();
    await beMoiCuaToi(kho, ban(BE_A)); await kho.ghiTraLoi(traLoi(U(10), BE_A));
    s.online = false;
    expect(await dc.dongBoNgay(kho)).toMatchObject({ ok: false });
    dc.baoDuLieuMoi(kho, BE_A); await chayHen(s);
    expect(may.goiDongBo.length + may.luuBe.length + may.dsBe).toBe(0);
  });
});

describe("hết phiên và chưa đồng ý: dừng, không gọi mạng, không thử lại dồn dập", () => {
  for (const [dk, trang] of [["het-phien", { loai: "het-phien" }], ["chua-dong-y", { loai: "chua-dong-y" }]] as const) {
    it(`${dk}: không gọi máy chủ, trạng thái đúng, không đặt hẹn thử lại`, async () => {
      const { may, s, dc, kho } = tao();
      await beMoiCuaToi(kho, ban(BE_A)); await kho.ghiTraLoi(traLoi(U(10), BE_A));
      s.dk = dk;
      dc.baoDuLieuMoi(kho, BE_A); await chayHen(s);
      expect(dc.trangThai()).toEqual(trang);
      expect(s.hen, "không hẹn thử lại khi hết phiên hoặc chưa đồng ý").toEqual([]);
      const kq = await dc.dongBoNgay(kho);
      expect(kq).toMatchObject({ ok: false, loi: { ma: dk === "het-phien" ? "HET_PHIEN" : "CHUA_DONG_Y", thuLai: false } });
      expect(await dc.chuyenTienDoThu(kho)).toMatchObject({ ok: false });
      expect(may.goiDongBo.length + may.luuBe.length + may.dsBe + may.xoaBe.length).toBe(0);
      expect(await kho.dsTraLoiChuaGui(BE_A, 10), "dòng vẫn còn chờ trên máy").toHaveLength(1);
    });
  }

  it("máy chủ trả HET_PHIEN giữa chừng: trạng thái het-phien, dữ liệu còn trên máy, không hẹn thử lại", async () => {
    const { may, s, dc, kho } = tao();
    await beMoiCuaToi(kho, ban(BE_A)); await dc.dongBoNgay(kho);
    await kho.ghiTraLoi(traLoi(U(10), BE_A));
    may.loiDongBo = () => loiMc("HET_PHIEN", false);
    dc.baoDuLieuMoi(kho, BE_A); await chayHen(s);
    expect(dc.trangThai()).toEqual({ loai: "het-phien" });
    expect(s.hen).toEqual([]);
    expect(await kho.dsTraLoiChuaGui(BE_A, 10)).toHaveLength(1);
  });

  it("máy chủ trả CHUA_DONG_Y: trạng thái chua-dong-y, dữ liệu còn trên máy", async () => {
    const { may, s, dc, kho } = tao();
    await beMoiCuaToi(kho, ban(BE_A)); await dc.dongBoNgay(kho);
    await kho.ghiTraLoi(traLoi(U(10), BE_A));
    may.loiDongBo = () => loiMc("CHUA_DONG_Y", false);
    dc.baoDuLieuMoi(kho, BE_A); await chayHen(s);
    expect(dc.trangThai()).toEqual({ loai: "chua-dong-y" });
    expect(await kho.dsTraLoiChuaGui(BE_A, 10)).toHaveLength(1);
  });

  it("'chua-ro' (không đọc được việc đồng ý): không gửi gì, chờ mạng, vẫn hẹn lại", async () => {
    const { may, s, dc, kho } = tao();
    await beMoiCuaToi(kho, ban(BE_A)); await kho.ghiTraLoi(traLoi(U(10), BE_A));
    s.dk = "chua-ro";
    dc.baoDuLieuMoi(kho, BE_A); await chayHen(s);
    expect(may.goiDongBo.length + may.luuBe.length).toBe(0);
    expect(dc.trangThai()).toMatchObject({ loai: "cho-mang" });
    expect(s.hen.length).toBe(1);
  });
});

// ---------------------------------------------------------------- Vòng bốn: chủ bé ghi ngay (N-B), đếm phần chưa gửi (N-A)
describe("N-B: bé tạo lúc mất mạng có chủ ngay, đổi tài khoản không đẩy sang nhà khác", () => {
  it("luuBe offline ghi beChu = tài khoản A cùng cờ beCho NGAY (không chờ máy chủ)", async () => {
    const { may, s, dc, kho } = tao();
    await dc.dongBoNgay(kho); // cho động cơ biết kho
    s.online = false;
    await kho.luuBe(ban(BE_A, "BeMoi"));
    const kq = await dc.luuBe(ban(BE_A, "BeMoi"), true);
    expect(kq.ok).toBe(false);
    expect(await kho.docCaiDat(`beChu:${BE_A}`)).toBe("u-toi");
    expect(await kho.docCaiDat(`beCho:${BE_A}`)).toBe("1");
    expect(may.luuBe).toEqual([]);
  });

  it("kho chưa biết lúc luuBe: cờ và chủ được ghi ngay khi kho được biết, trước mọi lần đổi tài khoản", async () => {
    const { s, dc, kho } = tao();
    s.online = false;
    await kho.luuBe(ban(BE_A, "BeMoi"));
    await dc.luuBe(ban(BE_A, "BeMoi"), true);
    await dc.dongBoNgay(kho); // kho được biết ở đây
    expect(await kho.docCaiDat(`beChu:${BE_A}`)).toBe("u-toi");
    expect(await kho.docCaiDat(`beCho:${BE_A}`)).toBe("1");
  });

  it("đổi sang B: bé không được gửi (không luuBe, không dongBo), beCuaTaiKhoanKhac liệt kê, B luuBe bé khác vẫn bình thường", async () => {
    const { may, s, dc, kho } = tao();
    await dc.dongBoNgay(kho);
    s.online = false;
    await kho.luuBe(ban(BE_A, "BeCuaA")); await kho.ghiTraLoi(traLoi(U(10), BE_A));
    await dc.luuBe(ban(BE_A, "BeCuaA"), true);
    s.online = true; s.uid = "u-khac";
    expect((await dc.dongBoNgay(kho)).ok).toBe(true);
    dc.baoDuLieuMoi(kho, BE_A); while (s.hen.length) await chayHen(s);
    expect(may.luuBe).not.toContain(BE_A);
    expect(may.goiDongBo.filter((g) => g.beId === BE_A)).toEqual([]);
    expect(may.be.has(BE_A)).toBe(false);
    expect((await dc.beCuaTaiKhoanKhac(kho)).map((b) => b.id)).toEqual([BE_A]);
    // B tạo bé riêng: lên máy chủ, bé của A vẫn không
    await kho.luuBe(ban(BE_B, "BeCuaB")); expect((await dc.luuBe(ban(BE_B, "BeCuaB"), true)).ok).toBe(true);
    expect(may.be.has(BE_B)).toBe(true); expect(may.be.has(BE_A)).toBe(false);
  });
});

describe("N-A: tải lại trang không được báo 'đã đồng bộ' khi còn dòng chưa gửi", () => {
  it("động cơ mới (giả tải lại) với kho còn câu chưa gửi: dieuKienDoi báo cho-mang với số đúng, không phải da-dong-bo; có mạng thì tự gửi", async () => {
    const t1 = tao();
    const kho = t1.kho;
    await kho.luuBe(ban(BE_A, "Na")); await danhDauChu(kho, BE_A, "u-toi");
    await kho.ghiTraLoi(traLoi(U(10), BE_A, "2026-12-10T01:00:01.000Z")); await kho.ghiTraLoi(traLoi(U(11), BE_A, "2026-12-10T01:00:02.000Z")); await kho.ghiTraLoi(traLoi(U(12), BE_A, "2026-12-10T01:00:03.000Z"));
    await kho.ghiLuotHoc(luot(U(20), BE_A));
    t1.may.be.set(BE_A, ban(BE_A, "Na"));
    // "Tải lại": động cơ mới, bộ nhớ trống, cùng kho và cùng máy chủ; máy chủ đang lỗi
    const t2 = tao(); t2.may.be = t1.may.be; t2.may.loiDongBo = () => loiMc("LOI_MAY_CHU");
    t2.s.online = false;
    await t2.dc.dongBoNgay(kho); // trang vừa nạp biết kho (mất mạng nên chưa gửi gì)
    expect(t2.dc.trangThai()).not.toMatchObject({ loai: "da-dong-bo" });
    t2.s.online = true;
    t2.dc.dieuKienDoi(); await nghi();
    expect(t2.dc.trangThai(), "còn 4 dòng chưa gửi, không được báo đã đồng bộ").not.toMatchObject({ loai: "da-dong-bo" });
    expect(t2.dc.trangThai()).toMatchObject({ conLai: 4 });
    expect(await t2.dc.demChuaGui(kho)).toBe(4);
    // máy chủ khoẻ lại: dieuKienDoi lần nữa thì gửi hết
    t2.may.loiDongBo = () => undefined;
    t2.dc.dieuKienDoi(); await nghi();
    expect(await kho.dsTraLoiChuaGui(BE_A, 10)).toEqual([]);
    expect(await kho.dsLuotHocChuaGui(BE_A, 10)).toEqual([]);
    expect(t2.dc.trangThai()).toMatchObject({ loai: "da-dong-bo" });
    expect(await t2.dc.demChuaGui(kho)).toBe(0);
  });

  it("bé học thử (chưa có chủ) còn câu chưa gửi: sau tải lại không tính là việc chờ của tài khoản, không gọi máy chủ cho bé đó", async () => {
    const { may, dc, kho } = tao(); // động cơ mới = vừa tải lại, chưa biết kho
    await kho.luuBe(ban(BE_B, "Thu")); // học thử, không có chủ
    await kho.ghiTraLoi(traLoi(U(30), BE_B, "2026-12-10T01:00:01.000Z"));
    await dc.demChuaGui(kho); await nghi(); // lần đầu biết kho thì tự đánh giá lại
    dc.dieuKienDoi(); await nghi();
    expect(dc.trangThai(), "bé học thử không làm hiện số chờ gửi").not.toMatchObject({ loai: "cho-mang" });
    expect(may.goiDongBo.length, "không gửi bé học thử").toBe(0);
  });

  it("kho sạch sau tải lại: đúng là da-dong-bo, không gọi dongBo", async () => {
    const { may, s, dc, kho } = tao();
    await kho.luuBe(ban(BE_A)); await danhDauChu(kho, BE_A, "u-toi"); may.be.set(BE_A, ban(BE_A));
    expect((await dc.dongBoNgay(kho)).ok).toBe(true); // kho được biết, không có gì chờ
    s.uid = null; dc.dieuKienDoi(); await nghi();
    expect(dc.trangThai()).toEqual({ loai: "chua-dang-nhap" });
    s.uid = "u-toi";
    const truoc = may.goiDongBo.length;
    dc.dieuKienDoi(); await nghi();
    expect(dc.trangThai()).toMatchObject({ loai: "da-dong-bo" });
    expect(may.goiDongBo.length).toBe(truoc);
  });
});

describe("demChuaGui: câu, lượt, hàng xoá, hồ sơ chờ; không đếm bé của tài khoản khác", () => {
  it("đếm đúng từng loại và bỏ dòng bị từ chối, bé nhà khác", async () => {
    const { dc, kho } = tao();
    const XOA = U(77);
    await kho.luuBe(ban(BE_A, "A")); await danhDauChu(kho, BE_A, "u-toi");
    await kho.ghiTraLoi(traLoi(U(10), BE_A)); await kho.ghiTraLoi(traLoi(U(11), BE_A)); await kho.ghiLuotHoc(luot(U(20), BE_A));
    await kho.ghiTraLoi({ ...traLoi(U(12), BE_A), biTuChoi: true }); // bị từ chối: không phải "chưa gửi"
    await kho.ghiTraLoi({ ...traLoi(U(13), BE_A), daGui: true });   // đã gửi
    await kho.luuCaiDat(`beCho:${BE_A}`, "1");                        // hồ sơ bé chờ gửi: +1
    await kho.luuBe(ban(BE_B, "B")); // chưa có chủ (học thử): KHÔNG tính (đổi theo C13b: học thử không tự gửi, nên không phải việc chờ của tài khoản)
    await kho.ghiTraLoi(traLoi(U(14), BE_B));
    await kho.luuBe(ban(BE_C, "C")); await danhDauChu(kho, BE_C, "u-khac");
    for (let i = 0; i < 5; i++) await kho.ghiTraLoi(traLoi(U(30 + i), BE_C));
    await kho.luuCaiDat(`beCho:${BE_C}`, "1");
    await kho.luuCaiDat("beXoaCho", XOA);                             // hàng xoá: +1
    expect(await dc.demChuaGui(kho)).toBe(2 + 1 + 1 + 1); // 2 câu + 1 lượt + 1 hồ sơ chờ của A + 1 lệnh xoá; bé học thử và bé nhà khác không tính
  });

  it("chưa đăng nhập: không bé nào được gửi nên chỉ còn hàng xoá được tính (không đếm bé nào)", async () => {
    const { s, dc, kho } = tao();
    s.uid = null;
    await kho.luuBe(ban(BE_A)); await kho.ghiTraLoi(traLoi(U(10), BE_A));
    expect(await dc.demChuaGui(kho)).toBe(0);
  });
});

// ---------------------------------------------------------------- Vòng năm: V-F, V-G, V-H, V-I
describe("V-F: có mạng lại sau khi tải lại thì tự gửi, không cần bấm gì", () => {
  it("hàng rỗng, kho còn dòng chưa gửi của bé thuộc tài khoản: sự kiện online gửi hết và về da-dong-bo", async () => {
    const { may, s, dc, kho } = tao();
    await kho.luuBe(ban(BE_A, "Na")); await danhDauChu(kho, BE_A, "u-toi"); may.be.set(BE_A, ban(BE_A, "Na"));
    await kho.ghiTraLoi(traLoi(U(10), BE_A)); await kho.ghiTraLoi(traLoi(U(11), BE_A, "2026-12-10T01:00:02.000Z")); await kho.ghiLuotHoc(luot(U(20), BE_A));
    s.online = false;
    await dc.dongBoNgay(kho); // trang vừa nạp lại: biết kho, mất mạng nên chưa gửi
    expect(await kho.dsTraLoiChuaGui(BE_A, 10)).toHaveLength(2);
    expect(s.onlineCb, "phải nghe sự kiện online").not.toBeNull();
    s.online = true; s.onlineCb!(); await nghi();
    expect(await kho.dsTraLoiChuaGui(BE_A, 10)).toEqual([]);
    expect(await kho.dsLuotHocChuaGui(BE_A, 10)).toEqual([]);
    expect(may.goiDongBo.length).toBeGreaterThan(0);
    expect(dc.trangThai()).toMatchObject({ loai: "da-dong-bo" });
  });

  it("chưa đăng nhập thì sự kiện online không gọi máy chủ", async () => {
    const { may, s, dc, kho } = tao();
    await kho.luuBe(ban(BE_A)); await kho.ghiTraLoi(traLoi(U(10), BE_A));
    s.online = false; await dc.dongBoNgay(kho); // chưa đủ điều kiện, nhưng đã nghe online (dongBoNgay gọi batOnline)
    s.uid = null; s.online = true;
    s.onlineCb?.(); await nghi();
    expect(may.goiDongBo.length + may.luuBe.length + may.dsBe + may.xoaBe.length).toBe(0);
  });
});

describe("V-G: sửa hồ sơ bé lúc mất mạng lên máy chủ khi có mạng, không cần 'Đồng bộ ngay'", () => {
  async function chuanBiSua() {
    const t = tao();
    await t.kho.luuBe(ban(BE_A, "Cu")); await danhDauChu(t.kho, BE_A, "u-toi"); t.may.be.set(BE_A, ban(BE_A, "Cu"));
    await t.dc.dongBoNgay(t.kho);
    t.s.online = false;
    await t.kho.luuBe(ban(BE_A, "Moi")); // màn hình lưu ở máy trước
    expect((await t.dc.luuBe(ban(BE_A, "Moi"))).ok).toBe(false);
    expect(await t.kho.docCaiDat(`beCho:${BE_A}`)).toBe("1");
    t.s.online = true; t.may.luuBe.length = 0; t.may.goiDongBo.length = 0;
    return t;
  }

  it("đường nền (baoDuLieuMoi): hồ sơ mới lên máy chủ TRƯỚC dữ liệu học, rồi cờ được xoá", async () => {
    const { may, s, dc, kho } = await chuanBiSua();
    await kho.ghiTraLoi(traLoi(U(10), BE_A));
    let luuTruoc: string[] = [];
    may.loiDongBo = () => { luuTruoc = [...may.luuBe]; return undefined; };
    dc.baoDuLieuMoi(kho, BE_A); while (s.hen.length) await chayHen(s);
    expect(may.be.get(BE_A)?.bietDanh).toBe("Moi");
    expect(luuTruoc, "luuBe phải chạy trước lần dongBo đầu tiên").toEqual([BE_A]);
    expect(await kho.docCaiDat(`beCho:${BE_A}`)).toBe("");
    expect(await kho.dsTraLoiChuaGui(BE_A, 10)).toEqual([]);
  });

  it("đường đồng bộ theo bé và có mạng trở lại (không cần dữ liệu học mới): hồ sơ lên máy chủ", async () => {
    const { may, dc, kho } = await chuanBiSua();
    expect((await dc.dongBoNgay(kho, BE_A)).ok).toBe(true);
    expect(may.be.get(BE_A)?.bietDanh).toBe("Moi");
    expect(await kho.docCaiDat(`beCho:${BE_A}`)).toBe("");
  });

  it("luuBe của hồ sơ lỗi thì không gửi dữ liệu học vòng đó, cờ giữ nguyên, lần sau thử lại được", async () => {
    const { may, dc, kho } = await chuanBiSua();
    await kho.ghiTraLoi(traLoi(U(10), BE_A));
    may.loiLuuBe = () => loiMc("LOI_MAY_CHU");
    expect((await dc.dongBoNgay(kho, BE_A)).ok).toBe(false);
    expect(may.goiDongBo).toEqual([]);
    expect(await kho.docCaiDat(`beCho:${BE_A}`)).toBe("1");
    expect(await kho.dsTraLoiChuaGui(BE_A, 10)).toHaveLength(1);
    may.loiLuuBe = () => undefined;
    expect((await dc.dongBoNgay(kho, BE_A)).ok).toBe(true);
    expect(may.be.get(BE_A)?.bietDanh).toBe("Moi");
    expect(await kho.dsTraLoiChuaGui(BE_A, 10)).toEqual([]);
  });
});

describe("V-H: lệnh xoá bé xếp hàng là của tài khoản đã xoá, tài khoản khác không được gửi", () => {
  async function aXoaOffline() {
    const t = tao();
    await t.kho.luuBe(ban(BE_A, "Na")); await t.kho.luuBe(ban(BE_B, "Mit"));
    await danhDauChu(t.kho, BE_A, "u-toi"); await danhDauChu(t.kho, BE_B, "u-toi");
    t.may.be.set(BE_A, ban(BE_A, "Na")); t.may.be.set(BE_B, ban(BE_B, "Mit"));
    await t.dc.dongBoNgay(t.kho);
    t.s.online = false;
    expect((await t.dc.xoaBe(BE_B)).ok).toBe(true); await t.kho.xoaBe(BE_B);
    t.s.online = true; t.may.xoaBe.length = 0;
    return t;
  }

  it("B đăng nhập trên cùng máy và đồng bộ: không gọi xoaBe của bé A, lệnh còn trong hàng, không đếm là phần chưa gửi của B", async () => {
    const { may, s, dc, kho } = await aXoaOffline();
    expect((await kho.docCaiDat("beXoaCho"))?.split(",")).toContain(BE_B);
    s.uid = "u-khac";
    expect((await dc.dongBoNgay(kho)).ok).toBe(true);
    dc.baoDuLieuMoi(kho, BE_A); while (s.hen.length) await chayHen(s);
    expect(may.xoaBe, "B không được xoá bé của A").toEqual([]);
    expect(may.be.has(BE_B)).toBe(true);
    expect((await kho.docCaiDat("beXoaCho"))?.split(",")).toContain(BE_B);
    expect(await dc.demChuaGui(kho), "lệnh xoá của A không phải phần chưa gửi của B").toBe(0);
  });

  it("A đăng nhập lại có mạng thì lệnh xoá được gửi, bé biến mất ở máy chủ, hàng rỗng", async () => {
    const { may, s, dc, kho } = await aXoaOffline();
    s.uid = "u-khac"; await dc.dongBoNgay(kho);
    s.uid = "u-toi";
    expect(await dc.demChuaGui(kho)).toBe(1);
    expect((await dc.dongBoNgay(kho)).ok).toBe(true);
    expect(may.xoaBe).toEqual([BE_B]);
    expect(may.be.has(BE_B)).toBe(false);
    expect(may.be.has(BE_A)).toBe(true);
    expect(await kho.docCaiDat("beXoaCho")).toBe("");
    expect((await kho.dsBe()).map((b) => b.id)).toEqual([BE_A]);
  });

  it("lệnh xoá của chính tài khoản đang đăng nhập vẫn chạy khi hàng còn lệnh của người khác (không chặn cả hàng)", async () => {
    const { may, s, dc, kho } = await aXoaOffline();
    // B (u-khac) có bé riêng Y trên máy chủ và xoá nó
    const Y = U(5);
    s.uid = "u-khac";
    await kho.luuBe(ban(Y, "Y")); await danhDauChu(kho, Y, "u-khac"); may.be.set(Y, ban(Y, "Y"));
    expect((await dc.xoaBe(Y)).ok).toBe(true); await kho.xoaBe(Y);
    expect(may.xoaBe).toEqual([Y]);
    expect(may.be.has(Y)).toBe(false);
    expect(may.be.has(BE_B), "bé của A không bị đụng").toBe(true);
    expect((await kho.docCaiDat("beXoaCho"))?.split(",")).toContain(BE_B);
  });
});

describe("beCuaTaiKhoanNay: chỉ bé có chủ là tài khoản đang đăng nhập", () => {
  it("không gồm bé học thử, bé nhà khác; chưa đăng nhập thì rỗng", async () => {
    const { s, dc, kho } = tao();
    await kho.luuBe(ban(BE_A, "CuaToi")); await danhDauChu(kho, BE_A, "u-toi");
    await kho.luuBe(ban(BE_B, "HocThu"));
    await kho.luuBe(ban(BE_C, "NhaKhac")); await danhDauChu(kho, BE_C, "u-khac");
    expect((await dc.beCuaTaiKhoanNay(kho)).map((b) => b.id)).toEqual([BE_A]);
    s.uid = "u-khac";
    expect((await dc.beCuaTaiKhoanNay(kho)).map((b) => b.id)).toEqual([BE_C]);
    s.uid = null;
    expect(await dc.beCuaTaiKhoanNay(kho)).toEqual([]);
  });
});

// ---------------------------------------------------------------- Vòng sáu: bé học thử không tự lên tài khoản (C13b), V1, V2, V3 của phan-bien
describe("V1: sau tải lại chỉ còn lệnh xoá chờ của tài khoản này thì vẫn chạy", () => {
  it("hàng trong bộ nhớ trống, kho có beXoaCho: trạng thái cho-mang với 1, tự gọi xoá máy chủ, rồi da-dong-bo; lệnh của tài khoản khác không chạy", async () => {
    const { may, dc, kho } = tao(); // động cơ mới = vừa tải lại
    const X = U(81), Y = U(82);
    may.be.set(X, ban(X, "X")); may.be.set(Y, ban(Y, "Y"));
    await kho.luuCaiDat("beXoaCho", `${X},${Y}`);
    await kho.luuCaiDat(`xoaChu:${X}`, "u-toi"); await kho.luuCaiDat(`xoaChu:${Y}`, "u-khac");
    const thay: string[] = [];
    dc.nghe((t) => thay.push(t.loai === "cho-mang" ? `cho-mang:${t.conLai}` : t.loai));
    await dc.demChuaGui(kho); await nghi(); // lần đầu biết kho: đánh giá lại từ kho
    expect(thay, "phải báo còn 1 việc chờ (lệnh xoá của tài khoản này), không báo đã đồng bộ ngay").toContain("cho-mang:1");
    expect(may.xoaBe, "chỉ lệnh xoá của tài khoản này được gọi").toEqual([X]);
    expect(may.be.has(X)).toBe(false);
    expect(may.be.has(Y), "bé của tài khoản khác không bị xoá").toBe(true);
    expect(dc.trangThai()).toMatchObject({ loai: "da-dong-bo" });
    expect(await kho.docCaiDat("beXoaCho")).toBe(Y); // lệnh của người khác còn chờ
    expect(await dc.demChuaGui(kho)).toBe(0);
  });
});

describe("V2: bản sửa hồ sơ bé khi chưa đồng ý không mất và không bị bản máy chủ ghi đè", () => {
  it("bé chủ = tài khoản, chua-dong-y, luuBe sửa tên: beCho=1, không gọi mạng; khi đồng ý và đồng bộ thì bản sửa lên máy chủ và ở lại trên máy", async () => {
    const { may, s, dc, kho } = tao();
    await kho.luuBe(ban(BE_A, "Cu")); await danhDauChu(kho, BE_A, "u-toi"); may.be.set(BE_A, ban(BE_A, "Cu"));
    s.dk = "chua-dong-y";
    await dc.dongBoNgay(kho); // cho động cơ biết kho; chưa đồng ý nên không gọi mạng
    const mang = () => may.goiDongBo.length + may.luuBe.length + may.dsBe + may.xoaBe.length;
    const truoc = mang();
    await kho.luuBe(ban(BE_A, "Moi")); // màn hình lưu ở máy trước
    expect((await dc.luuBe(ban(BE_A, "Moi"))).ok).toBe(true);
    expect(await kho.docCaiDat(`beCho:${BE_A}`), "bản sửa phải còn cờ chờ gửi").toBe("1");
    expect(mang(), "chưa đồng ý: không gọi mạng").toBe(truoc);
    s.dk = "san-sang";
    expect((await dc.dongBoNgay(kho)).ok).toBe(true);
    expect(may.luuBe).toContain(BE_A);
    expect(may.be.get(BE_A)?.bietDanh, "bản sửa lên máy chủ").toBe("Moi");
    expect((await kho.dsBe()).find((b) => b.id === BE_A)?.bietDanh, "bản máy chủ không ghi đè bản sửa").toBe("Moi");
    expect(await kho.docCaiDat(`beCho:${BE_A}`)).toBe("");
  });
});

describe("V3: luuBe chỉ cho bé MỚI tạo nhận chủ", () => {
  const khoiTao = async (dk: DieuKien = "san-sang") => {
    const t = tao();
    await t.dc.dongBoNgay(t.kho); // biết kho
    t.s.dk = dk;
    return t;
  };
  it("bé học thử có sẵn, moi=false (bật loa, đổi tên): không chủ, không beCho, không gọi mạng", async () => {
    const t = tao();
    await t.kho.luuBe(ban(BE_A, "Thu"));
    await t.dc.dongBoNgay(t.kho);
    const mang = () => t.may.goiDongBo.length + t.may.luuBe.length + t.may.dsBe + t.may.xoaBe.length;
    const truoc = mang();
    await t.kho.luuBe({ ...ban(BE_A, "Thu"), amThanh: false });
    expect((await t.dc.luuBe({ ...ban(BE_A, "Thu"), amThanh: false })).ok).toBe(true);
    expect(await t.kho.docCaiDat(`beChu:${BE_A}`) ?? "").toBe("");
    expect(await t.kho.docCaiDat(`beCho:${BE_A}`) ?? "").toBe("");
    expect(mang()).toBe(truoc);
  });
  it("moi=true khi san-sang: nhận chủ, beCho được gỡ sau khi lên máy chủ", async () => {
    const t = await khoiTao("san-sang");
    await t.kho.luuBe(ban(BE_B, "Moi"));
    expect((await t.dc.luuBe(ban(BE_B, "Moi"), true)).ok).toBe(true);
    expect(await t.kho.docCaiDat(`beChu:${BE_B}`)).toBe("u-toi");
    expect(t.may.luuBe).toContain(BE_B);
    expect(await t.kho.docCaiDat(`beCho:${BE_B}`)).toBe("");
  });
  it("moi=true khi chua-ro: nhận chủ và beCho, chưa gọi mạng", async () => {
    const t = await khoiTao("chua-ro");
    await t.kho.luuBe(ban(BE_B, "Moi"));
    await t.dc.luuBe(ban(BE_B, "Moi"), true);
    expect(await t.kho.docCaiDat(`beChu:${BE_B}`)).toBe("u-toi");
    expect(await t.kho.docCaiDat(`beCho:${BE_B}`)).toBe("1");
    expect(t.may.luuBe).toEqual([]);
  });
  it("moi=true mà điều kiện chưa trả lời (mất mạng, đang thử lại): chủ và beCho đã được ghi, tải lại trang lúc này không biến bé thành bé học thử", async () => {
    const t = await khoiTao("san-sang");
    let traLoiDk = (_: DieuKien) => {};
    (t.s as { dk: unknown }).dk = new Promise<DieuKien>((r) => { traLoiDk = r; });
    await t.kho.luuBe(ban(BE_B, "Moi"));
    const viec = t.dc.luuBe(ban(BE_B, "Moi"), true);
    await nghi();
    expect(await t.kho.docCaiDat(`beChu:${BE_B}`)).toBe("u-toi");
    expect(await t.kho.docCaiDat(`beCho:${BE_B}`)).toBe("1");
    expect(t.may.luuBe, "chưa rõ điều kiện thì chưa gửi gì").not.toContain(BE_B);
    traLoiDk("chua-dong-y"); await viec;
    expect(await t.kho.docCaiDat(`beChu:${BE_B}`) ?? "", "hỏi ra là chưa đồng ý thì rút lại").toBe("");
    expect(await t.kho.docCaiDat(`beCho:${BE_B}`) ?? "").toBe("");
    expect(t.may.luuBe).not.toContain(BE_B);
  });
  it("moi=true khi chua-dong-y: vẫn là bé học thử, không chủ, không beCho, không mạng", async () => {
    const t = await khoiTao("chua-dong-y");
    await t.kho.luuBe(ban(BE_B, "Moi"));
    await t.dc.luuBe(ban(BE_B, "Moi"), true);
    expect(await t.kho.docCaiDat(`beChu:${BE_B}`) ?? "").toBe("");
    expect(await t.kho.docCaiDat(`beCho:${BE_B}`) ?? "").toBe("");
    expect(t.may.luuBe).toEqual([]);
  });
});

// ---------------------------------------------------------------- Vòng bảy: bé trong hàng không còn được gửi thì không làm kẹt "cho-mang"
describe("bé đang trong hàng đợi mà không còn được gửi (đổi tài khoản)", () => {
  const chuanBi = async () => {
    const t = tao();
    await beMoiCuaToi(t.kho, ban(BE_A, "Na")); await t.kho.ghiTraLoi(traLoi(U(10), BE_A));
    t.s.online = false;
    await t.dc.dongBoNgay(t.kho); // mất mạng: bé A vào hàng với phần chờ
    t.dc.baoDuLieuMoi(t.kho, BE_A); await chayHen(t.s);
    expect(t.dc.trangThai()).toMatchObject({ loai: "cho-mang" });
    return t;
  };
  it("có mạng lại sau khi đổi tài khoản: không gửi bé đó và trạng thái về da-dong-bo, không kẹt cho-mang", async () => {
    const t = await chuanBi();
    t.s.uid = "u-khac"; t.s.online = true;
    t.s.onlineCb!(); await nghi();
    while (t.s.hen.length) await chayHen(t.s);
    expect(t.may.goiDongBo).toEqual([]);
    expect(t.dc.trangThai()).toMatchObject({ loai: "da-dong-bo" });
  });
});

// ---------------------------------------------------------------- Vòng tám: bảng "loại bé × thao tác"
// Ba loại bé trên cùng một máy: A = của tài khoản đang đăng nhập, T = học thử (chưa có chủ), K = của tài khoản khác.
describe("bảng loại bé × thao tác", () => {
  const A = BE_A, T = BE_B, K = BE_C;
  const dung = async () => {
    const t = tao();
    for (const [id, ten] of [[A, "CuaToi"], [T, "HocThu"], [K, "NhaKhac"]] as const) {
      await t.kho.luuBe(ban(id, ten));
      await t.kho.ghiTraLoi(traLoi(U(100 + Number(id.slice(-1))), id)); await t.kho.ghiLuotHoc(luot(U(200 + Number(id.slice(-1))), id));
    }
    await danhDauChu(t.kho, A, "u-toi"); await danhDauChu(t.kho, K, "u-khac");
    t.may.be.set(A, ban(A, "CuaToi"));
    return t;
  };
  const daGuiBe = (t: ReturnType<typeof tao>) => [...new Set([...t.may.goiDongBo.map((g) => g.beId), ...t.may.luuBe])].sort();
  const conDong = async (kho: KhoDuLieu, id: string) => (await kho.dsTraLoi(id)).length + (await kho.dsLuotHoc(id)).length;

  it("tự gửi (baoDuLieuMoi, dongBoNgay có và không có beId, có mạng lại): chỉ bé của tài khoản", async () => {
    const t = await dung();
    for (const id of [A, T, K]) t.dc.baoDuLieuMoi(t.kho, id);
    while (t.s.hen.length) await chayHen(t.s);
    for (const id of [undefined, A, T, K]) await t.dc.dongBoNgay(t.kho, id);
    t.s.onlineCb?.(); await nghi();
    expect(daGuiBe(t)).toEqual([A]);
    for (const id of [T, K]) expect((await t.kho.dsTraLoiChuaGui(id, 10)).length, "còn nguyên chưa gửi").toBe(1);
  });
  it("chuyenTienDoThu: gửi bé của tài khoản và bé học thử, không gửi bé nhà khác", async () => {
    const t = await dung();
    expect((await t.dc.chuyenTienDoThu(t.kho)).ok).toBe(true);
    expect(daGuiBe(t)).toEqual([A, T].sort());
    expect(await t.kho.docCaiDat(`beChu:${K}`)).toBe("u-khac");
  });
  it("demChuaGui: chỉ đếm bé của tài khoản", async () => {
    const t = await dung(); t.s.online = false;
    expect(await t.dc.demChuaGui(t.kho), "1 câu + 1 lượt của bé A").toBe(2);
  });
  it("đăng xuất và xoá / xoá gia đình: giữ đúng bé của tài khoản khác cùng dữ liệu chưa gửi; bé của tài khoản và học thử bị xoá", async () => {
    const t = await dung();
    const giu = (await t.dc.beCuaTaiKhoanKhac(t.kho)).map((b) => b.id); // đúng cách TaiKhoan.tsx chọn giuBe
    expect(giu).toEqual([K]);
    await t.kho.xoaTatCa(giu);
    expect((await t.kho.dsBe()).map((b) => b.id)).toEqual([K]);
    expect(await conDong(t.kho, K)).toBe(2);
    expect(await conDong(t.kho, A) + await conDong(t.kho, T)).toBe(0);
    expect(await t.kho.docCaiDat(`beChu:${K}`)).toBe("u-khac");
    // Chủ của bé quay lại: gửi đủ
    t.s.uid = "u-khac"; t.may.be.clear(); t.may.be.set(K, ban(K, "NhaKhac")); // máy chủ thật chỉ trả bé của người đang đăng nhập
    expect((await t.dc.dongBoNgay(t.kho)).ok).toBe(true);
    expect(daGuiBe(t)).toEqual([K]);
    expect(await t.kho.dsTraLoiChuaGui(K, 10)).toEqual([]);
  });
  it("không biết mình là ai (phiên mất): mọi bé đã có chủ được giữ, chỉ bé học thử không được giữ", async () => {
    const t = await dung(); t.s.uid = null;
    expect((await t.dc.beCuaTaiKhoanKhac(t.kho)).map((b) => b.id).sort()).toEqual([A, K].sort());
  });
});

// ---------------------------------------------------------------- Vòng mười: yêu cầu đến giữa lúc một lượt đang thoát sớm vì mất mạng không được bỏ rơi
describe("yêu cầu chạy lại đến khi lượt đang dở sắp thoát sớm vì mất mạng", () => {
  /** Bé A có 1 câu chưa gửi, đang mất mạng, đã hẹn gửi. `giuaChung` chạy đúng lúc lượt đó đang đếm phần chờ (sau khi đã thấy mất mạng). */
  const chay = async (giuaChung: (t: ReturnType<typeof tao>) => void | Promise<void>) => {
    const t = tao();
    await beMoiCuaToi(t.kho, ban(BE_A, "Na")); await t.kho.ghiTraLoi(traLoi(U(10), BE_A));
    t.s.online = false;
    t.dc.baoDuLieuMoi(t.kho, BE_A);
    const goc = t.kho.dsTraLoiChuaGui.bind(t.kho);
    let daChen = false;
    t.kho.dsTraLoiChuaGui = async (id, n) => {
      const kq = await goc(id, n);
      if (!daChen) { daChen = true; await giuaChung(t); }
      return kq;
    };
    await chayHen(t.s);
    expect(daChen, "đã chen được vào giữa lượt").toBe(true);
    while (t.s.hen.length) await chayHen(t.s); // không có sự kiện hay dữ liệu mới nào khác
    return t;
  };
  it("sự kiện 'có mạng' đến giữa chừng: vẫn chạy lại và gửi", async () => {
    const t = await chay((t) => { t.s.online = true; t.s.onlineCb!(); });
    expect(t.may.goiDongBo.flatMap((g) => g.traLoi.map((x) => x.id))).toEqual([U(10)]);
    expect(await t.kho.dsTraLoiChuaGui(BE_A, 10)).toEqual([]);
    expect(t.dc.trangThai()).toMatchObject({ loai: "da-dong-bo" });
  });
  it("baoDuLieuMoi đến giữa chừng (mạng vừa có lại, không có sự kiện online): vẫn chạy lại và gửi cả câu mới", async () => {
    const t = await chay(async (t) => { t.s.online = true; await t.kho.ghiTraLoi(traLoi(U(11), BE_A, "2026-12-10T01:00:05.000Z")); t.dc.baoDuLieuMoi(t.kho, BE_A); });
    expect(t.may.goiDongBo.flatMap((g) => g.traLoi.map((x) => x.id)).sort()).toEqual([U(10), U(11)]);
    expect(t.dc.trangThai()).toMatchObject({ loai: "da-dong-bo" });
  });
});
