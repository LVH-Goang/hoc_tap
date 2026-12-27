/** Lời giải cho các bài mở rộng ngày 26/12/2026 của lớp 1–3 (mục B2b). Chỉ đọc đề, hình và lựa chọn. */
import { KhongDoc, PhepHong, type Q, bang, cong, q, soSanh, tinh } from "./dai-so";
import { type De, type Giai, type LoiGiai, type May, can, chonMot, dayCachDeu, gt, hinh, lienKe, mot, so, tach } from "./loi-giai";
import { datGio, tiaSo } from "./lop-1";
import { timAn } from "./tim-an";

const so1 = (x: Q) => Number(x.t);
/** Đề khớp đúng một trong các mẫu câu thì tính theo mẫu đó */
function theoMau(d: De, t: May, ds: readonly (readonly [RegExp, (t: May, ...s: Q[]) => Q])[]): Q {
  const khop = ds.flatMap(([r, f]) => { const k = r.exec(d.de); return k ? [{ f, s: k.slice(1) }] : []; });
  if (khop.length !== 1) throw new KhongDoc(`“${d.de}” khớp ${khop.length} mẫu lời văn`);
  // nhóm có tên người không phải số
  return khop[0].f(t, ...khop[0].s.filter((x) => /^\d/.test(x)).map(gt));
}
/** Các số của dãy "2, 4, 6" (ngăn hàng nghìn bằng dấu cách không ngắt nên tách theo ", " là an toàn) */
const daySo = (s: string) => s.split(", ").map(gt);
const deuBuoc = (ds: Q[], b: number) => ds.every((x, i) => !i || so1(x) - so1(ds[i - 1]) === b);
const buocHopLe = (b: number) => { if (![2, 5, 10].includes(b)) throw new Error(`VƯỢT PHẠM VI: đếm thêm ${b}, bài chỉ có 2, 5, 10`); return b; };

// ---------- lớp 1 ----------
const tachSo: Giai = (d, t) => { const [n, , a] = tach(d.de, /^Tách (\d+) (.+?) thành hai nhóm\. Một nhóm có (\d+) \2\. Nhóm kia có mấy \2\?$/); return t`${n} − ${a}`; };
const T1_10: LoiGiai = {
  gopHinh: (d, t) => { can(d, /^Gộp hai nhóm .+ được mấy/); const n = hinh(d, "dem-vat").nhom; if (n.length !== 2) throw new Error("hình phải có hai nhóm"); return t`${n[0]} + ${n[1]}`; },
  gopSo: (d, t) => { const [a, b] = tach(d.de, /^Gộp (\d+) và (\d+) được số nào\?$/); return t`${a} + ${b}`; },
  tachHinh: tachSo,
  gom: (d, t) => { const [n, a] = tach(d.de, /^Điền số còn thiếu:\n(\d+) gồm (\d+) và \?$/); return t`${n} − ${a}`; },
  chiaHai: (d, t) => {
    const [n, vat, a, vat2] = tach(d.de, /^Có (\d+) (.+?) (?:cắm|thả|xếp|bỏ|ngồi) .+? hai .+?\. .+? thứ nhất có (\d+) (.+?)\. .+? thứ hai có mấy/);
    if (vat !== vat2) throw new Error("hai câu nói hai thứ khác nhau");
    return t`${n} − ${a}`;
  },
  dungSai: (d, t) => { const [n, a, b] = tach(d.de, /^(\d+) gồm (\d+) và (\d+)\. Đúng hay sai\?$/); return bang(t`${a} + ${b}`, gt(n)); },
  capSo: (d, t) => { const [n] = tach(d.de, /^Hai số nào gộp lại được (\d+)\?$/); return chonMot(d, (x) => { const [a, b] = tach(x, /^(\d+) và (\d+)$/); return bang(t`${a} + ${b}`, gt(n)); }); },
  noiGop: (d, t) => { can(d, /số gộp được/); return d.veTrai.map((v) => { const [a, b] = tach(v, /^Gộp (\d+) và (\d+)$/); return t`${a} + ${b}`; }); },
  duMuoi: (d, t) => { can(d, /gộp lại được 10\.$/); return d.veTrai.map((v) => t`10 − ${v}`); },
  tachHaiLan: (d, t) => { const [n, a, b] = tach(d.de, /^Có (\d+) .+ chia thành ba nhóm\. Nhóm thứ nhất có (\d+) .+, nhóm thứ hai có (\d+) .+\. Nhóm thứ ba có mấy/); const x = t`${a} + ${b}`; return t`${n} − ${x}`; },
};

