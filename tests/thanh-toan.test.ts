import { createHmac } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  cheSoTaiKhoan, crc16, docTaiKhoanNhan, docThongBao, docThongBaoSePay, hanGoiMoi, KHONG_CO_MA_DON, kiemChuKy, kiemChuKySePay, noiDungChuyen, quyetDinhThongBao, soSanhHang, taoVietQR, thongDiepKy, timMaDon, tinhChuKy,
  type DauVaoQuyetDinh, type DonXet, type ThongBaoTho,
} from "../supabase/functions/_shared/cong-thanh-toan";

/**
 * Chặng 6, phần logic thuần của cổng thanh toán (C14, C15): chữ ký, hình dạng thông báo, quyết định mở gói.
 * Đáp án chữ ký tính bằng node:crypto, độc lập với WebCrypto của code chính.
 * Quy tắc "không mở gói sai" được thử bằng cách duyệt MỌI tổ hợp đầu vào so với một phép thử viết riêng ở đây.
 */

const KHOA = "khoa-thu-nghiem";
const hmac = (khoa: string, m: string) => createHmac("sha256", khoa).update(m).digest("hex");
const TB: Omit<ThongBaoTho, "chuKy"> = { maGiaoDich: "GD-0001", maDon: "KV-0123456789", soTien: 69000 };
const ky = (tb = TB, khoa = KHOA): ThongBaoTho => ({ ...tb, chuKy: hmac(khoa, `${tb.maGiaoDich}|${tb.maDon}|${tb.soTien}`) });

describe("chữ ký HMAC-SHA256", () => {
  it("đúng với đáp án cố định tính sẵn bằng node (chuỗi ký `maGiaoDich|maDon|soTien`)", async () => {
    expect(await tinhChuKy(KHOA, TB)).toBe("b63eabd31f5fb07f42d510b0520fe5c8addaea7c84ffc798e20e5c44843c7af3");
    expect(await tinhChuKy("Jefe", { maGiaoDich: "GD1", maDon: "KV-ABCDEF0123", soTien: 590000 })).toBe("92e646b2017cfb32527d272ee9a45cde5e2a1ec4206adffcb3eb2bae6b0a4848");
  });

  it("khớp node:crypto với nhiều khoá và nhiều thông báo", async () => {
    for (const khoa of ["a", "khoá có dấu tiếng Việt ắ ề", "x".repeat(200), "k|e|y"])
      for (const tb of [TB, { ...TB, soTien: 0 }, { ...TB, maGiaoDich: "A.b:c_d-9" }, { ...TB, soTien: 9_007_199_254_740_991 }])
        expect(await tinhChuKy(khoa, tb)).toBe(hmac(khoa, `${tb.maGiaoDich}|${tb.maDon}|${tb.soTien}`));
  });

  it("thongDiepKy đúng định dạng, không thêm khoảng trắng", () => {
    expect(thongDiepKy(TB)).toBe("GD-0001|KV-0123456789|69000");
  });

  it("chữ ký đúng thì qua", async () => {
    expect(await kiemChuKy(KHOA, ky())).toBe(true);
  });

  it("đổi bất kỳ trường nào (mã giao dịch, mã đơn, số tiền) thì chữ ký cũ không còn đúng", async () => {
    const goc = ky();
    for (const doi of [{ maGiaoDich: "GD-0002" }, { maDon: "KV-0123456788" }, { soTien: 69001 }, { soTien: 1 }, { soTien: 690000 }])
      expect(await kiemChuKy(KHOA, { ...goc, ...doi }), JSON.stringify(doi)).toBe(false);
  });

  it("khoá khác thì sai", async () => {
    expect(await kiemChuKy("khoa-khac", ky())).toBe(false);
    expect(await kiemChuKy(KHOA, ky(TB, "khoa-khac"))).toBe(false);
  });

  it("chưa cấu hình khoá (rỗng, undefined, null) thì KHÔNG BAO GIỜ chấp nhận, kể cả chữ ký tính bằng khoá rỗng", async () => {
    const kyRong = { ...TB, chuKy: hmac("", thongDiepKy(TB)) };
    for (const khoa of ["", undefined, null]) {
      expect(await kiemChuKy(khoa, ky()), String(khoa)).toBe(false);
      expect(await kiemChuKy(khoa, kyRong), `khoá rỗng ${String(khoa)}`).toBe(false);
    }
  });

  it("chữ ký sai hình dạng: rỗng, ngắn, thiếu một ký tự, thừa một ký tự, không phải hex, sai kiểu", async () => {
    const dung = ky().chuKy;
    const ca: unknown[] = ["", "0", dung.slice(1), dung.slice(0, 63), `${dung}0`, dung.replace(/./, "g"), ` ${dung}`, `${dung}\n`, null, undefined, 123, {}, [dung]];
    for (const x of ca) expect(await kiemChuKy(KHOA, { ...TB, chuKy: x as string }), JSON.stringify(x)).toBe(false);
  });

  it("chữ ký toàn số 0 hay lặp không qua", async () => {
    for (const x of ["0".repeat(64), "f".repeat(64), "a".repeat(64)]) expect(await kiemChuKy(KHOA, { ...TB, chuKy: x })).toBe(false);
  });

  it("soSanhHang: khác độ dài hoặc khác một ký tự ở bất kỳ vị trí nào đều sai", () => {
    expect(soSanhHang("abc", "abc")).toBe(true);
    expect(soSanhHang("abc", "abcd")).toBe(false);
    expect(soSanhHang("", "a")).toBe(false);
    const s = "0123456789abcdef";
    for (let i = 0; i < s.length; i++) expect(soSanhHang(s, s.slice(0, i) + "x" + s.slice(i + 1)), `vị trí ${i}`).toBe(false);
  });
});

