/**
 * Vẽ mã QR bằng SVG, tự viết (không dùng thư viện). Chế độ byte (UTF-8), phiên bản 1 đến 10, mức sửa lỗi M rồi L.
 * Chuỗi quá dài cho phiên bản 10 thì không vẽ, trả null: màn hình phải hiện lời thay thế (số tài khoản, mã đơn).
 * Cách làm theo chuẩn ISO/IEC 18004: mã hoá, chia khối, sinh mã sửa lỗi Reed-Solomon trên GF(256), đặt module, chọn mặt nạ điểm phạt thấp nhất.
 */
import { useMemo } from "react";

// ---------- Trường GF(256), đa thức sinh x^8+x^4+x^3+x^2+1 ----------
const MU = new Uint8Array(512), LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) { MU[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  for (let i = 255; i < 512; i++) MU[i] = MU[i - 255];
}
const nhanGF = (a: number, b: number) => (a && b ? MU[LOG[a] + LOG[b]] : 0);

function daThucSinh(n: number): number[] {
  let g = [1];
  for (let i = 0; i < n; i++) {
    const kq = new Array<number>(g.length + 1).fill(0);
    for (let j = 0; j < g.length; j++) { kq[j] ^= g[j]; kq[j + 1] ^= nhanGF(g[j], MU[i]); }
    g = kq;
  }
  return g;
}
/** Phần dư của đa thức dữ liệu chia cho đa thức sinh: các byte sửa lỗi */
function maSuaLoi(du: number[], n: number): number[] {
  const g = daThucSinh(n), r = new Array<number>(n).fill(0);
  for (const d of du) {
    const f = d ^ r[0];
    r.shift(); r.push(0);
    if (f) for (let i = 0; i < n; i++) r[i] ^= nhanGF(g[i + 1], f);
  }
  return r;
}

// ---------- Bảng theo phiên bản: [byte sửa lỗi mỗi khối, số khối nhóm 1, byte dữ liệu mỗi khối nhóm 1, số khối nhóm 2, byte dữ liệu mỗi khối nhóm 2] ----------
type Khoi = [number, number, number, number, number];
const BANG: Record<"M" | "L", Khoi[]> = {
  L: [[7, 1, 19, 0, 0], [10, 1, 34, 0, 0], [15, 1, 55, 0, 0], [20, 1, 80, 0, 0], [26, 1, 108, 0, 0], [18, 2, 68, 0, 0], [20, 2, 78, 0, 0], [24, 2, 97, 0, 0], [30, 2, 116, 0, 0], [18, 2, 68, 2, 69]],
  M: [[10, 1, 16, 0, 0], [16, 1, 28, 0, 0], [26, 1, 44, 0, 0], [18, 2, 32, 0, 0], [24, 2, 43, 0, 0], [16, 4, 27, 0, 0], [18, 4, 31, 0, 0], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44]],
};
const CANH_CHINH = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
const BIT_MUC = { L: 1, M: 0 } as const;
const tongDuLieu = (k: Khoi) => k[1] * k[2] + k[3] * k[4];

function demBitDem(phienBan: number) { return phienBan <= 9 ? 8 : 16; }

/** Ghép bit: chế độ byte, số byte, dữ liệu, đuôi, đệm cho đủ chỗ */
function bitDuLieu(byte: Uint8Array, phienBan: number, tongBit: number): number[] {
  const bit: number[] = [];
  const them = (v: number, n: number) => { for (let i = n - 1; i >= 0; i--) bit.push((v >>> i) & 1); };
  them(0b0100, 4);
  them(byte.length, demBitDem(phienBan));
  for (const b of byte) them(b, 8);
  them(0, Math.min(4, tongBit - bit.length));
  while (bit.length % 8) bit.push(0);
  for (let pad = 0xec; bit.length < tongBit; pad ^= 0xec ^ 0x11) them(pad, 8);
  return bit;
}

