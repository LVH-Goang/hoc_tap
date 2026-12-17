const CHU = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];

function ba(n: number, du: boolean): string {
  const tr = Math.floor(n / 100), ch = Math.floor((n % 100) / 10), dv = n % 10;
  const ra: string[] = [];
  if (tr || du) ra.push(CHU[tr], "trăm");
  if (ch > 1) ra.push(CHU[ch], "mươi");
  else if (ch === 1) ra.push("mười");
  else if (dv && (tr || du)) ra.push("linh");
  if (dv) {
    if (dv === 1 && ch > 1) ra.push("mốt");
    else if (dv === 4 && ch > 1) ra.push("tư");
    else if (dv === 5 && ch >= 1) ra.push("lăm");
    else ra.push(CHU[dv]);
  }
  return ra.join(" ");
}

/** Đọc số tự nhiên đến hàng trăm tỉ */
export function docChu(n: number): string {
  if (n === 0) return CHU[0];
  const ten = ["", "nghìn", "triệu", "tỉ"];
  const nhom: number[] = [];
  while (n > 0) { nhom.push(n % 1000); n = Math.floor(n / 1000); }
  const ra: string[] = [];
  for (let i = nhom.length - 1; i >= 0; i--) if (nhom[i]) ra.push(`${ba(nhom[i], i < nhom.length - 1)} ${ten[i]}`.trim());
  return ra.join(" ");
}

/** Đọc số thập phân cho bằng số nguyên đã nhân và số chữ số sau dấu phẩy: 305, 2 → "ba phẩy không năm" */
export function docThapPhan(n: number, le: number): string {
  const s = String(n).padStart(le + 1, "0");
  const duoi = s.slice(-le);
  const khong = /^0*/.exec(duoi)![0].length;
  const conLai = Number(duoi);
  return [docChu(Number(s.slice(0, -le))), "phẩy", ...Array<string>(khong).fill("không"), ...(conLai ? [docChu(conLai)] : [])].join(" ");
}