describe("đọc hình dạng thông báo từ cổng (docThongBao)", () => {
  const dung = ky();
  it("thông báo đúng được đọc nguyên vẹn, trường thừa bị bỏ", () => {
    expect(docThongBao(dung)).toEqual(dung);
    expect(docThongBao({ ...dung, soTienGoc: 1, ghiChu: "x" })).toEqual(dung);
  });

  it("không phải đối tượng thì bị từ chối", () => {
    for (const x of [null, undefined, 5, "chuoi", true, []]) expect(docThongBao(x), JSON.stringify(x)).toBeNull();
  });

  it("thiếu từng trường thì bị từ chối", () => {
    for (const k of ["maGiaoDich", "maDon", "soTien", "chuKy"] as const) {
      const { [k]: _bo, ...con } = dung;
      expect(docThongBao(con), k).toBeNull();
    }
  });

  it("số tiền phải là số nguyên không âm, kiểu số: không nhận chuỗi, số lẻ, âm, vô hạn, quá lớn", () => {
    for (const x of ["69000", "69 000", 69000.5, 0.1, -1, -69000, NaN, Infinity, -Infinity, 2 ** 60, 9_007_199_254_740_992, null, undefined, true, [69000], { v: 1 }])
      expect(docThongBao({ ...dung, soTien: x }), String(x)).toBeNull();
    for (const x of [0, 1, 69000, 590000]) expect(docThongBao({ ...dung, soTien: x }), String(x)).not.toBeNull();
  });

  it("mã đơn phải đúng dạng KV- cộng 10 ký tự hex HOA, không thừa không thiếu", () => {
    for (const x of ["", "KV-", "kv-0123456789", "KV-012345678", "KV-01234567890", "KV-012345678g", "KV-012345678a", "KV-0123456789\n", " KV-0123456789", "KV-0123456789 ", "XX-0123456789", "KV_0123456789", 5, null])
      expect(docThongBao({ ...dung, maDon: x }), JSON.stringify(x)).toBeNull();
    expect(docThongBao({ ...dung, maDon: "KV-ABCDEF0123" })).not.toBeNull();
  });

  it("mã giao dịch: 1 đến 64 ký tự chữ số . _ : -, KHÔNG có dấu | (chặn ghép trường lừa chữ ký), khoảng trắng, xuống dòng", () => {
    for (const x of ["", "a".repeat(65), "GD|1", "a|b", "GD 1", "GD\n1", "GD-1\n", "GĐ-1", "../x", "a;b", "'; drop table", 7, null])
      expect(docThongBao({ ...dung, maGiaoDich: x }), JSON.stringify(x)).toBeNull();
    for (const x of ["a", "a".repeat(64), "GD-1", "A.b:c_d-9"]) expect(docThongBao({ ...dung, maGiaoDich: x }), x).not.toBeNull();
  });

  it("chữ ký quá dài bị từ chối ngay (không tính HMAC vô ích), sai kiểu bị từ chối", () => {
    expect(docThongBao({ ...dung, chuKy: "a".repeat(129) })).toBeNull();
    expect(docThongBao({ ...dung, chuKy: 5 })).toBeNull();
    expect(docThongBao({ ...dung, chuKy: null })).toBeNull();
  });

  it("tấn công ghép trường: cùng chuỗi ký `a|b|c|n` nhưng cắt khác chỗ không lọt qua đường đọc rồi kiểm", async () => {
    // Kẻ gửi có một chữ ký hợp lệ của (GD-1, KV-0123456789, 69000) và muốn dùng lại cho cách cắt khác.
    const hopLe = ky({ maGiaoDich: "GD-1", maDon: "KV-0123456789", soTien: 69000 });
    const giaMao = [{ ...hopLe, maGiaoDich: "GD-1|KV-0123456789", maDon: "KV-0123456789", soTien: 69000 }];
    for (const g of giaMao) {
      const doc = docThongBao(g);
      const qua = doc ? await kiemChuKy(KHOA, doc) : false;
      expect(qua).toBe(false);
    }
  });
});

