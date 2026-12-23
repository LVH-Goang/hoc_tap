/**
 * Bài dạy âm, vần (V1-01, V1-02) không hiện nút đọc to, kể cả khi máy có giọng Việt; bài khác thì hiện.
 * Vẽ thẳng các màn hình ra HTML với giọng giả: nút có hay không nằm ngay ở lần vẽ đầu.
 */
import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { tienDoMoi, type Luot, type TienDo } from "../src/luu-tru/kieu-luu";
import { BAI, CAU_TV } from "../src/noi-dung";
import { bam } from "../src/noi-dung/xao";
import { BaiGiang } from "../src/trang/BaiGiang";
import { KetQua } from "../src/trang/KetQua";
import { LamBai } from "../src/trang/LamBai";

const kho = vi.hoisted(() => ({ td: null as unknown }));
vi.mock("../src/vuon", () => {
  const useBe = () => ({ be: { id: "be-thu", bietDanh: "Thử", conVat: "meo", lop: 1, amThanh: true }, td: kho.td, capNhat: () => kho.td, ghiTraLoi: () => {}, ghiLuotHoc: () => {}, luuBe: () => {} });
  return { useBe, useVuon: useBe };
});

const coGiong = (lang: string, localService = true) => vi.stubGlobal("speechSynthesis", {
  getVoices: () => [{ lang, localService, name: "giọng giả" }], speak: () => {}, cancel: () => {}, addEventListener: () => {}, removeEventListener: () => {},
});
beforeEach(() => { coGiong("vi-VN"); });
afterEach(() => { vi.unstubAllGlobals(); kho.td = null; });

const ve = (Man: ComponentType, mau: string, duong: string) =>
  renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [duong] }, createElement(Routes, null, createElement(Route, { path: mau, element: createElement(Man) }))));

/** Một lượt một câu, câu lấy từ bài maCau, nằm trong lượt của bài maBai */
function luot(maBai: string, maCau: string, coBaiDoc = false): Luot {
  const c = CAU_TV.find((x) => x.maBai === maCau && (!coBaiDoc || x.baiDoc))!;
  expect(c, `không có câu cho ${maCau}`).toBeDefined();
  return { id: "thu", maBai, batDau: "2026-12-18T00:00:00.000Z", cau: [{ maBai: c.maBai, mucDo: c.mucDo, mau: c.mau, hat: bam(c.id), vai: "bai-nay" }], ketQua: [], viTri: 0, daSai: 0, hatTuongTu: null, xongCau: false };
}
const td = (them: Partial<TienDo>) => { kho.td = { ...tienDoMoi("be-thu"), ...them }; };
const NUT = 'aria-label="Đọc to"';

const veBaiGiang = (ma: string) => { td({}); return ve(BaiGiang, "/bai/:ma", `/bai/${ma}`); };
const veLamBai = (maBai: string, maCau = maBai, coBaiDoc = false) => { td({ luot: luot(maBai, maCau, coBaiDoc) }); return ve(LamBai, "/bai/:ma/lam", `/bai/${maBai}/lam`); };
const veKetQua = (ma: string) => { td({ luotCuoi: { ...luot(ma, ma), viTri: 1, ketQua: [{ dung: true, sao: true, giay: 5 }] } }); return ve(KetQua, "/ket-qua", "/ket-qua"); };

describe.each(["V1-01", "V1-02"])("%s: bài cần giọng người, máy có giọng vi-VN vẫn không hiện nút đọc to", (ma) => {
  it("bài giảng", () => {
    const h = veBaiGiang(ma);
    expect(h).toContain(BAI[ma].ten);
    expect(h).not.toContain("Đọc to");
  });
  it("màn câu hỏi", () => {
    const h = veLamBai(ma);
    expect(h).toContain("Câu 1 trên 1");
    expect(h).not.toContain("Đọc to");
  });
  it("kết quả", () => {
    const h = veKetQua(ma);
    expect(h).toContain("Đúng 1 trên 1 câu");
    expect(h).not.toContain("Đọc to");
  });
  it("câu ôn của bài này nằm trong lượt của bài khác cũng không đọc", () => {
    const h = veLamBai("V1-05", ma);
    expect(h).toContain("Câu 1 trên 1");
    expect(h).not.toContain("Đọc to");
  });
});

describe.each(["V1-03", "V1-05", "V3-01"])("%s: bài khác thì hiện nút đọc to", (ma) => {
  it("bài giảng", () => { expect(veBaiGiang(ma)).toContain(NUT); });
  it("màn câu hỏi", () => { expect(veLamBai(ma)).toContain(NUT); });
  it("kết quả", () => { expect(veKetQua(ma)).toContain(NUT); });
});

it("câu có bài đọc có thêm nút đọc bài đọc", () => {
  expect(veLamBai("V1-05", "V1-05", true)).toContain('aria-label="Đọc to bài đọc"');
});

describe("không có giọng Việt nằm trên máy thì không hiện nút", () => {
  it.each([["en-US", true], ["vi-VN", false]] as const)("giọng %s, trên máy: %s", (lang, trenMay) => {
    coGiong(lang, trenMay);
    expect(veBaiGiang("V1-03")).not.toContain("Đọc to");
    expect(veLamBai("V1-03")).not.toContain("Đọc to");
  });
});
