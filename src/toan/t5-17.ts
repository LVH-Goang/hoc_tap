import { type May, boSinh, chon, dien, dungSai, noi, raSo, ten, vs, type Sai } from "./cong-cu";
import { giaiToan } from "./giai-toan";

/** Hai đơn vị liền nhau; he: một đơn vị lớn bằng bao nhiêu đơn vị bé */
const CAP = [{ lon: "giờ", be: "phút", he: 60 }, { lon: "phút", be: "giây", he: 60 }, { lon: "ngày", be: "giờ", he: 24 }] as const;
type Cap = (typeof CAP)[number];
const capNao = (r: May): Cap => r.chon([CAP[0], CAP[0], CAP[1], CAP[1], CAP[2]]);
/** Viết số đo từ tổng số đơn vị bé: 135 phút thành "2 giờ 15 phút" */
const viet = (n: number, c: Cap) => { const l = Math.floor(n / c.he), b = n % c.he; return [l ? `${l} ${c.lon}` : "", b ? `${b} ${c.be}` : ""].filter(Boolean).join(" "); };
const tho = (l: number, b: number, c: Cap) => `${l} ${c.lon} ${b} ${c.be}`;
/** Chọn số đo: bỏ mọi lựa chọn sai có giá trị bằng đáp án, như 3 giờ 75 phút và 4 giờ 15 phút */
const chonDo = (r: May, de: string, dung: number, c: Cap, sai: readonly (readonly [l: number, b: number, lyDo: string])[], giaiThich: string[]) => {
  const ds: Sai[] = sai.filter(([l, b]) => l >= 0 && b >= 0 && l + b > 0 && l * c.he + b !== dung).map(([l, b, ly]) => [l && b ? tho(l, b, c) : l ? `${l} ${c.lon}` : `${b} ${c.be}`, ly]);
  const them: Sai[] = r.xao([dung + c.he, dung - c.he, dung + 10, dung - 10, dung + 5]).filter((x) => x > 0).map((x) => [viet(x, c), "Con tính lại từng đơn vị nhé."]);
  // Hai lựa chọn viết khác nhau mà cùng giá trị thì chỉ giữ cái đầu
  const giaTri = (s: string | number) => [...String(s).matchAll(/(\d+) (\S+)/g)].reduce((t, [, n, d]) => t + Number(n) * (d === c.lon ? c.he : 1), 0), co = new Set<number>();
  const loc = [...ds, ...them].filter(([x]) => !co.has(giaTri(x)) && co.add(giaTri(x)));
  return chon(r, de, viet(dung, c), loc, giaiThich);
};
/** Hai số đo để cộng; nho: tổng đơn vị bé có đủ một đơn vị lớn */
const cong = (r: May, c: Cap, nho: boolean, max = 9) => r.lap(() => [r.so(1, max), r.so(3, c.he - 2), r.so(1, max), r.so(3, c.he - 2)] as const, ([, x, , y]) => (nho ? x + y >= c.he : x + y < c.he));
/** Hai số đo để trừ; muon: phải đổi một đơn vị lớn */
const tru = (r: May, c: Cap, muon: boolean, max = 9) => r.lap(() => [r.so(2, max), r.so(3, c.he - 2), r.so(1, max - 1), r.so(3, c.he - 2)] as const, ([l1, x, l2, y]) => (muon ? x < y && l1 > l2 : x > y && l1 >= l2 + 1));
const giaiCong = ([l1, x, l2, y]: readonly number[], c: Cap) => { const l = l1 + l2, b = x + y; return [`Cộng ${c.lon} với ${c.lon}, ${c.be} với ${c.be}. Phần ${c.be} đủ ${c.he} thì đổi ra ${c.lon}.`, `${l1} + ${l2} = ${l} (${c.lon}); ${x} + ${y} = ${b} (${c.be})`, b >= c.he ? `${b} ${c.be} = ${viet(b, c)}, nên kết quả là ${viet(l * c.he + b, c)}.` : `${b} bé hơn ${c.he} nên không phải đổi. Kết quả là ${tho(l, b, c)}.`]; };
const giaiTru = ([l1, x, l2, y]: readonly number[], c: Cap) => {
  const kq = (l1 - l2) * c.he + x - y;
  return x < y ? [`${x} ${c.be} không trừ được ${y} ${c.be}, nên đổi 1 ${c.lon} = ${c.he} ${c.be}.`, `${tho(l1, x, c)} = ${tho(l1 - 1, x + c.he, c)}`, `${x + c.he} − ${y} = ${x + c.he - y} (${c.be}); ${l1 - 1} − ${l2} = ${l1 - 1 - l2} (${c.lon}). Kết quả là ${viet(kq, c)}.`]
    : [`Trừ ${c.lon} với ${c.lon}, ${c.be} với ${c.be}.`, `${x} − ${y} = ${x - y} (${c.be}); ${l1} − ${l2} = ${l1 - l2} (${c.lon}). Kết quả là ${viet(kq, c)}.`];
};
const giaiNhan = (l: number, b: number, k: number, c: Cap) => [`Nhân từng đơn vị với ${k}. Phần ${c.be} đủ ${c.he} thì đổi ra ${c.lon}.`, `${l} × ${k} = ${l * k} (${c.lon}); ${b} × ${k} = ${b * k} (${c.be})`, b * k >= c.he ? `${b * k} ${c.be} = ${viet(b * k, c)}, nên kết quả là ${viet((l * c.he + b) * k, c)}.` : `Kết quả là ${tho(l * k, b * k, c)}.`];
const giaiChia = (l: number, b: number, k: number, c: Cap) => {
  const q = Math.floor(l / k), d = l % k, moi = d * c.he + b;
  return d === 0 ? [`Chia từng đơn vị cho ${k}, bắt đầu từ ${c.lon}.`, `${l} : ${k} = ${q} (${c.lon}); ${b} : ${k} = ${b / k} (${c.be})`, `Kết quả là ${viet(q * c.he + b / k, c)}.`]
    : [`Chia phần ${c.lon} trước. Còn dư thì đổi ra ${c.be}, gộp với phần ${c.be} rồi chia tiếp.`, q ? `${l} ${c.lon} chia ${k} được ${q} ${c.lon}, còn dư ${d} ${c.lon}.` : `${l} ${c.lon} không đủ chia cho ${k}, nên đổi ra ${c.be}.`, `${d} ${c.lon} ${b} ${c.be} = ${moi} ${c.be}`, `${moi} : ${k} = ${moi / k} (${c.be}). Kết quả là ${viet(q * c.he + moi / k, c)}.`];
};
const nhanNho = (r: May, c: Cap, nho: boolean) => r.lap(() => [r.so(1, 6), r.so(2, c.he - 2), r.so(2, 6)] as const, ([, b, k]) => (nho ? b * k >= c.he && b * k % c.he !== 0 : b * k < c.he));
/** Chia hết: đơn vị lớn chia hết hay còn dư phải đổi. Trả [lớn, bé, số chia] */
const chiaHet = (r: May, c: Cap, du: boolean) => r.lap(() => { const k = r.so(2, 6), n = r.so(c.he + 1, c.he * 3) * k; return [Math.floor(n / c.he), n % c.he, k] as const; }, ([l, b, k]) => b > 0 && l <= 15 && (du ? l % k > 0 : l % k === 0 && b % k === 0));
const TINH = (s: string) => `Tính:\n${s} = ?`;