/** Phép thử độc lập: chỉ mở gói khi MỌI điều kiện cùng đúng */
function nenMoGoi(v: DauVaoQuyetDinh): boolean {
  if (!v.chuKyDung || v.daCoGiaoDich || !v.don) return false;
  // Đổi 24/12/2026: het-han chỉ là hiển thị, tiền đúng số tới trong 30 phút sau hạn vẫn mở gói (ngân hàng báo chậm)
  if (v.don.trangThai !== "cho-tra" && v.don.trangThai !== "het-han") return false;
  if (v.soTienNhan !== v.don.soTien) return false;
  return v.bayGio.getTime() <= new Date(v.don.hetHanThanhToanLuc).getTime() + 1_800_000;
}

describe("quyết định thông báo (quyetDinhThongBao)", () => {
  const bay = new Date("2026-12-22T10:00:00.000Z");
  const han = new Date(bay.getTime() + 60_000);
  const don = (o: Partial<DonXet> = {}): DonXet => ({ trangThai: "cho-tra", soTien: 69000, hetHanThanhToanLuc: han.toISOString(), ...o });
  const vao = (o: Partial<DauVaoQuyetDinh> = {}): DauVaoQuyetDinh => ({ chuKyDung: true, daCoGiaoDich: false, don: don(), soTienNhan: 69000, bayGio: bay, ...o });

  it("đúng chữ ký, đúng tiền, còn hạn, đơn đang chờ: mở gói", () => {
    expect(quyetDinhThongBao(vao())).toMatchObject({ ketQua: "da-mo-goi", moGoi: true });
  });

  it("sai chữ ký: sai-chu-ky, không mở gói, dù mọi thứ khác đúng (kể cả lúc trùng mã giao dịch hoặc không thấy đơn)", () => {
    for (const o of [{}, { daCoGiaoDich: true }, { don: null }, { soTienNhan: 1 }]) {
      const kq = quyetDinhThongBao(vao({ chuKyDung: false, ...o }));
      expect(kq.ketQua, JSON.stringify(o)).toBe("sai-chu-ky");
      expect(kq.moGoi).toBe(false);
    }
  });

  it("sai số tiền (thiếu, thừa, bằng 0, lệch 1 đồng, gấp đôi): chờ kiểm tra, không mở gói, có lý do", () => {
    for (const t of [0, 1, 68999, 69001, 138000, 59000, 590000]) {
      const kq = quyetDinhThongBao(vao({ soTienNhan: t }));
      expect(kq, String(t)).toMatchObject({ ketQua: "cho-kiem-tra", moGoi: false });
      expect(kq.lyDo, String(t)).toMatch(/\S/);
    }
  });

  it("gửi lặp (mã giao dịch đã xử lý): trung-lap, kể cả khi đơn đã thành da-tra sau lần đầu (không bị tính là khoản thứ hai)", () => {
    expect(quyetDinhThongBao(vao({ daCoGiaoDich: true }))).toMatchObject({ ketQua: "trung-lap", moGoi: false });
    expect(quyetDinhThongBao(vao({ daCoGiaoDich: true, don: don({ trangThai: "da-tra" }) }))).toMatchObject({ ketQua: "trung-lap", moGoi: false });
    expect(quyetDinhThongBao(vao({ daCoGiaoDich: true, soTienNhan: 1 }))).toMatchObject({ ketQua: "trung-lap", moGoi: false });
  });

  it("đến trễ: trong 30 phút sau hạn còn kịp, quá một mili giây là trễ", () => {
    const sauMotMs = new Date(han.getTime() + 1_800_001);
    expect(quyetDinhThongBao(vao({ bayGio: han }))).toMatchObject({ moGoi: true });
    expect(quyetDinhThongBao(vao({ bayGio: new Date(han.getTime() + 1_800_000) }))).toMatchObject({ ketQua: "da-mo-goi", moGoi: true });
    expect(quyetDinhThongBao(vao({ bayGio: sauMotMs }))).toMatchObject({ ketQua: "cho-kiem-tra", moGoi: false });
    expect(quyetDinhThongBao(vao({ bayGio: new Date(han.getTime() + 3_600_000) })).lyDo).toMatch(/\S/);
  });

  it("đơn đã đánh dấu het-han: tiền tới trong khoảng chờ thêm thì mở gói, quá thì không", () => {
    expect(quyetDinhThongBao(vao({ don: don({ trangThai: "het-han" }), bayGio: new Date(han.getTime() + 60_000) }))).toMatchObject({ ketQua: "da-mo-goi", moGoi: true });
    expect(quyetDinhThongBao(vao({ don: don({ trangThai: "het-han" }), bayGio: new Date(han.getTime() + 3_600_000) }))).toMatchObject({ ketQua: "cho-kiem-tra", moGoi: false });
  });

  it("hạn không đọc được (chuỗi rác) thì không bao giờ mở gói", () => {
    for (const h of ["", "khong-phai-ngay", "2026-13-45"]) expect(quyetDinhThongBao(vao({ don: don({ hetHanThanhToanLuc: h }) })), h).toMatchObject({ moGoi: false });
  });

  it("không thấy mã đơn: chờ kiểm tra, không mở gói", () => {
    expect(quyetDinhThongBao(vao({ don: null }))).toMatchObject({ ketQua: "cho-kiem-tra", moGoi: false });
  });

  it("đơn đã trả hoặc đang chờ kiểm tra mà nhận thêm một khoản (mã giao dịch mới): chờ kiểm tra, KHÔNG mở thêm gói", () => {
    for (const t of ["da-tra", "cho-kiem-tra"] as const)
      expect(quyetDinhThongBao(vao({ don: don({ trangThai: t }) })), t).toMatchObject({ ketQua: "cho-kiem-tra", moGoi: false });
  });

  it("thử mọi tổ hợp: moGoi đúng khi và chỉ khi mọi điều kiện đúng; moGoi khớp ketQua; sai-chu-ky và trung-lap đúng chỗ", () => {
    const trangThai: DonXet["trangThai"][] = ["cho-tra", "da-tra", "het-han", "cho-kiem-tra"];
    const gio = [-3_600_000, -1, 0, 1, 1_800_000, 1_800_001, 3_600_000].map((d) => new Date(han.getTime() + d));
    let dem = 0, moDuoc = 0;
    for (const chuKyDung of [true, false]) for (const daCoGiaoDich of [true, false])
      for (const d of [null, ...trangThai.flatMap((t) => [Date.UTC(2026, 11, 22, 10, 1), Date.UTC(2026, 11, 22, 9, 0)].map((h) => don({ trangThai: t, hetHanThanhToanLuc: new Date(h).toISOString() })))])
        for (const soTienNhan of [0, 68999, 69000, 69001, 138000]) for (const bayGio of gio) {
          const v: DauVaoQuyetDinh = { chuKyDung, daCoGiaoDich, don: d, soTienNhan, bayGio };
          const kq = quyetDinhThongBao(v), nhan = JSON.stringify({ ...v, bayGio: bayGio.toISOString() });
          dem++;
          expect(kq.moGoi, nhan).toBe(nenMoGoi(v));
          expect(kq.moGoi, nhan).toBe(kq.ketQua === "da-mo-goi");
          if (!chuKyDung) expect(kq.ketQua, nhan).toBe("sai-chu-ky");
          else if (daCoGiaoDich) expect(kq.ketQua, nhan).toBe("trung-lap");
          else expect(["da-mo-goi", "cho-kiem-tra"], nhan).toContain(kq.ketQua);
          if (kq.ketQua === "cho-kiem-tra") expect(kq.lyDo, nhan).toMatch(/\S/);
          if (kq.moGoi) moDuoc++;
        }
      expect(dem).toBeGreaterThan(800);
      expect(moDuoc).toBeGreaterThan(0); // phép thử không được rỗng: có tổ hợp thật sự mở gói
  });

  it("dùng cả Date lẫn chuỗi ISO cho hạn đơn đều cho cùng kết quả", () => {
    const a = quyetDinhThongBao(vao({ don: don({ hetHanThanhToanLuc: han }) }));
    const b = quyetDinhThongBao(vao({ don: don({ hetHanThanhToanLuc: han.toISOString() }) }));
    expect(a).toEqual(b);
  });
});

