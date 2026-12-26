import { describe, expect, it } from "vitest";
import soTay from "../src/cong-cu/so-tay.json";
import { bangCuaLop, buocPhut, congCuCuaLop, datGio, dauDoan, docGio, gioDo, hinhDoCuaLop, kepGiaTri, khoangCuaLop, locSoTay, phutCua, phutDuocPhep, tenGoc, tinhHinh, xoayPhut, datKichThuoc, doiKhoangTia, keoPhut, lamTronGio, type MucSo } from "../src/cong-cu/tinh";

const LOP = [1, 2, 3, 4, 5] as const;
const sach = (s: string | undefined) => s?.replace(/\u00a0/g, " ");
const gio = (g: number, p = 0) => (g % 12) * 60 + p;

describe("công cụ theo lớp", () => {
  it("lớp 1 chưa có bảng nhân, lớp 2 có thêm Tập viết, lớp 3–5 có 5 công cụ", () => {
    expect(congCuCuaLop(1)).not.toContain("bang-nhan");
    expect(congCuCuaLop(2)).toHaveLength(6);
    for (const l of [3, 4, 5] as const) expect(congCuCuaLop(l)).toHaveLength(5);
  });
  it("bảng nhân đúng phạm vi: lớp 2 chỉ 2 và 5", () => {
    expect(bangCuaLop(2)).toEqual([2, 5]);
    expect(bangCuaLop(3)).toEqual([2, 3, 4, 5, 6, 7, 8, 9]);
  });
  it("diện tích tam giác, thang, tròn chỉ có ở lớp 5", () => {
    expect(hinhDoCuaLop(2)).toEqual([]);
    expect(hinhDoCuaLop(4)).toEqual(["chu-nhat", "vuong"]);
    expect(hinhDoCuaLop(5)).toContain("tron");
  });
});

describe("đồng hồ", () => {
  it("lớp 1 giờ đúng, lớp 2 kim phút chỉ số 12, 3, 6", () => {
    expect(phutDuocPhep(1)).toEqual([0]);
    expect(phutDuocPhep(2)).toEqual([0, 15, 30]);
    for (let p = 0; p < 60; p++) expect([0, 15, 30]).toContain(phutCua(xoayPhut(gio(3), p, 2)));
  });
  it("kim phút đi qua số 12 thì giờ đổi theo", () => {
    expect(xoayPhut(gio(3, 55), 5, 3)).toBe(gio(4, 5));
    expect(xoayPhut(gio(3, 5), 55, 3)).toBe(gio(2, 55));
    expect(xoayPhut(gio(11, 55), 0, 3)).toBe(gio(12));
  });
  it("lớp 2: kim phút từ số 6 tới số 12 thì sang giờ sau", () => {
    expect(xoayPhut(gio(3, 30), 0, 2)).toBe(gio(4));
  });
  it("lớp 2: kéo liên tục qua số 12 cả hai chiều đều đúng giờ", () => {
    const keo = (ds: number[], tu = gio(3)) => ds.reduce(keoPhut, tu);
    const toi = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 0];
    expect(lamTronGio(keo(toi), 2)).toBe(gio(4));
    expect(lamTronGio(keo([55, 50, 45, 40, 35, 30]), 2)).toBe(gio(2, 30));
  });
  it("lớp 3 trở lên: nút đưa giờ lẻ phút về mốc 5 phút", () => {
    expect(buocPhut(gio(3, 2), 1, 3)).toBe(gio(3, 5));
    expect(buocPhut(gio(3, 2), -1, 3)).toBe(gio(3));
  });
  it("nút tới, lui của kim phút", () => {
    expect(buocPhut(gio(3), 1, 2)).toBe(gio(3, 15));
    expect(buocPhut(gio(3, 30), 1, 2)).toBe(gio(4));
    expect(buocPhut(gio(3), -1, 2)).toBe(gio(2, 30));
    expect(buocPhut(gio(3), -1, 3)).toBe(gio(2, 55));
    expect(buocPhut(gio(3), 1, 1)).toBe(gio(3));
  });
  it("đọc giờ", () => {
    expect(docGio(gio(12))).toBe("12 giờ");
    expect(docGio(gio(7, 30))).toBe("7 giờ rưỡi");
    expect(docGio(datGio(gio(7, 15), 12))).toBe("12 giờ 15 phút");
  });
  it("giờ đố đúng phạm vi và khác giờ đang chỉ", () => {
    for (const l of LOP) for (let i = 0; i < 200; i++) {
      const d = gioDo(gio(3), l);
      expect(d).not.toBe(gio(3));
      expect(phutDuocPhep(l)).toContain(phutCua(d));
    }
  });
});

