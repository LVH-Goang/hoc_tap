import { vs, tp, type May } from "./cong-cu";

/** Người lớn trong bài toán lời văn, để bố mẹ, ông bà, cô chú đều xuất hiện */
export const NGUOI_NHA = ["Bố", "Mẹ", "Ông", "Bà", "Cô", "Chú"] as const;
export const nguoiNha = (r: May): string => r.chon(NGUOI_NHA);

/** Chữ ghi trên sơ đồ, kèm đơn vị và tên vật đo: "Tổng: 46 m vải" */
export const ghiSoDo = (ten: "Tổng" | "Hiệu", n: number, donVi?: string, vat?: string): string => [`${ten}: ${vs(n)}`, donVi, vat].filter(Boolean).join(" ");

const HANG = ["Đơn vị", "Chục", "Trăm", "Nghìn", "Chục nghìn", "Trăm nghìn", "Triệu"], LE = ["Phần mười", "Phần trăm", "Phần nghìn"];
/** Tên hàng của cột thứ i tính từ phải, khi số có l chữ số thập phân */
const tenHang = (i: number, l: number) => (i < l ? LE[l - 1 - i] : HANG[i - l]);
const ghepDoi = (ds: string[]) => Array.from({ length: Math.ceil(ds.length / 2) }, (_, i) => ds.slice(i * 2, i * 2 + 2).join(" "));

/**
 * Cộng hoặc trừ theo từng hàng từ phải sang trái, hai hàng một dòng.
 * Hai số là số nguyên đã nhân 10^l; trừ thì a ≥ b.
 */
export function buocHang(a: number, b: number, phep: "+" | "−", l = 0): string[] {
  const ra: string[] = [];
  let nho = 0;
  const hieu = a - b;
  for (let i = 0; a > 0 || b > 0 || i <= l; i++) {
    // Một số đã hết chữ số và không còn nhớ: hạ phần còn lại xuống
    if (i > l && !nho && (a === 0 || b === 0)) { ra.push(`Hạ ${vs(a + b)} xuống.`); break; }
    const x = a % 10, y = b % 10, het = i > l && (a === 0 || b === 0), cuoi = a < 10 && b < 10 && i >= l;
    a = Math.floor(a / 10); b = Math.floor(b / 10);
    let s: string;
    if (phep === "+") {
      const t = x + y + nho;
      s = `${het ? `${x + y}` : `${x} + ${y} = ${x + y}`}${nho ? `${het ? "" : ","} thêm 1 là ${t}` : ""}, viết ${cuoi || t < 10 ? t : `${t % 10} nhớ 1`}`;
      nho = t >= 10 && !cuoi ? 1 : 0;
      if (cuoi) { ra.push(`${tenHang(i, l)}: ${s}.`); break; }
    } else {
      const z = y + nho, muon = x < z, k = x - z + (muon ? 10 : 0), bo = i > l && Math.floor(hieu / 10 ** i) === 0; // số 0 đứng đầu hiệu thì không viết
      s = `${nho && !het ? `${y} thêm 1 là ${z}; ` : ""}${muon ? `${x} không trừ được ${z}, lấy ` : ""}${muon ? x + 10 : x} − ${z} = ${k}${bo ? "" : `, viết ${k}`}${muon ? " nhớ 1" : ""}`;
      nho = muon ? 1 : 0;
    }
    ra.push(`${tenHang(i, l)}: ${s}.`);
  }
  return ghepDoi(ra);
}

/** Dòng kết luận của câu so sánh: "20 mm < 200 mm, vậy 2 cm < 200 mm." (x, y là hai giá trị đã đổi về cùng cách viết) */
export const ketLuan = (x: number, y: number, trai: string, phai: string, sx = vs(x), sy = vs(y)): string => {
  const d = x > y ? ">" : x < y ? "<" : "=";
  return sx === trai && sy === phai ? `Vậy ${trai} ${d} ${phai}.` : `${sx} ${d} ${sy}, vậy ${trai} ${d} ${phai}.`;
};

const HANG_SS = ["đơn vị", "chục", "trăm", "nghìn", "chục nghìn", "trăm nghìn", "triệu", "chục triệu", "trăm triệu"];
/** So sánh hai số tự nhiên bằng chính chữ số của chúng: đếm chữ số, rồi tìm hàng đầu tiên khác nhau */
export function buocSoSanh(a: number, b: number): string[] {
  const x = String(a), y = String(b), d = a > b ? ">" : a < b ? "<" : "=", kl = `Vậy ${vs(a)} ${d} ${vs(b)}.`;
  if (x.length !== y.length) return [`${vs(a)} có ${x.length} chữ số, ${vs(b)} có ${y.length} chữ số.`, kl];
  if (a === b) return [`Hai số cùng có ${x.length} chữ số và giống nhau ở mọi hàng.`, kl];
  let i = 0;
  while (x[i] === y[i]) i++;
  return [`Hai số cùng có ${x.length} chữ số. So từ hàng cao nhất, đến hàng ${HANG_SS[x.length - 1 - i]} thì khác nhau: ${x[i]} ${d} ${y[i]}.`, kl];
}