/** Chia khối, thêm byte sửa lỗi rồi xen kẽ theo đúng thứ tự chuẩn */
function xenKe(duLieu: number[], k: Khoi): number[] {
  const khoi: number[][] = [];
  let vt = 0;
  for (let g = 0; g < 2; g++) {
    const soKhoi = g === 0 ? k[1] : k[3], dai = g === 0 ? k[2] : k[4];
    for (let i = 0; i < soKhoi; i++) { khoi.push(duLieu.slice(vt, vt + dai)); vt += dai; }
  }
  const sua = khoi.map((d) => maSuaLoi(d, k[0]));
  const kq: number[] = [];
  const dongMax = Math.max(...khoi.map((d) => d.length));
  for (let i = 0; i < dongMax; i++) for (const d of khoi) if (i < d.length) kq.push(d[i]);
  for (let i = 0; i < k[0]; i++) for (const s of sua) kq.push(s[i]);
  return kq;
}

// ---------- Ma trận ----------
const MAT_NA: ((r: number, c: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => ((((r + c) % 2) + ((r * c) % 3)) % 2) === 0,
];

const lay = (v: number, i: number) => ((v >>> i) & 1) === 1;

function dungKhung(phienBan: number) {
  const n = 17 + 4 * phienBan;
  const den: boolean[][] = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  const coDinh: boolean[][] = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  /** x là cột, y là hàng */
  const dat = (x: number, y: number, d: boolean) => { if (x >= 0 && y >= 0 && x < n && y < n) { den[y][x] = d; coDinh[y][x] = true; } };

  // Đường kẻ chấm xen kẽ
  for (let i = 0; i < n; i++) { dat(6, i, i % 2 === 0); dat(i, 6, i % 2 === 0); }
  // Ba ô vuông định vị cùng viền trắng
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const kc = Math.max(Math.abs(dx), Math.abs(dy));
      dat(cx + dx, cy + dy, kc !== 2 && kc !== 4);
    }
  }
  // Ô căn chỉnh
  const vt = CANH_CHINH[phienBan - 1];
  for (let a = 0; a < vt.length; a++) for (let b = 0; b < vt.length; b++) {
    if ((a === 0 && b === 0) || (a === 0 && b === vt.length - 1) || (a === vt.length - 1 && b === 0)) continue;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) dat(vt[a] + dx, vt[b] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }
  // Chỗ chứa thông tin định dạng (ghi thật sau khi chọn mặt nạ)
  veDinhDang(dat, n, 0, 0);
  // Thông tin phiên bản (từ 7)
  if (phienBan >= 7) {
    let r = phienBan;
    for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
    const bits = (phienBan << 12) | r;
    for (let i = 0; i < 18; i++) {
      const a = n - 11 + (i % 3), b = Math.floor(i / 3);
      dat(a, b, lay(bits, i)); dat(b, a, lay(bits, i));
    }
  }
  return { n, den, coDinh, dat };
}

function veDinhDang(dat: (x: number, y: number, d: boolean) => void, n: number, mucSua: number, matNa: number) {
  const du = (mucSua << 3) | matNa;
  let r = du;
  for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
  const bits = ((du << 10) | r) ^ 0x5412;
  for (let i = 0; i <= 5; i++) dat(8, i, lay(bits, i));
  dat(8, 7, lay(bits, 6)); dat(8, 8, lay(bits, 7)); dat(7, 8, lay(bits, 8));
  for (let i = 9; i < 15; i++) dat(14 - i, 8, lay(bits, i));
  for (let i = 0; i < 8; i++) dat(n - 1 - i, 8, lay(bits, i));
  for (let i = 8; i < 15; i++) dat(8, n - 15 + i, lay(bits, i));
  dat(8, n - 8, true);
}