describe("quy trình đầy đủ như Edge thong-bao-thanh-toan: đọc, kiểm chữ ký, quyết định", () => {
  const bay = new Date("2026-12-22T10:00:00.000Z");
  const donCho = (o: Partial<DonXet> = {}): DonXet => ({ trangThai: "cho-tra", soTien: 69000, hetHanThanhToanLuc: new Date(bay.getTime() + 600_000).toISOString(), ...o });
  /** Bộ nhớ nhỏ làm đúng nhiệm vụ của giao_dich và don_hang để thử lặp, trễ */
  function may(don: DonXet | null, ...kh: [(string | undefined | null)?]) {
    const khoa = kh.length ? kh[0] : KHOA; // truyền undefined hay null là cố ý không có khoá
    const daXuLy = new Set<string>();
    let soGoiMo = 0;
    return {
      soGoiMo: () => soGoiMo,
      async nhan(du: unknown, bayGio = bay) {
        if (!khoa) return "loi-may-chu";
        const tb = docThongBao(du);
        if (!tb) return "du-lieu-sai";
        if (!(await kiemChuKy(khoa, tb))) return "sai-chu-ky";
        const kq = quyetDinhThongBao({ chuKyDung: true, daCoGiaoDich: daXuLy.has(tb.maGiaoDich), don: don && tb.maDon === "KV-0123456789" ? don : null, soTienNhan: tb.soTien, bayGio });
        if (kq.ketQua !== "trung-lap") daXuLy.add(tb.maGiaoDich);
        if (kq.moGoi) { soGoiMo++; if (don) don.trangThai = "da-tra"; }
        else if (kq.ketQua === "cho-kiem-tra" && don && (don.trangThai === "cho-tra" || don.trangThai === "het-han")) don.trangThai = "cho-kiem-tra";
        return kq.ketQua;
      },
    };
  }

  it("gửi lặp 5 lần cùng một thông báo đúng: mở gói đúng một lần, bốn lần sau là trung-lap", async () => {
    const m = may(donCho());
    const kq = [];
    for (let i = 0; i < 5; i++) kq.push(await m.nhan(ky()));
    expect(kq).toEqual(["da-mo-goi", "trung-lap", "trung-lap", "trung-lap", "trung-lap"]);
    expect(m.soGoiMo()).toBe(1);
  });

  it("hai mã giao dịch khác nhau cho cùng một đơn: chỉ lần đầu mở gói, lần hai chờ kiểm tra", async () => {
    const m = may(donCho());
    expect(await m.nhan(ky())).toBe("da-mo-goi");
    expect(await m.nhan(ky({ ...TB, maGiaoDich: "GD-0002" }))).toBe("cho-kiem-tra");
    expect(m.soGoiMo()).toBe(1);
  });

  it("sai chữ ký: không mở gói, không ghi nhận giao dịch (gửi lại bản đúng sau đó vẫn mở được)", async () => {
    const m = may(donCho());
    expect(await m.nhan({ ...ky(), chuKy: "0".repeat(64) })).toBe("sai-chu-ky");
    expect(await m.nhan(ky(TB, "khoa-khac"))).toBe("sai-chu-ky");
    expect(m.soGoiMo()).toBe(0);
    expect(await m.nhan(ky())).toBe("da-mo-goi");
  });

  it("sai số tiền có chữ ký đúng (cổng ký đúng khoản nhận thật): chờ kiểm tra; sửa số tiền mà giữ chữ ký cũ: sai chữ ký", async () => {
    const m = may(donCho());
    expect(await m.nhan(ky({ ...TB, soTien: 60000 }))).toBe("cho-kiem-tra");
    const baoDoi = { ...ky({ ...TB, maGiaoDich: "GD-0009", soTien: 1 }), soTien: 69000 };
    expect(await m.nhan(baoDoi)).toBe("sai-chu-ky");
    expect(m.soGoiMo()).toBe(0);
  });

  it("đến quá trễ (hơn 30 phút sau hạn) có chữ ký đúng: chờ kiểm tra, không mở gói", async () => {
    const m = may(donCho());
    expect(await m.nhan(ky(), new Date(bay.getTime() + 600_000 + 1_801_000))).toBe("cho-kiem-tra");
    expect(m.soGoiMo()).toBe(0);
  });

  it("chưa cấu hình khoá bí mật: lỗi máy chủ, không bao giờ mở gói", async () => {
    for (const khoa of [undefined, null, ""]) {
      const m = may(donCho(), khoa);
      expect(await m.nhan(ky())).toBe("loi-may-chu");
      expect(await m.nhan(ky(TB, ""))).toBe("loi-may-chu");
      expect(m.soGoiMo()).toBe(0);
    }
  });

  it("đơn không tồn tại: chờ kiểm tra, không mở gói", async () => {
    const m = may(null);
    expect(await m.nhan(ky())).toBe("cho-kiem-tra");
    expect(m.soGoiMo()).toBe(0);
  });

  it("thân yêu cầu hỏng: du-lieu-sai trước khi tính chữ ký", async () => {
    const m = may(donCho());
    for (const x of [null, "x", { ...ky(), soTien: "69000" }, { ...ky(), maDon: "kv-0123456789" }]) expect(await m.nhan(x)).toBe("du-lieu-sai");
    expect(m.soGoiMo()).toBe(0);
  });
});

