/**
 * Chặng 3: bài mẫu Tiếng Anh, Tự nhiên và Xã hội, Khoa học, Tin học (B3, B4).
 * Danh sách môn và mã bài chép từ tài liệu, không tính lại từ src.
 */
import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CauHoi, Lop, TraLoi } from "../src/kieu";
import { tienDoMoi, type Luot, type TienDo } from "../src/luu-tru/kieu-luu";
import { cham } from "../src/luyen-tap/cham";
import { dungCau, ghiTraLoi, sangCau, taoLuot } from "../src/luyen-tap/luot";
import { NGUON } from "../src/luyen-tap/nguon";
import { BAI, CAU_KHAC, baiCuaLop, monCuaBai, monCuaLop, type Mon } from "../src/noi-dung";
import { BaiGiang } from "../src/trang/BaiGiang";
import { GocCuaEm } from "../src/trang/GocCuaEm";
import { KetQua } from "../src/trang/KetQua";
import { LamBai } from "../src/trang/LamBai";

const kho = vi.hoisted(() => ({ td: null as unknown, lop: 1 }));
vi.mock("../src/vuon", () => {
  const useBe = () => ({ be: { id: "be-thu", bietDanh: "Thử", conVat: "meo", lop: kho.lop, amThanh: true }, td: kho.td, capNhat: () => kho.td, ghiTraLoi: () => {}, ghiLuotHoc: () => {}, luuBe: () => {} });
  return { useBe, useVuon: useBe };
});

const LOP: Lop[] = [1, 2, 3, 4, 5];
const MON_CUA_LOP: Record<Lop, Mon[]> = {
  1: ["toan", "tieng-viet", "tieng-anh", "tu-nhien-xa-hoi"],
  2: ["toan", "tieng-viet", "tieng-anh", "tu-nhien-xa-hoi"],
  3: ["toan", "tieng-viet", "tieng-anh", "tu-nhien-xa-hoi", "tin-hoc"],
  4: ["toan", "tieng-viet", "tieng-anh", "khoa-hoc", "tin-hoc"],
  5: ["toan", "tieng-viet", "tieng-anh", "khoa-hoc", "tin-hoc"],
};
const CHU: Partial<Record<Mon, string>> = { "tieng-anh": "A", "tu-nhien-xa-hoi": "X", "khoa-hoc": "K", "tin-hoc": "C" };
/** Số bài cuối của từng môn từng lớp ở B3b (24/12/2026), chép từ tài liệu. Tiếng Anh theo B4 nên chỉ xét hai bài đầu ở đây. */
// Đợt 26/12/2026 (chủ dự án yêu cầu thêm nhiều bài) nối thêm bài sau bài cũ.
const BAI_CUOI: Record<string, number> = { X1: 14, X2: 14, X3: 15, K4: 16, K5: 16, C3: 14, C4: 15, C5: 14 };
/** Hai bài mẫu của B3 và phần mở rộng B3b */
const BAI_MAU = LOP.flatMap((lop) => MON_CUA_LOP[lop].filter((m) => CHU[m]).flatMap((mon) => Array.from({ length: BAI_CUOI[`${CHU[mon]}${lop}`] ?? 2 }, (_, i) => String(i + 1).padStart(2, "0")).map((so) => ({ lop, mon, ma: `${CHU[mon]}${lop}-${so}` }))));
const cauCua = (ma: string) => CAU_KHAC.filter((c) => c.maBai === ma);
const HOM_NAY = "2026-12-18";

describe("môn theo lớp (B3)", () => {
  it.each(LOP)("lớp %i có đúng các môn", (lop) => { expect(monCuaLop(lop)).toEqual(MON_CUA_LOP[lop]); });
  it.each(BAI_MAU)("$ma: đúng lớp, đúng môn, có trong danh sách", ({ ma, lop, mon }) => {
    expect(BAI[ma], "không có bài").toBeDefined();
    expect(BAI[ma].lop).toBe(lop);
    expect(monCuaBai(ma)).toBe(mon);
    expect(baiCuaLop(lop, mon).map((b) => b.ma)).toContain(ma);
  });
  // Chặng 3 chỉ có hai bài mẫu mỗi môn; ngày 24/12/2026 chủ dự án duyệt mở rộng theo B3b. Từ chặng 5 Tiếng Anh soạn đủ B4 (đủ hay thiếu do kiem-tra-noi-dung xét).
  it("môn khác ngoài Tiếng Anh có đúng các bài của B3 và B3b, không thừa không thiếu", () => {
    const co = LOP.flatMap((l) => MON_CUA_LOP[l].filter((m) => CHU[m] && m !== "tieng-anh").flatMap((m) => baiCuaLop(l, m).map((b) => b.ma)));
    expect(co.sort()).toEqual(BAI_MAU.filter((b) => b.mon !== "tieng-anh").map((b) => b.ma).sort());
  });
  it("Tiếng Anh: chỉ có mã của B4 (chủ đề 01–12, bài ôn O1, O2)", () => {
    const la = LOP.flatMap((l) => baiCuaLop(l, "tieng-anh").map((b) => b.ma)).filter((ma) => !/^A[1-5]-(0[1-9]|1[0-2]|O[12])$/.test(ma));
    expect(la).toEqual([]);
  });
});