function diemPhat(m: boolean[][]): number {
  const n = m.length;
  let p = 0;
  // Dãy cùng màu từ 5 ô, và mẫu giống ô định vị (1:1:3:1:1 kèm 4 ô trắng)
  const MAU_A = [true, false, true, true, true, false, true, false, false, false, false];
  const MAU_B = [false, false, false, false, true, false, true, true, true, false, true];
  const xet = (dong: boolean[]) => {
    let chay = 1;
    for (let i = 1; i <= dong.length; i++) {
      if (i < dong.length && dong[i] === dong[i - 1]) chay++;
      else { if (chay >= 5) p += 3 + chay - 5; chay = 1; }
    }
    for (let i = 0; i + 11 <= dong.length; i++) {
      let a = true, b = true;
      for (let j = 0; j < 11; j++) { if (dong[i + j] !== MAU_A[j]) a = false; if (dong[i + j] !== MAU_B[j]) b = false; }
      if (a || b) p += 40;
    }
  };
  for (let y = 0; y < n; y++) { xet(m[y]); xet(m.map((h) => h[y])); }
  let toi = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (m[y][x]) toi++;
    if (x < n - 1 && y < n - 1 && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3;
  }
  p += 10 * Math.floor(Math.abs((toi * 100) / (n * n) - 50) / 5);
  return p;
}

/** Trả ma trận (true là ô tối) hoặc null nếu chuỗi dài quá phiên bản 10 */
export function taoMaQR(noiDung: string): boolean[][] | null {
  const byte = new TextEncoder().encode(noiDung);
  for (const muc of ["M", "L"] as const) {
    for (let pb = 1; pb <= 10; pb++) {
      const k = BANG[muc][pb - 1];
      const tongByte = tongDuLieu(k);
      if (4 + demBitDem(pb) + byte.length * 8 > tongByte * 8) continue;
      const bit = bitDuLieu(byte, pb, tongByte * 8);
      const du: number[] = [];
      for (let i = 0; i < bit.length; i += 8) du.push(parseInt(bit.slice(i, i + 8).join(""), 2));
      const tat = xenKe(du, k);
      const luong: number[] = [];
      for (const b of tat) for (let i = 7; i >= 0; i--) luong.push((b >>> i) & 1);

      const { n, den, coDinh } = dungKhung(pb);
      // Đặt dữ liệu theo từng cặp cột, đi lên rồi đi xuống, bỏ cột 6
      let vtBit = 0, len = true;
      for (let c = n - 1; c > 0; c -= 2) {
        if (c === 6) c = 5;
        for (let i = 0; i < n; i++) {
          const y = len ? n - 1 - i : i;
          for (let dx = 0; dx < 2; dx++) {
            const x = c - dx;
            if (!coDinh[y][x]) den[y][x] = vtBit < luong.length ? luong[vtBit++] === 1 : false;
          }
        }
        len = !len;
      }
      // Chọn mặt nạ điểm phạt thấp nhất
      let tot: boolean[][] | null = null, diemTot = Infinity, matNaTot = 0;
      for (let mn = 0; mn < 8; mn++) {
        const m = den.map((h, y) => h.map((o, x) => (coDinh[y][x] ? o : o !== MAT_NA[mn](y, x))));
        const d = diemPhat(m);
        if (d < diemTot) { diemTot = d; tot = m; matNaTot = mn; }
      }
      veDinhDang((x, y, d) => { tot![y][x] = d; }, n, BIT_MUC[muc], matNaTot);
      return tot;
    }
  }
  return null;
}

/** Mã QR dạng SVG: ô tối màu mực trên nền sáng, có viền trắng 4 ô như chuẩn yêu cầu */
export function MaQR({ noiDung, nhan, co = 240 }: { noiDung: string; nhan: string; co?: number }) {
  const m = useMemo(() => taoMaQR(noiDung), [noiDung]);
  if (!m) return null;
  const n = m.length, le = 4;
  let d = "";
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (!m[y][x]) continue;
      let dai = 1;
      while (x + dai < n && m[y][x + dai]) dai++;
      d += `M${x + le} ${y + le}h${dai}v1h-${dai}z`;
      x += dai - 1;
    }
  }
  return (
    <svg className="ma-qr" width={co} height={co} viewBox={`0 0 ${n + 2 * le} ${n + 2 * le}`} role="img" aria-label={nhan} shapeRendering="crispEdges">
      <rect width={n + 2 * le} height={n + 2 * le} fill="#FFFFFF" />
      <path d={d} fill="#16211D" />
    </svg>
  );
}