/** Lời văn thêm, bớt: một phép tính */
const loiThem: Giai = (d, t) => { can(d, /(cho thêm|phát thêm|tặng thêm|mua thêm) .+ có tất cả bao nhiêu/); const [a, b] = so(d, 2); return t`${a} + ${b}`; };
const loiBot: Giai = (d, t) => { can(d, /, (đã bán|đã lấy ra|đã hái|đã chia|đã dỡ xuống) .+ Còn lại bao nhiêu/); const [a, b] = so(d, 2); return t`${a} − ${b}`; };
const T1_11: LoiGiai = {
  chuc: (d, t) => { const [a, p, b] = tach(d.de, /^(\d+) chục ([+−]) (\d+) chục = \? chục$/); return p === "+" ? t`${a} + ${b}` : t`${a} − ${b}`; },
  loiThem, loiBot,
  // tính cả các lựa chọn sai để xét phạm vi đến 90
  chonPhep: (d, t) => { const [n] = tach(d.de, /^Phép tính nào có kết quả là (\d+)\?$/); const gia = d.luaChon.map((x) => t`${x}`); return chonMot(d, (x) => bang(gia[d.luaChon.indexOf(x)], gt(n))); },
};

/** Đếm liền trước, liền sau là đếm, không phải đặt tính: tính thẳng, không ghi phép (như lienKe) */
const dem = (n: string, k: number) => cong(gt(n), q(k));
const T1_12: LoiGiai = {
  lienSau: lienKe, lienTruoc: lienKe, tiaSo: (d, t) => { can(d, /^Trên tia số, dấu hỏi/); if (hinh(d, "tia-so").buoc !== 1) throw new Error("tia số phải đếm thêm 1"); return tiaSo(d, t); },
  dayTien: dayCachDeu, dayLui: dayCachDeu, dayChuc: dayCachDeu,
  oGiua: (d) => { const [a, b] = tach(d.de, /^Số nào ở giữa (\d+) và (\d+)\?$/); if (Number(b) - Number(a) !== 2) throw new Error("giữa hai số phải có đúng một số"); return dem(a, 1); },
  dungSai: (d) => { const [chieu, n, v] = tach(d.de, /^Số liền (sau|trước) của (\d+) là (\d+)\. Đúng hay sai\?$/); return bang(dem(n, chieu === "sau" ? 1 : -1), gt(v)); },
  noiLienSau: (d) => d.veTrai.map((v) => dem(tach(v, /^Liền sau của (\d+)$/)[0], 1)),
  haiBuoc: (d) => { const [n, chieu] = tach(d.de, /^Con đang ở số (\d+)\. Con đếm (thêm|bớt) hai lần, mỗi lần 1\. Con đến số nào\?$/); return dem(n, chieu === "thêm" ? 2 : -2); },
  chonDay: (d) => { const [a] = tach(d.de, /^Dãy số nào đếm thêm 1, bắt đầu từ (\d+)\?$/); return chonMot(d, (x) => { const ds = daySo(x); return bang(ds[0], gt(a)) && deuBuoc(ds, 1); }); },
};

