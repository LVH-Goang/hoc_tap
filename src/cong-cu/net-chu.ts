/**
 * Nét chữ viết thường và chữ số cho công cụ Tập viết, tự vẽ bằng toạ độ.
 * Một ô li = 20 đơn vị. Đường kẻ đậm (chân chữ) ở y = 140; chữ cao 2 li từ y = 100, 4 li từ 60, 5 li từ 40.
 * Mỗi chữ là danh sách nét theo đúng thứ tự viết, điểm đầu của đường là chỗ đặt bút. Chỉ dùng lệnh M, L, C.
 * Thứ tự và hình nét CHỜ GIÁO VIÊN DUYỆT.
 */
export interface ChuViet { chu: string; doc: string; net: string[] }

/* ---- Các nét dùng lại ---- */
/** Nét cong kín, đặt bút phía trên bên phải, đi ngược chiều kim đồng hồ */
const congKin = (x: number) => `M${x + 9} 103C${x + 6} 101 ${x + 3} 100 ${x} 100C${x - 10} 100 ${x - 16} 109 ${x - 16} 120C${x - 16} 132 ${x - 9} 140 ${x} 140C${x + 10} 140 ${x + 16} 132 ${x + 16} 120C${x + 16} 111 ${x + 13} 105 ${x + 9} 103`;
/** Nét móc ngược, bắt đầu từ độ cao `dau` */
const mocNguoc = (x: number, dau = 100) => `M${x} ${dau}L${x} 128C${x} 136 ${x + 4} 140 ${x + 10} 140C${x + 15} 140 ${x + 18} 134 ${x + 20} 126`;
const mocXuoi = (x: number) => `M${x - 18} 112C${x - 16} 104 ${x - 12} 100 ${x - 7} 100C${x - 2} 100 ${x} 105 ${x} 112L${x} 140`;
const mocHaiDau = (x: number) => `M${x} 118C${x + 4} 106 ${x + 9} 100 ${x + 16} 100C${x + 24} 100 ${x + 26} 106 ${x + 26} 114L${x + 26} 128C${x + 26} 136 ${x + 29} 140 ${x + 33} 140C${x + 38} 140 ${x + 41} 135 ${x + 43} 128`;
/** Phần đầu của nét khuyết xuôi: từ đường kẻ lên đỉnh 5 li rồi kéo xuống */
const khuyetXuoi = (x: number) => `M${x - 12} 120C${x} 112 ${x + 16} 82 ${x + 16} 58C${x + 16} 46 ${x + 11} 40 ${x + 6} 40C${x} 40 ${x} 52 ${x} 66`;
const khuyetNguoc = (x: number) => `M${x} 100L${x} 180C${x} 194 ${x - 5} 200 ${x - 11} 200C${x - 17} 200 ${x - 19} 194 ${x - 18} 188C${x - 16} 174 ${x - 4} 142 ${x + 20} 126`;
const hat = (x: number) => `M${x - 12} 120L${x} 100`;
const mu = (x: number) => `M${x - 10} 90L${x} 78L${x + 10} 90`;

const CHU_O = congKin(100);
const CHU_E = "M86 124C100 124 114 117 114 108C114 103 109 100 103 100C92 100 84 110 84 122C84 133 92 140 102 140C108 140 113 137 117 132";
const CHU_U = [hat(84), "M84 100L84 128C84 136 88 140 94 140C101 140 106 133 108 126", mocNguoc(108)];
const A = [congKin(92), mocNguoc(108)];
const D = [congKin(92), mocNguoc(108, 60)];
const c = (chu: string, doc: string, ...net: string[]): ChuViet => ({ chu, doc, net });

export const CHU_CAI: ChuViet[] = [
  c("a", "a", ...A),
  c("ă", "á", ...A, "M82 80C83 92 101 92 102 80"),
  c("â", "ớ", ...A, mu(92)),
  c("b", "bê", `${khuyetXuoi(92)}L92 126C92 136 97 140 103 140C112 140 118 128 118 112C118 102 110 100 112 107C114 111 122 110 126 106`),
  c("c", "xê", "M112 107C112 103 108 100 102 100C91 100 84 109 84 120C84 132 91 140 101 140C108 140 113 136 116 131"),
  c("d", "dê", ...D),
  c("đ", "đê", ...D, "M96 80L122 80"),
  c("e", "e", CHU_E),
  c("ê", "ê", CHU_E, mu(100)),
  c("g", "giê", congKin(92), khuyetNguoc(108)),
  c("h", "hát", `${khuyetXuoi(84)}L84 140`, mocHaiDau(84)),
  c("i", "i", hat(98), mocNguoc(98), "M98 82L98 84"),
  c("k", "ca", `${khuyetXuoi(84)}L84 140`, "M84 116C90 102 98 100 104 100C113 100 113 115 99 120C95 121 96 117 101 118C108 119 110 124 110 130C110 137 113 140 118 140C122 140 125 136 128 130"),
  c("l", "e-lờ", `${khuyetXuoi(92)}L92 124C92 135 97 140 103 140C108 140 113 136 118 128`),
  c("m", "em-mờ", mocXuoi(78), "M78 118C82 106 87 100 93 100C100 100 102 106 102 114L102 140", mocHaiDau(102)),
  c("n", "en-nờ", mocXuoi(88), mocHaiDau(88)),
  c("o", "o", CHU_O),
  c("ô", "ô", CHU_O, mu(100)),
  c("ơ", "ơ", CHU_O, "M113 96C119 90 128 95 124 101C122 104 119 106 115 108"),
  c("p", "pê", hat(86), "M86 100L86 180", mocHaiDau(86)),
  c("q", "quy", congKin(92), "M108 100L108 180"),
  c("r", "e-rờ", "M80 126C86 116 92 104 94 94C96 87 102 92 98 97C102 101 110 99 114 103L114 128C114 136 117 140 121 140C125 140 129 136 131 130"),
  c("s", "ét-sì", "M80 136C90 128 100 106 100 94C100 87 106 90 103 96C102 102 118 108 118 122C118 134 108 141 98 140C92 140 88 136 90 131"),
  c("t", "tê", hat(98), mocNguoc(98, 80), "M87 100L111 100"),
  c("u", "u", ...CHU_U),
  c("ư", "ư", ...CHU_U, "M113 95C119 90 126 95 121 101C119 104 114 105 108 106"),
  c("v", "vê", "M76 112C78 104 82 100 87 100C92 100 94 106 94 114L94 128C94 135 99 140 105 140C113 140 120 128 120 112C120 102 112 100 114 106C116 111 124 110 128 106"),
  c("x", "ích-xì", "M81 106C84 101 89 99 93 101C99 104 100 112 100 120C100 130 97 140 89 140C85 140 82 137 80 133", "M119 106C116 101 111 99 107 101C101 104 100 112 100 120C100 130 103 140 111 140C115 140 118 137 120 133"),
  c("y", "i dài", hat(82), "M82 100L82 128C82 136 86 140 92 140C99 140 104 133 108 126", khuyetNguoc(108)),
];