describe("hạn gói mới (hanGoiMoi): không tự gia hạn, cộng dồn đúng", () => {
  const bay = new Date("2026-12-22T10:00:00.000Z");
  const ngay = (d: number) => d * 86_400_000;
  it("chưa có gói: bây giờ cộng số ngày", () => {
    expect(hanGoiMoi(null, bay, 30).getTime()).toBe(bay.getTime() + ngay(30));
    expect(hanGoiMoi(null, bay, 365).getTime()).toBe(bay.getTime() + ngay(365));
  });
  it("gói còn hạn: cộng từ hạn cũ, không mất ngày đã trả", () => {
    const cu = new Date(bay.getTime() + ngay(10));
    expect(hanGoiMoi(cu, bay, 30).getTime()).toBe(cu.getTime() + ngay(30));
  });
  it("gói đã hết hoặc vừa hết đúng lúc: tính từ bây giờ, không tính cả thời gian đã hết", () => {
    expect(hanGoiMoi(new Date(bay.getTime() - ngay(10)), bay, 30).getTime()).toBe(bay.getTime() + ngay(30));
    expect(hanGoiMoi(new Date(bay.getTime()), bay, 30).getTime()).toBe(bay.getTime() + ngay(30));
  });
});

describe("thông báo có tiền từ SePay", () => {
  const than = JSON.stringify({ id: 92704, transferType: "in", transferAmount: 69000, code: null, content: "MBVCB.123.KV0123456789 chuyen tien" });
  const GIO = 1_798_000_000, gui = (t: string, g: number, k = KHOA) => `sha256=${hmac(k, `${g}.${t}`)}`;
  const kiem = (chuKy: string | null, gio: string | null = String(GIO), t = than, khoa: string | undefined = KHOA, lech = 0) => kiemChuKySePay(khoa, chuKy, gio, t, (GIO + lech) * 1000);
  it("nhận chữ ký đúng; từ chối khi sai khoá, thân bị sửa, thiếu tiêu đề, chưa có khoá, quá một ngày", async () => {
    const dung = gui(than, GIO);
    expect(await kiem(dung)).toBe(true);
    expect(await kiem(dung, String(GIO), than, KHOA, 86_400)).toBe(true);
    expect(await kiem(dung, String(GIO), than, KHOA, 86_401)).toBe(false);
    expect(await kiem(dung, String(GIO), than, KHOA, -86_401)).toBe(false);
    expect(await kiem(gui(than, GIO, "khac"))).toBe(false);
    expect(await kiem(dung, String(GIO), than.replace("69000", "690000"))).toBe(false);
    expect(await kiem(dung, String(GIO + 1))).toBe(false);
    for (const x of [null, "", "sha256=", dung.slice(7), "sha256=" + "0".repeat(64)]) expect(await kiem(x), String(x)).toBe(false);
    for (const g of [null, "", "abc", "1e9"]) expect(await kiem(dung, g), String(g)).toBe(false);
    expect(await kiemChuKySePay("", `sha256=${hmac("", `${GIO}.${than}`)}`, String(GIO), than, GIO * 1000)).toBe(false);
  });
  it("đọc ra mã đơn, số tiền, mã giao dịch hợp lệ; tiền ra thì bỏ qua", () => {
    expect(docThongBaoSePay(JSON.parse(than))).toEqual({ maGiaoDich: "SEPAY-92704", maDon: "KV-0123456789", soTien: 69000 });
    expect(docThongBaoSePay({ id: 1, transferType: "out", transferAmount: 5 })).toBe("bo-qua");
    for (const x of [null, 5, {}, { id: "1", transferType: "in", transferAmount: 5 }, { id: 1, transferType: "in", transferAmount: "69000" }, { id: 1, transferType: "in", transferAmount: -1 }, { id: 1, transferType: "in", transferAmount: 1.5 }, { id: 1, transferType: "la", transferAmount: 5 }])
      expect(docThongBaoSePay(x), JSON.stringify(x)).toBeNull();
  });
  it("tìm mã đơn: chữ thường, có gạch hay cách đều nhận; không có, hay lẫn hai mã thì để người xử lý", () => {
    for (const c of ["KV0123456789", "kv0123456789", "KV-0123456789", "CK KV 0123456789 hoc phi", "IBFT.KV0123456789.FT26", "CKKV0123456789CHUYEN TIEN"]) expect(timMaDon(null, c), c).toBe("KV-0123456789");
    expect(timMaDon("KV0123456789", "KV0123456789 ck")).toBe("KV-0123456789");
    for (const c of ["", "hoc phi", "KV012345678", "KV0123456789 KVABCDEF0123"]) expect(timMaDon(c), c).toBe(KHONG_CO_MA_DON);
  });
});