/** Lời văn: gt là khoảng giá trị hợp lý, tính theo đơn vị bé */
const CONG = [
  (r: May, t: string) => { const h = r.so(17, 19), p = r.so(1, 11) * 5, d = r.lap(() => r.so(75, 130), (x) => (p + x) % 60 !== 0 && p + (x % 60) >= 60); return { de: `Buổi biểu diễn bắt đầu lúc ${h} giờ ${p} phút và kéo dài ${viet(d, CAP[0])}. Buổi biểu diễn kết thúc lúc mấy giờ?`, a: h * 60 + p, b: d, c: CAP[0], t }; },
  (r: May, t: string) => { const [a, b] = r.lap(() => [r.so(65, 110), r.so(65, 110)], ([x, y]) => (x % 60) + (y % 60) >= 60 && (x + y) % 60 !== 0 && x !== y); return { de: `Buổi sáng, ${t} trồng rau cùng bố hết ${viet(a, CAP[0])}. Buổi chiều, hai bố con tưới cây và nhổ cỏ hết ${viet(b, CAP[0])}. Cả hai buổi hết bao nhiêu thời gian?`, a, b, c: CAP[0], t }; },
  (r: May, t: string) => { const [a, b] = r.lap(() => [r.so(95, 170), r.so(95, 170)], ([x, y]) => (x % 60) + (y % 60) >= 60 && (x + y) % 60 !== 0 && x !== y); return { de: `${t} chạy vòng thứ nhất hết ${viet(a, CAP[1])}, vòng thứ hai hết ${viet(b, CAP[1])}. ${t} chạy cả hai vòng hết bao nhiêu thời gian?`, a, b, c: CAP[1], t }; },
] as const;
const TRU = [
  (r: May, t: string) => { const [a, d] = r.lap(() => [r.so(6 * 60 + 20, 9 * 60), r.so(80, 200)], ([x, y]) => (x + y) % 60 < x % 60 && x % 60 > 0 && (x + y) % 60 > 0); return { de: `Tàu rời ga lúc ${viet(a, CAP[0])} và đến nơi lúc ${viet(a + d, CAP[0])} cùng ngày. Tàu đi hết bao nhiêu thời gian?`, a: a + d, b: a, c: CAP[0], t }; },
  (r: May, t: string) => { const [a, b] = r.lap(() => [r.so(190, 290), r.so(125, 230)], ([x, y]) => x - y >= 8 && x - y <= 100 && x % 60 < y % 60 && x % 60 > 0); return { de: `Trong cuộc thi bơi, ${t} về đích sau ${viet(a, CAP[1])}. Bạn về nhất hết ${viet(b, CAP[1])}. ${t} bơi lâu hơn bạn về nhất bao nhiêu thời gian?`, a, b, c: CAP[1], t }; },
  (r: May, t: string) => { const [a, b] = r.lap(() => [r.so(50, 90), r.so(26, 60)], ([x, y]) => x - y > 8 && x % 24 < y % 24 && x % 24 > 0); return { de: `Pin của máy thứ nhất dùng được ${viet(a, CAP[2])}, pin của máy thứ hai dùng được ${viet(b, CAP[2])}. Pin của máy thứ nhất dùng được lâu hơn bao nhiêu thời gian?`, a, b, c: CAP[2], t }; },
] as const;
type BC = readonly [de: (x: string, k: number, t: string) => string, c: Cap, tu: number, den: number];
const NHAN: BC[] = [
  [(x, k) => `Bác thợ làm một chiếc đèn lồng hết ${x}. Làm ${k} chiếc như thế hết bao nhiêu thời gian?`, CAP[0], 65, 110],
  [(x, k) => `Một chuyến phà qua sông và quay về hết ${x}. Phà đi ${k} chuyến như thế hết bao nhiêu thời gian?`, CAP[0], 65, 100],
  [(x, k) => `Máy in xong một tập tài liệu hết ${x}. In ${k} tập như thế hết bao nhiêu thời gian?`, CAP[1], 70, 200],
  [(x, k, t) => `${t} đạp xe một vòng quanh hồ hết ${x}. Với tốc độ như thế, ${t} đạp ${k} vòng hết bao nhiêu thời gian?`, CAP[1], 250, 460],
  [(x, k) => `Một mẻ gốm phải nung trong ${x}. Nung lần lượt ${k} mẻ như thế hết bao nhiêu thời gian?`, CAP[2], 26, 40],
];
const CHIA: BC[] = [
  [(x, k) => `Cô thợ may xong ${k} chiếc áo như nhau hết ${x}. Trung bình may một chiếc áo hết bao nhiêu thời gian?`, CAP[0], 80, 170],
  [(x, k) => `Đội văn nghệ tập ${k} buổi hết ${x}, các buổi dài bằng nhau. Mỗi buổi tập dài bao nhiêu thời gian?`, CAP[0], 65, 110],
  [(x, k, t) => `${t} bơi ${k} lượt bể hết ${x}, thời gian mỗi lượt bằng nhau. ${t} bơi một lượt hết bao nhiêu thời gian?`, CAP[1], 62, 100],
  [(x, k) => `Máy đóng gói xong ${k} thùng hàng hết ${x}, thời gian mỗi thùng như nhau. Đóng gói một thùng hết bao nhiêu thời gian?`, CAP[1], 65, 190],
  [(x, k) => `Tàu chở hàng đi ${k} chuyến dài như nhau hết ${x}. Mỗi chuyến tàu đi hết bao nhiêu thời gian?`, CAP[2], 26, 60],
];
const gocNhan = (r: May) => { const [de, c, tu, den] = r.chon(NHAN), [n, k] = r.lap(() => [r.so(tu, den), r.so(2, 5)], ([x, y]) => x % c.he > 0 && (x % c.he) * y >= c.he && (x * y) % c.he > 0), t = ten(r); return { de: de(viet(n, c), k, t), n, k, c }; };
const gocChia = (r: May) => { const [de, c, tu, den] = r.chon(CHIA), [n, k] = r.lap(() => [r.so(tu, den), r.so(2, 5)], ([x, y]) => x % c.he > 0 && (x * y) % c.he > 0 && Math.floor((x * y) / c.he) % y > 0), t = ten(r); return { de: de(viet(n * k, c), k, t), n, k, c }; };
const LOI_100 = (c: Cap) => `1 ${c.lon} = ${c.he} ${c.be}, không phải 100 ${c.be}.`;