// ---------- lớp 2 ----------
const PHEP2 = /^(\d+) ([+−]) (\d+) = (\d+)$/;
function tenTrong(phep: string): { so: string[]; ten: string[] } {
  const [, a, p, b, c] = PHEP2.exec(phep) ?? [];
  if (!c) throw new KhongDoc(`không đọc được phép tính trong “${phep}”`);
  if (!bang(tinh(`${a} ${p} ${b}`).v, gt(c))) throw new Error(`phép tính trong đề sai: ${phep}`);
  return { so: [a, b, c], ten: p === "+" ? ["Số hạng", "Số hạng", "Tổng"] : ["Số bị trừ", "Số trừ", "Hiệu"] };
}
const hoiTen: Giai = (d) => {
  const [pt, n] = tach(d.de, /^Trong phép tính (.+), số (\d+) gọi là gì\?$/), { so: s, ten } = tenTrong(pt);
  const co = new Set(ten.filter((_, i) => s[i] === n));
  if (co.size !== 1) throw new Error(`số ${n} có ${co.size} tên gọi trong phép tính`);
  return chonMot(d, (x) => co.has(x));
};
const tongHieu2: Giai = (d, t) => theoMau(d, t, [
  [/^Số hạng thứ nhất là (\d+), số hạng thứ hai là (\d+)\. Tổng là bao nhiêu\?$/, (t, a, b) => t`${a} + ${b}`],
  [/^Tính tổng của (\d+) và (\d+)\.$/, (t, a, b) => t`${a} + ${b}`],
  [/^Số bị trừ là (\d+), số trừ là (\d+)\. Hiệu là bao nhiêu\?$/, (t, a, b) => t`${a} − ${b}`],
  [/^Tính hiệu của (\d+) và (\d+)\.$/, (t, a, b) => t`${a} − ${b}`],
]);
const T2_13: LoiGiai = {
  tenCong: hoiTen, tenTru: hoiTen,
  noiTen: (d) => {
    const { so: s, ten } = tenTrong(tach(d.de, /^Trong phép tính (.+), nối mỗi số với tên gọi của nó\.$/)[0]);
    if (new Set(s).size !== 3) throw new Error("ba số phải khác nhau mới nối được");
    return d.veTrai.map((v) => { const i = s.indexOf(v); if (i < 0) throw new Error(`số ${v} không có trong phép tính`); return ten[i]; });
  },
  tongHaiSo: tongHieu2, tongCua: tongHieu2, hieuHaiSo: tongHieu2, hieuCua: tongHieu2,
  chonPhep: (d) => {
    const [a, b] = tach(d.de, /^Phép tính nào có số bị trừ là (\d+), số trừ là (\d+)\?$/);
    return chonMot(d, (x) => x === `${a} − ${b}`);
  },
  dungSai: (d) => {
    const [pt, k, v] = tach(d.de, /^Trong phép tính (.+), (số bị trừ|số trừ|hiệu) là (\d+)\. Đúng hay sai\?$/), { so: s, ten } = tenTrong(pt);
    const i = ten.findIndex((x) => x.toLowerCase() === k);
    if (i < 0) throw new KhongDoc(`phép tính không có ${k}`);
    return s[i] === v;
  },
  soSanh: (d, t) => {
    const [a, b, c, e] = tach(d.de, /^Chọn dấu thích hợp:\nTổng của (\d+) và (\d+) \? Hiệu của (\d+) và (\d+)$/);
    const k = soSanh(t`${a} + ${b}`, t`${c} − ${e}`);
    return k > 0 ? ">" : k < 0 ? "<" : "=";
  },
  thanhPhan: (d, t) => { const [a, b, k] = tach(d.de, /^Số bị trừ là (\d+), số trừ là (\d+)\. Lấy hiệu cộng thêm (\d+) được bao nhiêu\?$/); const h = t`${a} − ${b}`; return t`${h} + ${k}`; },
};

const DON_HANG = { "trăm": 100n } as const;
const T2_14: LoiGiai = {
  demTram: (d, t) => {
    const [a, p, b] = tach(d.de, /^(\d+) trăm ([+−]) (\d+) trăm = \? trăm$/), x = q(BigInt(a) * DON_HANG["trăm"]), y = q(BigInt(b) * DON_HANG["trăm"]);
    const k = p === "+" ? t`${x} + ${y}` : t`${x} − ${y}`;
    return q(k.t, k.m * DON_HANG["trăm"]);
  },
  loiVan: (d, t) => {
    can(d, /, (người ta thả thêm|xe chở đến thêm|bác trồng thêm|đã bán|đã cho mượn) /);
    const [a, b] = so(d, 2);
    return mot(d, /thêm .+ Lúc này có tất cả bao nhiêu/, /(đã bán|đã cho mượn) .+ Còn lại bao nhiêu/) ? t`${a} + ${b}` : t`${a} − ${b}`;
  },
};

