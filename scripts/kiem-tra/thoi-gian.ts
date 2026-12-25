import { KhongDoc, type Q, bang, q } from "./dai-so";
import { type De, type Giai, type May, can, chonMot, mot, tach } from "./loi-giai";

/** Số đo thời gian hai đơn vị liền nhau (T5-17): đổi hết ra đơn vị bé rồi tính. */
const CAP = [["ngày", "giờ", 24], ["giờ", "phút", 60], ["phút", "giây", 60]] as const;
type Cap = (typeof CAP)[number];
const DV = "ngày|giờ|phút|giây";
/** Hai đơn vị của câu. Có ba đơn vị, hoặc hai đơn vị không liền nhau, thì vượt phạm vi bài. */
export function capCua(d: De): Cap {
  const chu = [d.de, ...d.luaChon, ...d.veTrai].join(" ; "), co = [...new Set([...chu.matchAll(new RegExp(`[\\d?] (${DV})(?!\\p{L})`, "gu"))].map((k) => k[1]))];
  const k = CAP.find((x) => co.length === 2 && co.includes(x[0]) && co.includes(x[1]));
  if (!k) throw new KhongDoc(`cần hai đơn vị thời gian liền nhau, gặp ${co.join(", ") || "không có"}`);
  return k;
}
/** "2 giờ 15 phút" → 135 */
export function doRaBe(s: string, c: Cap): number {
  const k = new RegExp(`^(?:(\\d+) ${c[0]})?(?: ?(\\d+) ${c[1]})?$`).exec(s.trim());
  if (!k || (!k[1] && !k[2])) throw new KhongDoc(`“${s}” không phải số đo theo ${c[0]} và ${c[1]}`);
  return Number(k[1] ?? 0) * c[2] + Number(k[2] ?? 0);
}
/** Viết gọn: số đơn vị bé phải chưa đủ một đơn vị lớn */
const gon = (s: string, c: Cap) => Number(new RegExp(`(\\d+) ${c[1]}$`).exec(s)?.[1] ?? 0) < c[2];
/** Mọi số đo trong lời văn, theo thứ tự đọc */
const soDo = (s: string, c: Cap) => [...s.matchAll(new RegExp(`\\d+ (?:${c[0]}(?: \\d+ ${c[1]})?|${c[1]})(?!\\p{L})`, "gu"))].map((k) => doRaBe(k[0], c));
function veTinh(s: string, c: Cap, t: May): Q {
  const [a, p, b] = tach(s, /^([^+−×:]+) ([+−×:]) ([^+−×:]+)$/), x = doRaBe(a, c);
  const kq = p === "×" || p === ":" ? nhanChia(x, p, Number(tach(b, /^([2-9])$/)[0]), t) : p === "+" ? t`${x} + ${doRaBe(b, c)}` : t`${x} − ${doRaBe(b, c)}`;
  return kq;
}
const nhanChia = (x: number, p: string, k: number, t: May): Q => (p === "×" ? t`${x} × ${k}` : t`${x} : ${k}`);
/** Lựa chọn đúng là số đo bằng kết quả và viết gọn; số đo chưa gọn mà bằng kết quả thì cũng bị đếm, thành hai lựa chọn đúng */
const chonDo = (d: De, c: Cap, v: Q) => { const x = chonMot(d, (y) => bang(q(doRaBe(y, c)), v)); if (!gon(x, c)) throw new Error(`“${x}” còn đổi được ra ${c[0]}`); return x; };
const phepTinh: Giai = (d, t) => { const c = capCua(d), [s] = tach(d.de, /^Tính:\n(.+) = \?$/); return chonDo(d, c, veTinh(s, c, t)); };
/** "A + B = 8 phút ? giây", "73 giây = 1 phút ? giây", "1 phút 13 giây = ? giây": tìm số thay dấu ? */
const timSo: Giai = (d, t) => {
  const c = capCua(d), [trai, lon] = tach(d.de, new RegExp(`^Điền số thích hợp:\\n(.+) = (?:(\\d+) ${c[0]} )?\\? ${c[1]}$`)), v = /[+−×:]/.test(trai) ? veTinh(trai, c, t) : q(doRaBe(trai, c));
  if (lon === undefined) return v;
  const con = t`${v} − ${Number(lon) * c[2]}`;
  if (con.t >= BigInt(c[2])) throw new Error(`còn ${con.t} ${c[1]}, đủ đổi ra ${c[0]}`);
  return con;
};