describe("mã QR và số tài khoản hiển thị", () => {
  // Trước đây QR chỉ là chuỗi thử KHUVUON|...; nay là mã VietQR ứng dụng ngân hàng đọc được. Hai chuỗi mẫu do nơi khác tạo ra, không phải từ code này.
  it("khớp từng ký tự với mã VietQR mẫu", () => {
    expect(taoVietQR({ maNganHang: "970422", soTaiKhoan: "0023457923442" }, 40123, "test text string"))
      .toBe("00020101021238570010A00000072701270006970422011300234579234420208QRIBFTTA53037045405401235802VN62200816test text string6304D9C6");
    expect(taoVietQR({ maNganHang: "970415", soTaiKhoan: "0011001932418" }, 120000, "ung ho lu lut"))
      .toBe("00020101021238570010A00000072701270006970415011300110019324180208QRIBFTTA530370454061200005802VN62170813ung ho lu lut6304C15C");
  });
  it("CRC-16/CCITT-FALSE đúng giá trị kiểm chuẩn", () => { expect(crc16("123456789")).toBe("29B1"); });
  it("nội dung chuyển khoản bỏ dấu gạch và đọc ngược lại ra đúng mã đơn", () => {
    expect(noiDungChuyen("KV-0123456789")).toBe("KV0123456789");
    expect(timMaDon(noiDungChuyen("KV-0123456789"))).toBe("KV-0123456789");
  });
  it("thiếu hoặc sai một ô tài khoản nhận thì coi như chưa cấu hình", () => {
    const du: Record<string, string> = { MA_NGAN_HANG_NHAN: "970422", SO_TAI_KHOAN_NHAN: "0123 456 789", TEN_CHU_TAI_KHOAN_NHAN: "NGUYEN VAN A" };
    expect(docTaiKhoanNhan((t) => du[t])).toEqual({ maNganHang: "970422", soTaiKhoan: "0123456789", tenNhan: "NGUYEN VAN A" });
    for (const [o, gt] of [["MA_NGAN_HANG_NHAN", ""], ["MA_NGAN_HANG_NHAN", "MB"], ["SO_TAI_KHOAN_NHAN", ""], ["SO_TAI_KHOAN_NHAN", "12-34567"], ["TEN_CHU_TAI_KHOAN_NHAN", " "]])
      expect(docTaiKhoanNhan((t) => ({ ...du, [o]: gt })[t]), `${o}=${gt}`).toBeNull();
    expect(docTaiKhoanNhan(() => undefined)).toBeNull();
  });
  it("che số tài khoản: chỉ còn bốn số cuối, số ngắn thì báo chưa cấu hình", () => {
    for (const so of ["0123456789012", "0123 4567 8901 2", "12345"]) {
      const che = cheSoTaiKhoan(so);
      expect(che.match(/\d/g)?.join(""), so).toBe(so.replace(/\s/g, "").slice(-4));
    }
    for (const so of ["", "1234", undefined, null, "  12 "]) expect(cheSoTaiKhoan(so), String(so)).toBe("Chưa cấu hình");
  });
});