/** Dãy đếm thêm b có đúng một ô trống, b ghi ở đầu đề */
const dayDem: Giai = (d, t) => {
  const b = buocHopLe(Number(tach(d.de, /^Đếm thêm (\d+)\. Điền số còn thiếu:\n/)[0])), x = dayCachDeu(d, t) as Q;
  if (!deuBuoc(d.cuoi.split(", ").map((s) => (s === "?" ? x : gt(s))), b)) throw new Error(`dãy không đếm thêm ${b}`);
  return x;
};
const T2_15: LoiGiai = {
  cuoiDay: dayDem, giuaDay: dayDem, dauDay: dayDem,
  tiaSo: (d, t) => { const b = buocHopLe(Number(tach(d.de, /^Trên tia số, mỗi vạch đếm thêm (\d+)\. Dấu hỏi/)[0])); if (hinh(d, "tia-so").buoc !== b) throw new Error("tia số không đếm như đề"); return tiaSo(d, t); },
  soTiep: (d, t) => { const [b, n] = tach(d.de, /^Đếm thêm (\d+)\. Số đứng ngay sau (\d+) là số nào\?$/); buocHopLe(Number(b)); return t`${n} + ${b}`; },
  dungSai: (d) => { const [b, s] = tach(d.de, /^Dãy số này đếm thêm (\d+)\. Đúng hay sai\?\n(.+)$/); return deuBuoc(daySo(s), buocHopLe(Number(b))); },
  demThem: (d, t) => {
    const [n, b, k] = tach(d.de, /^Bắt đầu từ (\d+), đếm thêm (\d+) liên tiếp (\d+) lần\. Con đến số nào\?$/);
    buocHopLe(Number(b));
    let x = gt(n);
    for (let i = 0; i < Number(k); i++) x = t`${x} + ${b}`;
    return x;
  },
  buocNao: (d, t) => {
    const ds = daySo(tach(d.de, /^Dãy số (.+) đếm thêm mấy\?$/)[0]), b = t`${ds[1]} − ${ds[0]}`;
    if (!deuBuoc(ds, so1(b))) throw new Error("dãy không cách đều");
    buocHopLe(so1(b));
    return b;
  },
  xepDay: (d) => {
    const b = buocHopLe(Number(tach(d.de, /^Chạm các số theo thứ tự đếm thêm (\d+)\.$/)[0]));
    const xep = [...d.luaChon].sort((a, c) => soSanh(gt(a), gt(c)));
    if (!deuBuoc(xep.map(gt), b)) throw new Error(`các thẻ không đếm thêm ${b}`);
    return xep;
  },
  noiSo: (d, t) => { const b = buocHopLe(Number(tach(d.de, /^Đếm thêm (\d+)\. Nối mỗi số với số đứng ngay sau nó\.$/)[0])); return d.veTrai.map((v) => t`${tach(v, /^Sau (\d+)$/)[0]} + ${b}`); },
};