const CONG = /bắt đầu lúc .+ và kéo dài .+ kết thúc lúc mấy giờ\?$|^Buổi sáng, .+ hết .+ Buổi chiều, .+ hết .+ Cả hai buổi hết bao nhiêu|vòng thứ nhất hết .+ vòng thứ hai hết .+ cả hai vòng hết bao nhiêu/;
const TRU = /rời ga lúc .+ và đến nơi lúc .+ cùng ngày\. Tàu đi hết bao nhiêu|về đích sau .+ Bạn về nhất hết .+ lâu hơn bạn về nhất bao nhiêu|máy thứ nhất dùng được .+ máy thứ hai dùng được .+ máy thứ nhất dùng được lâu hơn bao nhiêu/;
const vanCongTru: Giai = (d, t) => {
  const c = capCua(d), ds = soDo(d.de, c);
  if (ds.length !== 2) throw new KhongDoc(`đề có ${ds.length} số đo thời gian, cần 2`);
  const la = mot(d, CONG, TRU), [a, b] = ds, v = la ? t`${a} + ${b}` : /rời ga/.test(d.de) ? t`${b} − ${a}` : t`${a} − ${b}`;
  if (/lúc mấy giờ/.test(d.de) && v.t >= 1440n) throw new Error("đã sang ngày khác");
  return chonDo(d, c, v);
};
/** Biết một chiếc hỏi nhiều chiếc thì nhân; biết nhiều chiếc hỏi một chiếc thì chia. Danh từ hai bên phải là một. */
function goc(d: De, c: Cap, t: May): Q {
  const s = d.de, ds = soDo(s, c), con = s.replace(new RegExp(`\\d+ (?:${DV})(?!\\p{L})`, "gu"), "…"), dem = [...con.matchAll(/\d+/g)].map((k) => Number(k[0]));
  if (ds.length !== 1 || dem.length !== 1 || dem[0] < 2 || dem[0] > 9) throw new KhongDoc(`cần một số đo và một số lần từ 2 đến 9, gặp ${ds.length} số đo và ${dem.join(", ")}`);
  const x = { ...d, de: con }, nhan = mot(x, /[Mm]ột (\p{L}+) .*…\..*\d \1(?!\p{L})/u, /\d (\p{L}+) .*….*(?:[Mm]ột|[Mm]ỗi) \1(?!\p{L}).* bao nhiêu/u);
  can(d, nhan ? /như thế/ : /như nhau|bằng nhau|[Tt]rung bình/);
  const [l, b] = [Math.floor(ds[0] / c[2]), ds[0] % c[2]], be = t`${l} × ${c[2]} + ${b}`;
  return nhanChia(Number(be.t), nhan ? "×" : ":", dem[0], t);
}

export const T5_17: Record<string, Giai> = {
  congThang: phepTinh, truThang: phepTinh, nhanThang: phepTinh, congNho: phepTinh, truMuon: phepTinh, chiaThang: phepTinh, nhanNho: phepTinh, chiaDu: phepTinh,
  doiGon: timSo, dienThieu: timSo, vanCongTru,
  vanNhanChia: (d, t) => { const c = capCua(d); can(d, /bao nhiêu thời gian\?$/); return chonDo(d, c, goc(d, c, t)); },
  tuLuan: (d, t) => { const c = capCua(d); can(d, new RegExp(`bao nhiêu ${c[1]}\\?`)); return goc(d, c, t); },
  noiKetQua: (d, t) => {
    const c = capCua(d);
    return d.veTrai.map((v) => { const k = veTinh(v, c, t), ds = d.luaChon.filter((x) => bang(q(doRaBe(x, c)), k)); if (ds.length !== 1 || !gon(ds[0], c)) throw new Error(`“${v}” khớp ${ds.length} vế phải viết gọn`); return ds[0]; });
  },
  dungSaiDoi: (d, t) => { const c = capCua(d), [trai, phai] = tach(d.de, /^.+? tính: (.+) = (.+)\. .+? tính đúng\. Đúng hay sai\?$/); return bang(veTinh(trai, c, t), q(doRaBe(phai, c))); },
};