// ------------------------------------------------------------------------------------------------
// Bất biến đọc từ mã nguồn: số tiền không từ trình duyệt, không ghi thẳng, khoá bí mật không lọt vào web.
// Đây là kiểm tra chữ trong file nên chỉ bắt được lỗi lộ liễu. Hành vi thật do pgTAP (05_chang_6.test.sql) và e2e kiểm.
// ------------------------------------------------------------------------------------------------
const goc = join(__dirname, "..");
const doc = (d: string) => readFileSync(join(goc, d), "utf8");
function moiFile(thu: string, dau: string[]): string[] {
  return readdirSync(thu).flatMap((t) => {
    const p = join(thu, t);
    return statSync(p).isDirectory() ? moiFile(p, dau) : dau.some((d) => p.endsWith(d)) ? [p] : [];
  });
}
const migrationChang6 = () => readdirSync(join(goc, "supabase/migrations")).filter((f) => f >= "20261222").map((f) => doc(`supabase/migrations/${f}`)).join("\n");

describe("bất biến trong mã nguồn", () => {
  it("Edge tao-don-hang chỉ đọc goiId và khoaChongLap từ trình duyệt, không đọc số tiền", () => {
    const m = doc("supabase/functions/tao-don-hang/index.ts");
    expect(m).toMatch(/goiId/);
    expect(m).toMatch(/khoaChongLap/);
    expect(m).not.toMatch(/o\.(soTien|so_tien|gia|tien)\b/i);
    expect(m).not.toMatch(/p_so_tien|p_gia\b/);
  });

  it("hàm tao_don trong cơ sở dữ liệu nhận đúng ba tham số (người, gói, khoá), không có số tiền", () => {
    const sql = migrationChang6();
    const k = /create (?:or replace )?function public\.tao_don\(([^)]*)\)/i.exec(sql);
    expect(k, "không thấy tao_don").not.toBeNull();
    const ds = k![1].split(",").map((s) => s.trim().split(/\s+/)[0]);
    expect(ds).toEqual(["p_nguoi", "p_goi", "p_khoa"]);
  });

  it("dịch vụ thanh toán thật gọi tao-don-hang chỉ với goiId và khoaChongLap", () => {
    const m = doc("src/luu-tru/thanh-toan-supabase.ts");
    const k = /"tao-don-hang",\s*\{([^}]*)\}/.exec(m);
    expect(k, "không thấy lời gọi tao-don-hang").not.toBeNull();
    expect(k![1].split(",").map((s) => s.trim()).filter(Boolean)).toEqual(["goiId", "khoaChongLap"]);
  });

  it("Edge thong-bao-thanh-toan kiểm chữ ký TRƯỚC khi gọi cơ sở dữ liệu và từ chối khi chưa có khoá", () => {
    const m = doc("supabase/functions/thong-bao-thanh-toan/index.ts");
    const iKiem = m.indexOf("kiemChuKy(");
    const iRpc = m.indexOf(".rpc(");
    expect(iKiem).toBeGreaterThan(-1);
    expect(iRpc).toBeGreaterThan(iKiem);
    expect(m.indexOf("docThongBao(")).toBeLessThan(iKiem);
    expect(m).toMatch(/if \(!khoa\)/);
    // Không ghi chữ ký, mã đơn, số tiền vào log
    expect(m).not.toMatch(/console\.(log|info|warn|error)/);
  });

  it("khoá bí mật của cổng và khoá dịch vụ không xuất hiện trong mã web (src/)", () => {
    for (const f of moiFile(join(goc, "src"), [".ts", ".tsx", ".js", ".css", ".json"])) {
      const t = readFileSync(f, "utf8");
      expect(t, f).not.toMatch(/CHU_KY_THONG_BAO_THANH_TOAN|SERVICE_ROLE|service_role_key|khoaDichVu/i);
    }
  });

  it("migration chặng 6: mọi bảng mới bật RLS và KHÔNG cấp quyền ghi cho anon hay authenticated", () => {
    const sql = migrationChang6();
    for (const b of ["goi", "don_hang", "giao_dich", "quyen_dung", "vai_tro_quan_tri", "nhat_ky_quan_tri"]) {
      expect(sql, `create table ${b}`).toMatch(new RegExp(`create table public\\.${b}\\b`, "i"));
      expect(sql, `RLS ${b}`).toMatch(new RegExp(`alter table public\\.${b} enable row level security`, "i"));
    }
    expect(sql).not.toMatch(/grant\s+(insert|update|delete|truncate|all|references|trigger)\b/i);
  });

  it("không có cột nào của đơn, giao dịch lưu số thẻ hay thông tin ngân hàng của người trả", () => {
    const sql = migrationChang6();
    for (const b of ["don_hang", "giao_dich", "quyen_dung"]) {
      const k = new RegExp(`create table public\\.${b}\\s*\\(([\\s\\S]*?)\\n\\);`, "i").exec(sql);
      expect(k, b).not.toBeNull();
      expect(k![1], b).not.toMatch(/\b(so_the|the_tin_dung|cvv|cvc|ngay_het_han_the|chu_the|card|pan|mat_khau|ngan_hang|so_tai_khoan|stk)\b/i);
    }
  });

  it("các hàm chỉ dành cho máy chủ bị thu quyền của khách và người dùng", () => {
    const sql = migrationChang6();
    for (const h of ["tao_don\\(uuid, uuid, text\\)", "xu_ly_thong_bao_cong\\(text, text, bigint\\)", "quan_tri_cap_goi\\(uuid, uuid, uuid, text\\)"]) {
      expect(sql, h).toMatch(new RegExp(`revoke execute on function public\\.${h} from public, anon, authenticated`, "i"));
      expect(sql, h).not.toMatch(new RegExp(`grant execute on function public\\.${h} to (anon|authenticated|public)`, "i"));
    }
  });

  it("mọi hàm security definer của chặng 6 đặt search_path cố định", () => {
    const sql = migrationChang6();
    const hs = sql.split(/create (?:or replace )?function /i).slice(1).filter((x) => /security definer/i.test(x.split(/\$\$/)[0]));
    expect(hs.length).toBeGreaterThan(3);
    for (const h of hs) expect(h.split(/\$\$/)[0], h.slice(0, 40)).toMatch(/set search_path\s*=\s*''/i);
  });
});