describe("tia số", () => {
  it("không vượt phạm vi số của lớp và đoạn đang xem luôn chứa giá trị", () => {
    for (const l of LOP) for (const kh of khoangCuaLop(l)) for (const v of [-5, 0, 7, 99, kh.toiDa / 2, kh.toiDa, kh.toiDa + 100]) {
      const n = kepGiaTri(v, kh), dau = dauDoan(n, kh);
      expect(n >= 0 && n <= kh.toiDa && n % kh.buoc === 0).toBe(true);
      expect(n >= dau && n <= dau + kh.buoc * 10).toBe(true);
    }
  });
});

describe("tia số lớp 5", () => {
  it("đổi sang bước 0,01 vẫn giữ nguyên giá trị", () => {
    const [phanMuoi, mot, phanTram] = khoangCuaLop(5);
    expect(doiKhoangTia(3, phanMuoi, phanTram)).toBe(30);
    expect(doiKhoangTia(500, mot, phanTram)).toBe(5000);
  });
});

describe("hình học", () => {
  it("chiều dài luôn hơn chiều rộng, đáy lớn luôn hơn đáy bé", () => {
    for (const h of ["chu-nhat", "thang"] as const) {
      expect(datKichThuoc(h, { a: 6, b: 4, h: 4 }, "b", 8)).toMatchObject({ a: 9, b: 8 });
      expect(datKichThuoc(h, { a: 6, b: 4, h: 4 }, "a", 3)).toMatchObject({ a: 3, b: 2 });
    }
  });
  it("công thức", () => {
    const kt = { a: 5, b: 3, h: 3 };
    expect(sach(tinhHinh("chu-nhat", kt).chuVi)).toBe("(5 + 3) × 2 = 16 cm");
    expect(sach(tinhHinh("tam-giac", kt).dienTich)).toBe("5 × 3 : 2 = 7,5 cm²");
    expect(sach(tinhHinh("thang", kt).dienTich)).toBe("(5 + 3) × 3 : 2 = 12 cm²");
    expect(sach(tinhHinh("tron", kt).dienTich)).toBe("5 × 5 × 3,14 = 78,5 cm²");
    expect(sach(tinhHinh("tron", kt).chuVi)).toBe("5 × 2 × 3,14 = 31,4 cm");
  });
  it("tên góc", () => {
    expect([45, 90, 120, 180].map(tenGoc)).toEqual(["nhọn", "vuông", "tù", "bẹt"]);
  });
});

describe("sổ tay", () => {
  const ds = soTay as MucSo[];
  it("mã không trùng, đủ mỗi lớp, đang chờ duyệt", () => {
    expect(new Set(ds.map((m) => m.id)).size).toBe(ds.length);
    for (const l of LOP) for (const loai of ["cong-thuc", "tu"]) expect(ds.some((m) => m.lop === l && m.loai === loai)).toBe(true);
    for (const m of ds) expect(m.trangThai).toBe("cho-duyet");
  });
  it("quy tắc c/k, g/gh, ng/ngh đủ ă, â; k đi với y", () => {
    const nd = (id: string) => ds.find((m) => m.id === id)!.noiDung;
    for (const id of ["st-l1-09", "st-l1-10", "st-l1-11"]) expect(nd(id)).toContain("a, ă, â,");
    expect(nd("st-l1-09")).toContain("i, e, ê, y viết k");
  });
  it("lọc theo lớp, loại và tìm không cần dấu", () => {
    expect(locSoTay(ds, 3, "tat-ca", "").every((m) => m.lop === 3)).toBe(true);
    expect(locSoTay(ds, 3, "cong-thuc", "chu vi").map((m) => m.ten)).toContain("Chu vi hình chữ nhật");
    expect(locSoTay(ds, 5, "tu", "dong nghia")).toHaveLength(1);
    expect(locSoTay(ds, 1, "tat-ca", "hình thang")).toEqual([]);
  });
});