// ---------- lớp 3 ----------
/** Tên trong quy tắc "Lấy … …" và giá trị của chúng ở hai bộ số thử của từng dạng */
const TEN_TP = ["số bị chia", "số bị trừ", "số hạng kia", "thừa số kia", "số chia", "số trừ", "tổng", "hiệu", "tích", "thương"];
const VIEC: Record<string, (a: number, b: number) => number> = { "cộng với": (a, b) => a + b, "trừ đi": (a, b) => a - b, "nhân với": (a, b) => a * b, "chia cho": (a, b) => a / b };
/** [các số đã biết theo tên, số cần tìm] */
const THU_QT: Record<string, [Record<string, number>, number][]> = {
  "số hạng": [[{ "tổng": 137, "số hạng kia": 37 }, 100], [{ "tổng": 911, "số hạng kia": 259 }, 652]],
  "số bị trừ": [[{ "hiệu": 63, "số trừ": 37 }, 100], [{ "hiệu": 511, "số trừ": 259 }, 770]],
  "số trừ": [[{ "số bị trừ": 100, "hiệu": 37 }, 63], [{ "số bị trừ": 911, "hiệu": 259 }, 652]],
  "thừa số": [[{ "tích": 21, "thừa số kia": 3 }, 7], [{ "tích": 72, "thừa số kia": 8 }, 9]],
  "số bị chia": [[{ "thương": 7, "số chia": 3 }, 21], [{ "thương": 9, "số chia": 8 }, 72]],
  "số chia": [[{ "số bị chia": 21, "thương": 3 }, 7], [{ "số bị chia": 72, "thương": 8 }, 9]],
};
function quyTacDung(cau: string, ten: string): boolean {
  const re = new RegExp(`^Lấy (${TEN_TP.join("|")}) (${Object.keys(VIEC).join("|")}) (${TEN_TP.join("|")})$`);
  const [a, v, b] = tach(cau, re);
  return THU_QT[ten].every(([bien, x]) => a in bien && b in bien && VIEC[v](bien[a], bien[b]) === x);
}
/** Câu đố "một số cộng với…" viết lại thành phép tính có dấu ? */
const CAU_DO: [RegExp, (a: string, c: string) => string][] = [
  [/^Một số cộng với (\d+) thì được (\d+)\. Số đó là bao nhiêu\?$/, (a, c) => `? + ${a} = ${c}`],
  [/^Một số trừ đi (\d+) thì còn (\d+)\. Số đó là bao nhiêu\?$/, (a, c) => `? − ${a} = ${c}`],
  [/^Lấy (\d+) trừ đi một số thì còn (\d+)\. Số đó là bao nhiêu\?$/, (a, c) => `${a} − ? = ${c}`],
  [/^Một số nhân với (\d+) thì được (\d+)\. Số đó là bao nhiêu\?$/, (a, c) => `? × ${a} = ${c}`],
  [/^Một số chia cho (\d+) thì được (\d+)\. Số đó là bao nhiêu\?$/, (a, c) => `? : ${a} = ${c}`],
  [/^Lấy (\d+) chia cho một số thì được (\d+)\. Số đó là bao nhiêu\?$/, (a, c) => `${a} : ? = ${c}`],
];
const T3_15: LoiGiai = {
  quyTac: (d, t) => {
    const [pt, ten] = tach(d.de, /^Cho (.+?)\. Muốn tìm (số hạng|số bị trừ|số trừ|thừa số|số bị chia|số chia) chưa biết ở chỗ dấu \?, ta làm thế nào\?$/), an = timAn(pt, t);
    if (an.ten !== ten) throw new Error(`dấu ? là ${an.ten} mà đề gọi là ${ten}`);
    return chonMot(d, (x) => quyTacDung(x, an.ten));
  },
  loiNoi: (d, t) => {
    const k = CAU_DO.flatMap(([r, f]) => { const m = r.exec(d.de); return m ? [f(m[1], m[2])] : []; });
    if (k.length !== 1) throw new KhongDoc(`câu đố khớp ${k.length} dạng`);
    return timAn(k[0], t).x;
  },
  loiVan: (d, t) => theoMau(d, t, [
    [/Bán đi (\d+) quả thì còn lại (\d+) quả\. Lúc đầu cửa hàng có bao nhiêu quả cam\?$/, (t, a, r) => t`${r} + ${a}`],
    [/^Thư viện có (\d+) quyển sách\. Sau khi mua thêm một số quyển thì thư viện có (\d+) quyển\. Thư viện đã mua thêm bao nhiêu/, (t, a, c) => t`${c} − ${a}`],
    [/^Một cửa hàng có (\d+) kg gạo\. Sau khi bán, cửa hàng còn (\d+) kg\. Cửa hàng đã bán bao nhiêu/, (t, c, a) => t`${c} − ${a}`],
    [/^Có (\d+) hộp bánh như nhau, tất cả (\d+) cái bánh\. Mỗi hộp có bao nhiêu/, (t, k, n) => t`${n} : ${k}`],
    [/^Cô giáo chia một số quyển vở đều cho (\d+) bạn, mỗi bạn được (\d+) quyển\. Cô đã chia bao nhiêu/, (t, k, n) => t`${n} × ${k}`],
    [/^Xếp (\d+) cái ghế thành các hàng, mỗi hàng (\d+) cái\. Xếp được bao nhiêu hàng/, (t, n, m) => t`${n} : ${m}`],
    [/buổi sáng may được (\d+) chiếc khẩu trang, cả ngày may được (\d+) chiếc khẩu trang\. Buổi chiều xưởng may được bao nhiêu/, (t, a, c) => t`${c} − ${a}`],
  ]),
  chonPhep: (d, t) => {
    const an = timAn(tach(d.de, /^Để tìm số ở chỗ dấu \? trong (.+), con làm phép tính nào\?$/)[0], t);
    return chonMot(d, (x) => { try { return bang(tinh(x).v, an.x); } catch (e) { if (e instanceof PhepHong) return false; throw e; } });
  },
};