/** Viết đủ l chữ số thập phân, giữ cả số 0 tận cùng: tpDu(3740, 2) = "37,40" */
export const tpDu = (n: number, l: number): string => {
  const s = String(n).padStart(l + 1, "0");
  return l ? `${vs(Number(s.slice(0, -l)))},${s.slice(-l)}` : vs(n);
};
/** Kết quả có số 0 tận cùng thì viết cả bước bỏ số 0: "37,40 = 37,4" */
export const boSo0 = (n: number, l: number): string => (tpDu(n, l) === tp(n, l) ? tp(n, l) : `${tpDu(n, l)} = ${tp(n, l)}`);

/** Cộng, trừ số thập phân: a có la, b có lb chữ số thập phân */
export function buocHangTP(a: number, la: number, b: number, lb: number, phep: "+" | "−"): string[] {
  const l = Math.max(la, lb), A = a * 10 ** (l - la), B = b * 10 ** (l - lb);
  const them = [[a, la, A], [b, lb, B]].filter(([n, k, N]) => tp(n, k) !== tpDu(N, l)).map(([n, k, N]) => `${tp(n, k)} là ${tpDu(N, l)}`);
  return [...(them.length ? [`Coi ${them.join(" và ")} cho đủ chữ số.`] : []), ...buocHang(A, B, phep, l), "Viết dấu phẩy thẳng cột với các dấu phẩy ở trên."];
}

/** Nhân với số có một chữ số, từ phải sang trái */
function nhanMot(a: number, d: number): string[] {
  const ra: string[] = [];
  for (let nho = 0; a > 0; a = Math.floor(a / 10)) {
    const x = a % 10, t = x * d + nho;
    ra.push(`${d} × ${x} = ${x * d}${nho ? `, thêm ${nho} là ${t}` : ""}, viết ${a < 10 || t < 10 ? t : `${t % 10} nhớ ${Math.floor(t / 10)}`}`);
    nho = Math.floor(t / 10);
  }
  return ra;
}
/** Nhân số tự nhiên với số có một hoặc hai chữ số; dòng cuối là các tích riêng và tích */
export function buocNhan(a: number, b: number): string[] {
  const c = Math.floor(b / 10), d = b % 10;
  const dong = (k: number, dau: string) => {
    if (k === 1) return [`${dau}: được ${vs(a)}.`];
    const s = nhanMot(a, k);
    return s.length > 3 ? [`${dau}: ${s.slice(0, 2).join("; ")}.`, `Tiếp theo: ${s.slice(2).join("; ")}.`] : [`${dau}: ${s.join("; ")}.`];
  };
  if (!c) return dong(d, `Nhân với ${d}`);
  return [...dong(d, `Nhân với ${d}`), ...dong(c, `Nhân với ${c} chục, viết lùi sang trái một hàng`), `${vs(a)} × ${d} = ${vs(a * d)}; ${vs(a)} × ${c * 10} = ${vs(a * c * 10)}`];
}

/**
 * Chia lần lượt từ trái sang phải, mỗi lượt một dòng. Số bị chia là a : 10^l, số chia b có một hoặc hai chữ số.
 * Số chia hai chữ số thì nhẩm bằng số chia đã làm tròn chục, sai thì tăng hoặc giảm.
 */
export function buocChia(a: number, b: number, l = 0): string[] {
  const s = String(a).padStart(l + 1, "0"), nguyen = s.length - l, tron = Math.round(b / 10) * 10, ra: string[] = [];
  const le = l ? s.slice(-l).replace(/0+$/, "").length : 0;
  let i = 1;
  while (i < nguyen && Number(s.slice(0, i)) < b) i++;
  let x = Number(s.slice(0, i)), dau = "";
  for (; ; i++) {
    const q = Math.floor(x / b), du = x - q * b;
    const tinh = (k: number) => `${b} × ${k} = ${b * k}`, tru = `${x} − ${q * b} = ${du}`;
    const thu = b < 10 ? q : Math.min(9, Math.max(1, Math.floor(x / tron)));
    if (!q) ra.push(`${dau}${x} bé hơn ${b}, viết 0 vào thương.`);
    else if (thu === q) ra.push(`${dau}${x} chia ${b} được ${q}. ${tinh(q)}; ${tru}.`);
    // Lệch từ hai trở lên thì nêu từng lần thử, không nhảy bước
    else if (thu > q) ra.push(`${dau}${x} chia ${b}, thử ${thu}: ${tinh(thu)}, lớn quá, ${Array.from({ length: thu - q - 1 }, (_, k) => `thử ${thu - 1 - k}: ${tinh(thu - 1 - k)}, vẫn lớn, `).join("")}giảm còn ${q}. ${tinh(q)}; ${tru}.`);
    else ra.push(`${dau}${x} chia ${b}, thử ${thu}: ${tinh(thu)}, còn chia thêm được, ${Array.from({ length: q - thu - 1 }, (_, k) => `thử ${thu + 1 + k}: ${tinh(thu + 1 + k)}, vẫn chia thêm được, `).join("")}tăng lên ${q}. ${tinh(q)}; ${tru}.`);
    if (i >= s.length) return ra;
    x = du * 10 + Number(s[i]);
    dau = `${i === nguyen ? "Viết dấu phẩy vào thương. " : ""}${i >= nguyen + le ? "Thêm" : "Hạ"} ${s[i]}, được ${x}. `;
  }
}
/** Nhắc cách nhẩm khi số chia có hai chữ số */
export const nhamTron = (b: number) => b % 10 === 0 ? "Chia lần lượt từ trái sang phải, hạ từng chữ số." : `Để nhẩm mỗi lượt chia, con làm tròn số chia ${b} thành ${Math.round(b / 10) * 10}.`;