describe("câu hỏi bài mẫu", () => {
  it.each(BAI_MAU)("$ma: ít nhất 10 câu khác nhau, chờ duyệt, lựa chọn hợp lệ", ({ ma }) => {
    const ds = cauCua(ma);
    expect(ds.length).toBeGreaterThanOrEqual(10);
    expect(new Set(ds.map((c) => c.id)).size).toBe(ds.length);
    expect(new Set(ds.map((c) => JSON.stringify([c.de, c.hinh, c.doc, c.baiDoc?.tieuDe, "veTrai" in c ? c.veTrai : "", "luaChon" in c ? [...c.luaChon].sort() : "", c.dapAn]))).size, "câu trùng").toBe(ds.length);
    for (const c of ds) {
      expect(c.trangThai, c.id).toBe("cho-duyet");
      if (c.dang === "chon") { expect(new Set(c.luaChon).size, c.id).toBe(c.luaChon.length); expect(c.luaChon, c.id).toContain(c.dapAn); }
      if (c.dang === "noi" || c.dang === "sap-xep") expect([...c.dapAn].sort(), c.id).toEqual([...c.luaChon].sort());
      if (c.dang === "noi") expect(c.dapAn.length, c.id).toBe(c.veTrai.length);
    }
  });
});

const traLoiDung = (c: CauHoi) => c.dapAn as TraLoi;
/** Mọi câu trả lời sai bé bấm ra được */
function traLoiSai(c: CauHoi): TraLoi[] {
  if (c.dang === "chon") return c.luaChon.filter((x) => x !== c.dapAn);
  if (c.dang === "dung-sai") return [!c.dapAn];
  if (c.dang === "noi" || c.dang === "sap-xep") return [[...c.dapAn.slice(1), c.dapAn[0]], c.dapAn.slice(0, -1)];
  if (c.dang === "dien-tu") return ["", `${c.dapAn}zz`];
  // viết câu: bỏ trống, quá ngắn, không viết hoa đầu câu, thiếu dấu cuối câu
  if (c.dang === "viet-cau") return ["", "a",
    ...(c.vietHoaDauCau !== false ? [c.dapAn[0]!.toLowerCase() + c.dapAn.slice(1)] : []),
    ...(c.dauCuoiCau !== false ? [c.dapAn.replace(/[.!?…]+["”']?$/, "")] : [])];
  throw new Error(`Test chưa biết dạng ${c.dang}`);
}

describe("lượt 10 câu và chấm", () => {
  it("chấm đúng đáp án, không nhận đáp án sai, ở mọi câu", () => {
    for (const c of CAU_KHAC) {
      expect(cham(c, traLoiDung(c)), c.id).toBe(true);
      for (const s of traLoiSai(c)) if (JSON.stringify(s) !== JSON.stringify(c.dapAn)) expect(cham(c, s), `${c.id}: ${JSON.stringify(s)}`).toBe(false);
    }
  });
  it.each(BAI_MAU)("$ma: lượt 10 câu của đúng bài, không lặp câu, làm đúng hết thì 10/10", ({ ma, lop }) => {
    for (let hat = 1; hat <= 30; hat++) {
      const l = taoLuot(ma, lop, tienDoMoi("a"), hat * 977, HOM_NAY);
      const ds = l.cau.map(dungCau);
      expect(ds).toHaveLength(10);
      expect(ds.every((c) => c.maBai === ma), `hạt ${hat}`).toBe(true);
      expect(new Set(ds.map((c) => c.id)).size, `hạt ${hat}`).toBe(10);
    }
    let t: TienDo = { ...tienDoMoi("a"), luot: taoLuot(ma, lop, tienDoMoi("a"), 5, HOM_NAY) };
    const luc = new Date(2026, 11, 18, 9);
    for (let i = 0; i < 10; i++) { const c = dungCau(t.luot!.cau[i]); t = sangCau(ghiTraLoi(t, cham(c, traLoiDung(c)), 10, luc), luc); }
    expect(t.bai[ma].diemGanNhat).toBe(10);
  });
});

/** Một câu sai tới hẹn của mỗi bài cho trước */
function coPhanYeu(ma: string[]): TienDo {
  const td = tienDoMoi("a");
  for (const m of ma) {
    const hat = NGUON[m].hatCo?.(1)[0] ?? 1;
    const c = NGUON[m].sinhDe(hat, 1, NGUON[m].hatCo ? undefined : Object.keys(NGUON[m].mau[1])[0]);
    const mau = NGUON[m].hatCo ? c.mau : Object.keys(NGUON[m].mau[1])[0];
    td.on[`${m}|1|${mau}`] = { maBai: m, mucDo: 1, mau, bac: 0, ngayOn: "2026-12-01" };
  }
  return td;
}

describe("câu ôn không lẫn giữa các môn", () => {
  it.each(BAI_MAU.filter((b) => b.ma.endsWith("01")))("$ma: phần yếu của môn khác không chen vào", ({ ma, lop, mon }) => {
    const monKhac = MON_CUA_LOP[lop].filter((m) => m !== mon).map((m) => baiCuaLop(lop, m)[0].ma);
    const l = taoLuot(ma, lop, coPhanYeu(monKhac), 11, HOM_NAY);
    expect(l.cau.filter((c) => monCuaBai(c.maBai) !== mon)).toEqual([]);
    expect(l.cau.filter((c) => c.vai === "on")).toEqual([]);
  });
  it.each(BAI_MAU.filter((b) => b.ma.endsWith("01")))("$ma: phần yếu cùng môn thì được ôn", ({ ma, lop }) => {
    const kia = ma.replace(/01$/, "02");
    const on = taoLuot(ma, lop, coPhanYeu([kia]), 11, HOM_NAY).cau.filter((c) => c.vai === "on");
    expect(on.map((c) => c.maBai)).toEqual([kia]);
  });
  it.each(["T5-01", "V5-01"])("bài %s: phần yếu của các môn mới không chen vào Toán, Tiếng Việt", (ma) => {
    const l = taoLuot(ma, 5, coPhanYeu(["A5-01", "K5-01", "C5-01"]), 11, HOM_NAY);
    expect(l.cau.filter((c) => c.maBai !== ma)).toEqual([]);
  });
});

// ---------- Đọc to (C9c: không dùng giọng Việt để đọc Tiếng Anh) ----------

const ve = (Man: ComponentType, mau: string, duong: string) =>
  renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [duong] }, createElement(Routes, null, createElement(Route, { path: mau, element: createElement(Man) }))));
const motCau = (ma: string, c = cauCua(ma)[0]): Luot => ({ id: "thu", maBai: ma, batDau: "2026-12-18T00:00:00.000Z", cau: [{ maBai: c.maBai, mucDo: c.mucDo, mau: c.mau, hat: NGUON[c.maBai].hatCo!(c.mucDo, c.mau)[0], vai: "bai-nay" }], ketQua: [], viTri: 0, daSai: 0, hatTuongTu: null, xongCau: false });
const dat = (lop: number, them: Partial<TienDo>) => { kho.lop = lop; kho.td = { ...tienDoMoi("be-thu"), ...them }; };

describe("đọc to", () => {
  beforeEach(() => { vi.stubGlobal("speechSynthesis", { getVoices: () => [{ lang: "vi-VN", localService: true, name: "giọng giả" }], speak: () => {}, cancel: () => {}, addEventListener: () => {}, removeEventListener: () => {} }); });
  afterEach(() => { vi.unstubAllGlobals(); });

  describe.each(LOP.map((l) => `A${l}-01`))("%s: máy chỉ có giọng Việt thì không có nút đọc Tiếng Anh", (ma) => {
    const lop = Number(ma[1]);
    it("bài giảng", () => { dat(lop, {}); expect(ve(BaiGiang, "/bai/:ma", `/bai/${ma}`)).not.toContain("Đọc to"); });
    it("màn câu hỏi", () => {
      dat(lop, { luot: motCau(ma) });
      const h = ve(LamBai, "/bai/:ma/lam", `/bai/${ma}/lam`);
      expect(h).toContain("Câu 1 trên 1");
      expect(h).not.toContain("Đọc to");
    });
    it("kết quả", () => {
      dat(lop, { luotCuoi: { ...motCau(ma), viTri: 1, ketQua: [{ dung: true, sao: true, giay: 5 }] } });
      expect(ve(KetQua, "/ket-qua", "/ket-qua")).not.toContain("Đọc to");
    });
  });
  it("môn khác bằng tiếng Việt vẫn có nút đọc to", () => {
    dat(3, { luot: motCau("X3-01") });
    expect(ve(LamBai, "/bai/:ma/lam", "/bai/X3-01/lam")).toContain('aria-label="Đọc to"');
  });
});

describe("Góc của em đếm cả các môn mới", () => {
  it.each([["A1-01", 1, /1 cây Tiếng Anh nở hoa/], ["X1-01", 1, /1 cây TN &amp; XH nở hoa/], ["K4-01", 4, /1 cây Khoa học nở hoa/], ["C4-01", 4, /1 cây Tin học[^<]* nở hoa/]] as const)("%s vững thì thấy ở dòng của môn đó", (ma, lop, dong) => {
    dat(lop, { bai: { [ma]: { daHocGiang: true, soLuot: 2, diemGanNhat: 10, ngayDat: ["2026-12-17", "2026-12-18"] } } });
    const h = ve(GocCuaEm, "/goc-cua-em", "/goc-cua-em").replace(/<\/?b>|<\/?span[^>]*>|<!-- -->/g, "");
    expect(h).toMatch(dong);
  });
});