const gap: Giai = (d, t) => theoMau(d, t, [
  [/^Gấp (\d+) lên (\d+) lần được số nào\?$/, (t, a, k) => t`${a} × ${k}`],
  [/^Đoạn AB dài (\d+) cm\. Đoạn CD dài gấp (\d+) lần đoạn AB\. Đoạn CD dài bao nhiêu xăng-ti-mét\?$/, (t, a, k) => t`${a} × ${k}`],
  [/^(\S+) có (\d+) nhãn vở\. Số nhãn vở của chị gấp (\d+) lần số nhãn vở của \1\. Chị có bao nhiêu nhãn vở\?$/, (t, a, k) => t`${a} × ${k}`],
  [/^Buổi sáng cửa hàng bán được (\d+) kg đường\. Buổi chiều bán được gấp (\d+) lần buổi sáng\. Buổi chiều bán được bao nhiêu/, (t, a, k) => t`${a} × ${k}`],
  [/^Con ngỗng nặng (\d+) kg\. Con lợn nặng gấp (\d+) lần con ngỗng\. Con lợn nặng bao nhiêu/, (t, a, k) => t`${a} × ${k}`],
  [/^Đoạn dây xanh dài (\d+) m\. Đoạn dây đỏ dài gấp (\d+) lần đoạn dây xanh\. Đoạn dây đỏ dài bao nhiêu/, (t, a, k) => t`${a} × ${k}`],
  [/^(\S+) hái được (\d+) quả cam\. Mẹ hái được gấp (\d+) lần \1\. Mẹ hái được bao nhiêu/, (t, a, k) => t`${a} × ${k}`],
  [/^Lớp 3A trồng được (\d+) cây\. Lớp 5A trồng được gấp (\d+) lần lớp 3A\. Lớp 5A trồng được bao nhiêu/, (t, a, k) => t`${a} × ${k}`],
]);
const giam: Giai = (d, t) => theoMau(d, t, [
  [/^Giảm (\d+) đi (\d+) lần được số nào\?$/, (t, s, k) => t`${s} : ${k}`],
  [/^(\S+) có (\d+) viên bi\. Sau khi chơi, số bi giảm đi (\d+) lần\. \1 còn lại bao nhiêu/, (t, s, k) => t`${s} : ${k}`],
  [/^Tấm vải thứ nhất dài (\d+) m\. Độ dài tấm vải thứ hai bằng độ dài tấm thứ nhất giảm đi (\d+) lần\. Tấm thứ hai dài bao nhiêu/, (t, s, k) => t`${s} : ${k}`],
  [/^Đi bộ từ nhà đến trường hết (\d+) phút\. Đi xe đạp thì thời gian giảm đi (\d+) lần\. Đi xe đạp hết bao nhiêu/, (t, s, k) => t`${s} : ${k}`],
  [/^Tuần trước thùng có (\d+) quả trứng\. Tuần này số trứng giảm đi (\d+) lần\. Tuần này thùng có bao nhiêu/, (t, s, k) => t`${s} : ${k}`],
  [/^Một bao gạo nặng (\d+) kg\. Sau khi dùng, số gạo giảm đi (\d+) lần\. Bao còn lại bao nhiêu/, (t, s, k) => t`${s} : ${k}`],
  [/^Kho có (\d+) thùng sữa\. Sau một tuần, số thùng sữa giảm đi (\d+) lần\. Kho còn bao nhiêu/, (t, s, k) => t`${s} : ${k}`],
]);
const soLan: Giai = (d, t) => {
  const chia = (t: May, s: Q, a: Q) => { const k = t`${s} : ${a}`; if (k.m !== 1n || k.t < 2n) throw new Error("số lớn không gấp số bé một số lần"); return k; };
  return theoMau(d, t, [
    [/^Số (\d+) gấp mấy lần số (\d+)\?$/, chia],
    [/^Bố (\d+) tuổi, con (\d+) tuổi\. Tuổi bố gấp mấy lần tuổi con\?$/, chia],
    [/^Sợi dây thứ nhất dài (\d+) m, sợi dây thứ hai dài (\d+) m\. Sợi thứ nhất dài gấp mấy lần sợi thứ hai\?$/, chia],
    [/^Vườn có (\d+) cây cam và (\d+) cây bưởi\. Số cây cam gấp mấy lần số cây bưởi\?$/, chia],
    [/^Con lợn nặng (\d+) kg, con ngỗng nặng (\d+) kg\. Con lợn nặng gấp mấy lần con ngỗng\?$/, chia],
    [/^Thùng to đựng (\d+) lít nước, thùng nhỏ đựng (\d+) lít nước\. Thùng to đựng gấp mấy lần thùng nhỏ\?$/, chia],
    [/^Hộp đỏ có (\d+) chiếc bút, hộp xanh có (\d+) chiếc bút\. Số bút hộp đỏ gấp mấy lần hộp xanh\?$/, chia],
    [/^(\S+) có (\d+) que tính, (\S+) có (\d+) que tính\. Số que tính của \1 gấp mấy lần số que tính của \3\?$/, chia],
  ]);
};
const T3_16: LoiGiai = {
  gapSo: gap, soDo: gap, gapLoi: gap, giamSo: giam, giamLoi: giam, soLanSo: soLan, soLanLoi: soLan, haiBen: soLan,
  themHayGap: (d) => {
    const gapLan = /^Phép tính nào cho biết "gấp (\d+) lên (\d+) lần"\?$/.exec(d.de), them = /^Phép tính nào cho biết "thêm (\d+) đơn vị vào (\d+)"\?$/.exec(d.de);
    if (!gapLan === !them) throw new KhongDoc("đề phải là gấp lên hoặc thêm vào");
    const dung = gapLan ? `${gapLan[1]} × ${gapLan[2]}` : `${them![2]} + ${them![1]}`;
    return chonMot(d, (x) => x === dung);
  },
  dungSai: (d, t) => {
    const g = /^Gấp (\d+) lên (\d+) lần được (\d+)\. Đúng hay sai\?$/.exec(d.de), m = /^Giảm (\d+) đi (\d+) lần được (\d+)\. Đúng hay sai\?$/.exec(d.de);
    if (g) return bang(t`${g[1]} × ${g[2]}`, gt(g[3]));
    if (m) return bang(t`${m[1]} : ${m[2]}`, gt(m[3]));
    throw new KhongDoc("không phải câu gấp hay giảm");
  },
  timGoc: (d, t) => theoMau(d, t, [
    [/^Một số gấp lên (\d+) lần thì được (\d+)\. Số đó là số nào\?$/, (t, k, n) => t`${n} : ${k}`],
    [/^Một số giảm đi (\d+) lần thì được (\d+)\. Số đó là số nào\?$/, (t, k, n) => t`${n} × ${k}`],
  ]),
  noiCau: (d, t) => d.veTrai.map((v) => {
    const g = /^Gấp (\d+) lên (\d+) lần$/.exec(v);
    if (g) return t`${g[1]} × ${g[2]}`;
    const [n, k] = tach(v, /^Giảm (\d+) đi (\d+) lần$/);
    return t`${n} : ${k}`;
  }),
};