// Cộng, trừ, nhân, chia số đo thời gian: hai đơn vị liền nhau, nhân chia với số có một chữ số
export default boSinh("T5-17", 100000, {
  1: {
    congThang: (r) => { const c = capNao(r), x = cong(r, c, false), [l1, a, l2, b] = x; return chonDo(r, TINH(`${tho(l1, a, c)} + ${tho(l2, b, c)}`), (l1 + l2) * c.he + a + b, c, [[l1 + l2, Math.abs(a - b), `Phần ${c.be} con cũng phải cộng.`], [l1 + l2 + 1, a + b, `${a + b} ${c.be} chưa đủ 1 ${c.lon} nên không nhớ.`]], giaiCong(x, c)); },
    truThang: (r) => { const c = capNao(r), x = tru(r, c, false), [l1, a, l2, b] = x; return chonDo(r, TINH(`${tho(l1, a, c)} − ${tho(l2, b, c)}`), (l1 - l2) * c.he + a - b, c, [[l1 + l2, a - b, `Phần ${c.lon} con cũng phải trừ.`], [l1 - l2, a + b < c.he ? a + b : b, `Phần ${c.be} con cũng phải trừ.`]], giaiTru(x, c)); },
    doiGon: (r) => { const c = capNao(r), l = r.so(1, 4), b = r.so(2, c.he - 2), n = l * c.he + b; return r.co() ? dien(`Điền số thích hợp:\n${n} ${c.be} = ${l} ${c.lon} ? ${c.be}`, b, [l === 1 ? `1 ${c.lon} = ${c.he} ${c.be}.` : `1 ${c.lon} = ${c.he} ${c.be}, nên ${l} ${c.lon} = ${l * c.he} ${c.be}.`, `${n} − ${l * c.he} = ${b} (${c.be})`], { sai: n > 100 ? [[n % 100, LOI_100(c)]] : [] }) : raSo(r, `Điền số thích hợp:\n${tho(l, b, c)} = ? ${c.be}`, n, [[l * 100 + b, LOI_100(c)], [l + b, `Con đổi ${l} ${c.lon} ra ${c.be} trước.`], [l * 10 + b, `1 ${c.lon} = ${c.he} ${c.be}.`]], [l === 1 ? `1 ${c.lon} = ${c.he} ${c.be}.` : `1 ${c.lon} = ${c.he} ${c.be}, nên ${l} ${c.lon} = ${l * c.he} ${c.be}.`, `${l * c.he} + ${b} = ${n} (${c.be})`]); },
    nhanThang: (r) => { const c = capNao(r), [l, b, k] = nhanNho(r, c, false); return chonDo(r, TINH(`${tho(l, b, c)} × ${k}`), (l * c.he + b) * k, c, [[l * k, b, `Con nhân cả phần ${c.be} nữa.`], [l, b * k, `Con nhân cả phần ${c.lon} nữa.`], [l + k, b + k, "Đề là phép nhân, không phải phép cộng."]], giaiNhan(l, b, k, c)); },
  },
  2: {
    congNho: (r) => { const c = capNao(r), x = cong(r, c, true), [l1, a, l2, b] = x, s = a + b; return chonDo(r, TINH(`${tho(l1, a, c)} + ${tho(l2, b, c)}`), (l1 + l2) * c.he + s, c, [[l1 + l2, s - c.he, `Con quên nhớ 1 ${c.lon}.`], s >= 100 ? [l1 + l2 + 1, s - 100, LOI_100(c)] : [l1 + l2 + 1, s, `Đã thêm 1 ${c.lon} thì phải bớt ${c.he} ${c.be}.`]], giaiCong(x, c)); },
    truMuon: (r) => { const c = capNao(r), x = tru(r, c, true), [l1, a, l2, b] = x; return chonDo(r, TINH(`${tho(l1, a, c)} − ${tho(l2, b, c)}`), (l1 - l2) * c.he + a - b, c, [[l1 - l2, a + c.he - b, `Đã đổi 1 ${c.lon} ra ${c.be} thì phần ${c.lon} phải bớt 1.`], [l1 - l2, b - a, `Con lấy số lớn trừ số bé ở phần ${c.be}. Phải đổi 1 ${c.lon} trước.`], ...(c.he === 60 ? [[l1 - 1 - l2, a + 100 - b, LOI_100(c)] as const] : [])], giaiTru(x, c)); },
    dienThieu: (r) => { const c = capNao(r), nhan = r.co(); if (nhan) { const [l, b, k] = nhanNho(r, c, true), n = (l * c.he + b) * k; return dien(`Điền số thích hợp:\n${tho(l, b, c)} × ${k} = ${Math.floor(n / c.he)} ${c.lon} ? ${c.be}`, n % c.he, giaiNhan(l, b, k, c), { sai: [[b * k, `${b * k} ${c.be} đủ đổi ra ${c.lon}, con đổi tiếp nhé.`]] }); } const x = r.lap(() => cong(r, c, true), (y) => (y[1] + y[3]) % c.he > 0), n = (x[0] + x[2]) * c.he + x[1] + x[3]; return dien(`Điền số thích hợp:\n${tho(x[0], x[1], c)} + ${tho(x[2], x[3], c)} = ${Math.floor(n / c.he)} ${c.lon} ? ${c.be}`, n % c.he, giaiCong(x, c), { sai: [[x[1] + x[3], `${x[1] + x[3]} ${c.be} đủ đổi ra ${c.lon}, con đổi tiếp nhé.`]] }); },
    chiaThang: (r) => { const c = capNao(r), [l, b, k] = chiaHet(r, c, false); return chonDo(r, TINH(`${tho(l, b, c)} : ${k}`), (l * c.he + b) / k, c, [[l / k, b, `Con chia cả phần ${c.be} nữa.`], [l, b / k, `Con chia cả phần ${c.lon} nữa.`]], giaiChia(l, b, k, c)); },
    vanCongTru: (r) => { const la = r.co(), x = r.chon<(r: May, t: string) => { de: string; a: number; b: number; c: Cap }>(la ? CONG : TRU)(r, ten(r)), { a, b, c } = x, l1 = Math.floor(a / c.he), m1 = a % c.he, l2 = Math.floor(b / c.he), m2 = b % c.he, so = [l1, m1, l2, m2]; return chonDo(r, x.de, la ? a + b : a - b, c, la ? [[l1 + l2, m1 + m2 - c.he, `Con quên nhớ 1 ${c.lon}.`], [Math.abs(l1 - l2), Math.abs(m1 - m2), "Con làm phép cộng nhé."]] : [[l1 - l2, m1 + c.he - m2, `Đã đổi 1 ${c.lon} ra ${c.be} thì phần ${c.lon} phải bớt 1.`], [l1 - l2, m2 - m1, `Phải đổi 1 ${c.lon} ra ${c.be} trước khi trừ.`]], la ? giaiCong(so, c) : giaiTru(so, c)); },
  },
  3: {
    nhanNho: (r) => { const c = capNao(r), [l, b, k] = nhanNho(r, c, true), n = b * k, du = Math.floor(n / c.he); return chonDo(r, TINH(`${tho(l, b, c)} × ${k}`), (l * c.he + b) * k, c, [[l * k, n % c.he, `Con quên nhớ ${du} ${c.lon}.`], [l * k + du, b, `Con nhân cả phần ${c.be} nữa.`], ...(n >= 100 && n % 100 < c.he ? [[l * k + Math.floor(n / 100), n % 100, LOI_100(c)] as const] : [])], giaiNhan(l, b, k, c)); },
    chiaDu: (r) => { const c = capNao(r), [l, b, k] = chiaHet(r, c, true), q = Math.floor(l / k), d = l % k; return chonDo(r, TINH(`${tho(l, b, c)} : ${k}`), (l * c.he + b) / k, c, [...(b % k === 0 ? [[q, b / k, `Còn dư ${d} ${c.lon}, con đổi ra ${c.be} rồi chia tiếp.`] as const] : []), ...((d * 100 + b) % k === 0 ? [[q, (d * 100 + b) / k, LOI_100(c)] as const] : []), ...((d * 10 + b) % k === 0 ? [[q, (d * 10 + b) / k, `1 ${c.lon} = ${c.he} ${c.be}.`] as const] : [])], giaiChia(l, b, k, c)); },
    vanNhanChia: (r) => { const la = r.co(), x = la ? gocNhan(r) : gocChia(r), { n, k, c } = x, l = Math.floor(n / c.he), b = n % c.he; if (la) return chonDo(r, x.de, n * k, c, [[l * k, (b * k) % c.he, `Con quên đổi ${b * k} ${c.be} ra ${c.lon}.`], [l * k, b, `Con nhân cả phần ${c.be} nữa.`]], giaiNhan(l, b, k, c)); const T = n * k, L = Math.floor(T / c.he), B = T % c.he; return chonDo(r, x.de, n, c, [...(B % k === 0 ? [[Math.floor(L / k), B / k, `Phần ${c.lon} còn dư, con đổi ra ${c.be} rồi chia tiếp.`] as const] : [])], giaiChia(L, B, k, c)); },
    // Bé đổi bằng phép tính “2 × 60 + 15 = 135” hay viết “2 giờ 15 phút = 135 phút” đều được máy chấm nhận
    tuLuan: (r) => {
      const la = r.co(), x = la ? gocNhan(r) : gocChia(r), { n, k, c } = x, cho = la ? n : n * k, l = Math.floor(cho / c.he), b = cho % c.he, kq = la ? n * k : n;
      return giaiToan(x.de.replace("bao nhiêu thời gian?", `bao nhiêu ${c.be}?`), kq, `Đổi số đo đã cho ra ${c.be}, rồi làm phép ${la ? "nhân" : "chia"}.`, [`${l} × ${c.he} + ${b} = ${vs(cho)} (${c.be})`, `${vs(cho)} ${la ? "×" : ":"} ${k} = ${vs(kq)} (${c.be})`], { donVi: c.be });
    },
    noiKetQua: (r) => {
      const c = r.chon([CAP[0], CAP[1]] as const), l = r.so(2, 5), b = r.so(2, 11) * 5, n = l * c.he + b, m = r.so(1, 11) * 5 + 60, k = r.so(2, 4);
      return noi(r, "Nối mỗi phép tính với kết quả đúng.", [[`${viet(n, c)} + ${viet(m, c)}`, viet(n + m, c)], [`${viet(n, c)} − ${viet(m, c)}`, viet(n - m, c)], [`${viet(n, c)} × ${k}`, viet(n * k, c)]], [`Tính từng đơn vị, nhớ 1 ${c.lon} = ${c.he} ${c.be}.`, `Đổi ra ${c.be} để kiểm tra: ${n} + ${m} = ${n + m}; ${n} − ${m} = ${n - m}; ${n} × ${k} = ${vs(n * k)}.`]);
    },
    dungSaiDoi: (r) => { const c = r.chon([CAP[0], CAP[1]] as const), x = cong(r, c, true), dung = r.co(), n = (x[0] + x[2]) * c.he + x[1] + x[3], t = ten(r); return dungSai(`${t} tính: ${tho(x[0], x[1], c)} + ${tho(x[2], x[3], c)} = ${viet(dung ? n : n - c.he, c)}. ${t} tính đúng. Đúng hay sai?`, dung, [...giaiCong(x, c), `Câu này ${dung ? "đúng" : `sai vì quên nhớ 1 ${c.lon}`}.`]); },
  },
});