export const CHU_SO: ChuViet[] = [
  c("0", "không", "M100 60C86 60 78 78 78 100C78 122 86 140 100 140C114 140 122 122 122 100C122 78 114 60 100 60"),
  c("1", "một", "M86 84L108 60", "M108 60L108 140"),
  c("2", "hai", "M80 80C82 67 90 60 100 60C112 60 120 68 120 80C120 96 100 118 80 140", "M80 140L122 140"),
  c("3", "ba", "M82 72C86 64 93 60 101 60C112 60 118 68 118 79C118 91 108 98 94 99C110 99 122 107 122 120C122 132 113 140 100 140C91 140 84 136 80 128"),
  c("4", "bốn", "M108 60L76 116", "M76 116L126 116", "M108 84L108 140"),
  c("5", "năm", "M86 60L118 60", "M86 60L84 98", "M84 98C94 90 122 92 122 116C122 131 112 140 100 140C90 140 83 135 80 128"),
  c("6", "sáu", "M114 63C94 68 80 90 80 114C80 130 89 140 101 140C113 140 121 131 121 119C121 108 113 100 102 100C92 100 83 106 80 115"),
  c("7", "bảy", "M80 60L122 60", "M122 60L92 140", "M90 100L118 100"),
  c("8", "tám", "M100 60C88 60 82 68 82 78C82 95 122 102 122 121C122 133 112 140 100 140C88 140 78 133 78 121C78 102 118 95 118 78C118 68 112 60 100 60"),
  c("9", "chín", "M118 76C116 66 109 60 100 60C88 60 80 70 80 82C80 94 88 102 99 102C110 102 118 94 118 82", "M118 70L118 114C118 131 105 143 86 138"),
];

export type Diem = [number, number];

/** Đổi một nét (M, L, C) thành dãy điểm, để đặt số, mũi tên và căn giữa chữ */
export function diemCuaNet(d: string): Diem[] {
  const ds: Diem[] = [];
  for (const [, lenh, so] of d.matchAll(/([MLC])([^MLC]*)/g)) {
    const n = so.trim().split(/\s+/).map(Number);
    if (lenh !== "C") { ds.push([n[0], n[1]]); continue; }
    for (let i = 0; i < n.length; i += 6) {
      const [x0, y0] = ds[ds.length - 1], [x1, y1, x2, y2, x3, y3] = n.slice(i, i + 6);
      for (let k = 1; k <= 12; k++) {
        const t = k / 12, u = 1 - t;
        ds.push([u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3]);
      }
    }
  }
  return ds;
}

/** Điểm cách đầu nét `xa` đơn vị và hướng đi ở đó (độ). Nét quá ngắn thì không có mũi tên. */
export function muiTen(d: string, xa: number): { x: number; y: number; goc: number } | null {
  const ds = diemCuaNet(d);
  let da = 0;
  for (let i = 1; i < ds.length; i++) {
    const [ax, ay] = ds[i - 1], [bx, by] = ds[i], dai = Math.hypot(bx - ax, by - ay);
    if (dai > 0 && da + dai >= xa) {
      const t = (xa - da) / dai;
      return { x: ax + (bx - ax) * t, y: ay + (by - ay) * t, goc: (Math.atan2(by - ay, bx - ax) * 180) / Math.PI };
    }
    da += dai;
  }
  return null;
}

/** Chỗ đặt số thứ tự: ngay điểm đặt bút, trùng số trước thì dời sang bên */
export function choDatSo(net: string[]): Diem[] {
  const da: Diem[] = [];
  for (const d of net) {
    const [x, y] = diemCuaNet(d)[0];
    const cho = ([[0, 0], [15, -10], [-15, -10], [0, -17], [17, 6], [-17, 6]] as const)
      .map(([dx, dy]): Diem => [x + dx, y + dy])
      .find(([a, b]) => da.every(([m, n]) => Math.hypot(a - m, b - n) >= 14)) ?? [x, y];
    da.push(cho);
  }
  return da;
}