/** Phút trong nửa ngày của "7 giờ 5 phút" hay "8 giờ kém 10 phút" */
function phutCua(s: string): number {
  const k = /^(\d+) giờ(?: (\d+) phút)?$/.exec(s), m = /^(\d+) giờ kém (\d+) phút$/.exec(s);
  if (!k && !m) throw new KhongDoc(`“${s}” không phải cách đọc giờ`);
  const g = Number((k ?? m!)[1]), p = k ? Number(k[2] ?? 0) : -Number(m![2]);
  if (g < 1 || g > 12 || Math.abs(p) > 59) throw new Error(`giờ lạ “${s}”`);
  return ((g % 12) * 60 + p + 720) % 720;
}
const chonGio = (d: De, v: number) => chonMot(d, (x) => phutCua(x) === v);
const docDongHo: Giai = (d) => { can(d, /[Đđ]ồng hồ.+mấy giờ\?$|Bây giờ là mấy giờ\?$/); const h = hinh(d, "dong-ho"); return chonGio(d, (h.gio % 12) * 60 + h.phut); };
const T3_17: LoiGiai = {
  gioNam: docDongHo, gioPhut: docDongHo,
  demTien: (d, t) => { can(d, /^Có tất cả bao nhiêu tiền\?$/); return t`${hinh(d, "tien").to.join(" + ")}`; },
  datGio,
  gioKem: (d) => {
    const [gio] = tach(d.de, /^(.+?) còn gọi là mấy giờ kém mấy phút\?$/);
    return chonMot(d, (x) => { const k = /kém (\d+) phút$/.exec(x); return !!k && Number(k[1]) < 30 && phutCua(x) === phutCua(gio); });
  },
  mua: (d, t) => { can(d, /mua một .+ giá .+ và một .+ giá .+ phải trả tất cả bao nhiêu tiền\?$/); const [a, b] = so(d, 2); return t`${a} + ${b}`; },
  traLai: (d, t) => { can(d, /mua một .+ giá .+ đưa cho cô bán hàng .+ Cô trả lại .+ bao nhiêu tiền\?$/); const [g, c] = so(d, 2); return t`${c} − ${g}`; },
  muaTraLai: (d, t) => { can(d, /mua một .+ giá .+ và một .+ giá .+ đưa .+ được trả lại bao nhiêu tiền\?$/); const [a, b, c] = so(d, 3), x = t`${a} + ${b}`; return t`${c} − ${x}`; },
  conThieu: (d, t) => { can(d, /^\S+ có .+ muốn mua một .+ giá .+ còn thiếu bao nhiêu tiền\?$/); const [co, g] = so(d, 2); return t`${g} − ${co}`; },
  phutSau: (d, t) => {
    const [g, p, k] = tach(d.de, /^Bây giờ là (\d+) giờ (\d+) phút\. (\d+) phút nữa là mấy giờ\?$/);
    return chonGio(d, (Number(g) % 12) * 60 + so1(t`${p} + ${k}`));
  },
  baoLau: (d, t) => {
    const [g, p, g2, p2] = tach(d.de, /lúc (\d+) giờ (\d+) phút và làm xong lúc (\d+) giờ (\d+) phút\. .+ trong bao nhiêu phút\?$/);
    if (g !== g2) throw new Error("đã sang giờ khác");
    return t`${p2} − ${p}`;
  },
  noiGio: (d) => d.veTrai.map((v) => { const ds = d.luaChon.filter((x) => phutCua(x) === phutCua(v)); if (ds.length !== 1) throw new Error(`“${v}” khớp ${ds.length} cách đọc`); return ds[0]; }),
};

export const MO_RONG_123: Record<string, LoiGiai> = {
  "T1-10": T1_10, "T1-11": T1_11, "T1-12": T1_12, "T2-13": T2_13, "T2-14": T2_14, "T2-15": T2_15, "T3-15": T3_15, "T3-16": T3_16, "T3-17": T3_17,
};
