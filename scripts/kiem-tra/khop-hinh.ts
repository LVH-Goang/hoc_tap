import { bang, giaTri, nguyen, q } from "./dai-so";
import { TEN_DUNG, VAT } from "./kien-thuc";
import { loiHopTrenHinh, loiKhaiTrien, loiKhaiTrienKhoi } from "./khoi";
import type { De } from "./loi-giai";

/** "chiều dài 5 cm" trong đề, trả về "5 cm" */
const doDai = (de: string, nhan: string) => new RegExp(`(?<!\\p{L})${nhan} ([\\d ]+(?:,\\d+)?[  ](?:cm|dm|km|mm|m)(?![\\p{L}²³]))`, "u").exec(de)?.[1];
const TO_TIEN = [100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000];
const THU = ["thứ hai", "thứ ba", "thứ tư", "thứ năm", "thứ sáu", "thứ bảy", "chủ nhật"];

/** Hình phải hợp lệ và khớp mọi số liệu đề có nhắc. Trả về danh sách lỗi. */
export function khopHinh(d: De): string[] {
  const h = d.hinh, de = d.de, loi: string[] = [];
  if (!h) return loi;
  const sai = (x: string) => { loi.push(`hình “${h.loai}”: ${x}`); };
  const duong = (ten: string, ...ds: number[]) => { if (ds.some((x) => !Number.isInteger(x) || x <= 0)) sai(`${ten} phải là số nguyên dương, gặp ${ds}`); };
  /** số đo ghi trên hình phải đúng bằng số đo đi sau nhãn trong đề */
  const khop = (nhan: string, tren: string) => {
    const x = doDai(de, nhan);
    if (!x) return sai(`đề không cho ${nhan} mà hình ghi ${tren}`);
    const a = giaTri(x), b = giaTri(tren);
    if (!a || !b || a.chieu !== b.chieu || !bang(a.v, b.v)) sai(`đề ghi ${nhan} ${x}, hình ghi ${tren}`);
  };
  /** tên trong “…” của đề phải có trên hình */
  const coTen = (ten: string[]) => {
    if (new Set(ten).size !== ten.length) sai("tên bị trùng");
    for (const k of de.matchAll(/“([^”]+)”/g)) if (!ten.includes(k[1])) sai(`đề nhắc “${k[1]}” mà hình không có`);
  };
  const so = d.s.filter(nguyen).map((x) => Number(x.t));
  const khongSo = () => { if (d.s.length) sai("đề có số mà máy không đối chiếu được với hình"); };
  const phep = /^(.+?) ([+−×:]) (.+?) = /.exec(d.cuoi);

  switch (h.loai) {
    case "dem-vat": {
      duong("số vật", ...h.nhom);
      const ten = VAT[h.vat], tong = h.nhom.reduce((a, b) => a + b, 0);
      if (!ten) { sai(`vật lạ “${h.vat}”`); break; }
      if (h.gach !== undefined && (h.gach <= 0 || h.gach >= h.nhom[0] || h.nhom.length !== 1)) sai(`gạch ${h.gach} trong ${h.nhom}`);
      if (phep) {
        const [a, b] = [phep[1], phep[3]].map(Number);
        if (!(phep[2] === "+" ? h.nhom.join() === `${a},${b}` && !h.gach : phep[2] === "−" && h.nhom.join() === `${a}` && h.gach === b)) sai(`không vẽ đúng phép tính ${phep[0]}`);
        break;
      }
      if (!de.includes(ten)) sai(`vẽ ${ten} mà đề không nhắc`);
      const gach = /[Gg]ạch đi (\d+)/.exec(de), deu = /Mỗi nhóm có (\d+) .+?(\d+) nhóm/.exec(de), chia = /Chia đều (\d+)/.exec(de), ghiLai = / ghi lại: ((?:[^,.]+ \d+, )+[^,.]+ \d+)\. /.exec(de);
      if (Number(gach?.[1] ?? 0) !== (h.gach ?? 0)) sai(`đề gạch ${gach?.[1] ?? 0}, hình gạch ${h.gach ?? 0}`);
      if (deu) { if (h.nhom.length !== Number(deu[2]) || h.nhom.some((x) => x !== Number(deu[1]))) sai(`đề nói ${deu[2]} nhóm, mỗi nhóm ${deu[1]}, hình vẽ ${h.nhom}`); }
      else if (chia) { if (tong !== Number(chia[1])) sai(`đề nói ${chia[1]}, hình vẽ ${tong}`); }
      else if (d.s.some((x) => !nguyen(x))) { if (d.s.length !== 1 || tong % Number(d.s[0].m)) sai(`${tong} vật không chia đều được theo phân số trong đề`); }
      // "Tú ghi lại: Lan 4, Nam 7": số do người khác ghi, đúng hay sai là điều được hỏi; chỉ cần đủ mỗi khung một số
      else if (ghiLai) { if (d.s.length !== h.nhom.length || ghiLai[1].split(", ").length !== h.nhom.length) sai(`đề ghi lại ${d.s.length} số, hình có ${h.nhom.length} khung`); }
      else if (/^Tách \d+ .+ thành hai nhóm\./.test(de)) { if (h.nhom.length !== 1 || tong !== so[0]) sai(`đề tách ${so[0]}, hình vẽ ${h.nhom}`); }
      else if (!gach) khongSo();
      break;
    }
    case "khoi-so": {
      if ([h.tram, h.chuc, h.donVi].some((x) => !Number.isInteger(x) || x < 0 || x > 9)) sai("mỗi hàng chỉ từ 0 đến 9");
      if (so.length && so[0] !== h.tram * 100 + h.chuc * 10 + h.donVi) sai(`đề hỏi số ${so[0]}, hình vẽ ${h.tram} trăm ${h.chuc} chục ${h.donVi} đơn vị`);
      break;
    }
    case "tia-so": duong("bước và số vạch", h.buoc, h.soVach); if (h.danhDau < 1 || h.danhDau >= h.soVach) sai("dấu hỏi phải nằm trên vạch, không ở vạch đầu");
      { const k = /mỗi vạch đếm thêm (\d+)\./.exec(de); if (!k) khongSo(); else if (Number(k[1]) !== h.buoc || so.length !== 1) sai(`đề đếm thêm ${k[1]}, hình đếm thêm ${h.buoc}`); }
      break;
    case "dong-ho": {
      if (!(h.gio >= 1 && h.gio <= 12 && h.phut >= 0 && h.phut < 60)) sai(`giờ lạ ${h.gio}:${h.phut}`);
      const k = /(\d+) giờ(?: (\d+) phút)?/.exec(de);
      if (k && (Number(k[1]) !== h.gio || Number(k[2] ?? 0) !== h.phut)) sai(`đề nói ${k[0]}, hình chỉ ${h.gio}:${h.phut}`);
      break;
    }
    case "cac-hinh": {
      if (!h.hinh.length) sai("không có hình nào");
      for (const t of h.hinh) if (!TEN_DUNG[t]) sai(`hình lạ “${t}”`);
      if (h.hinh.length === 1 && !/Đây là|Hình này/.test(de) && !TEN_DUNG[h.hinh[0]]?.some((t) => de.toLowerCase().includes(t))) sai("đề không nhắc tới hình được vẽ");
      break;
    }
    case "thuoc": duong("độ dài", h.dai); if ((h.tu ?? 0) < 0) sai("vạch bắt đầu âm"); khongSo(); break;
    case "phan-so": duong("số phần", h.mau); if (h.tu < 0 || h.tu > h.mau) sai(`tô ${h.tu} trong ${h.mau} phần`); break;
    case "hai-phan-so": for (const [a, b] of [h.a, h.b]) if (b <= 0 || a < 0 || a > b) sai(`tô ${a} trong ${b} phần`); khongSo(); break;
    case "chu-nhat": {
      duong("cạnh", h.dai, h.rong);
      if (h.luoi) { if (!/ô vuông/.test(de)) sai("hình chia ô mà đề không nhắc"); break; }
      if (/ình vuông/.test(de)) { if (h.dai !== h.rong) sai("hình vuông mà hai cạnh khác nhau"); khop("cạnh", `${h.dai} ${h.donVi}`); }
      else { khop("chiều dài", `${h.dai} ${h.donVi}`); khop("chiều rộng", `${h.rong} ${h.donVi}`); if (h.dai < h.rong) sai("chiều dài bé hơn chiều rộng"); }
      break;
    }
    case "goc": if (h.do <= 0 || h.do > 180) sai(`góc ${h.do}`); khongSo(); break;
    case "hai-duong": case "ten-hinh-tron": case "hop-bong": case "dong-xu": case "nhiet-ke": {
      khongSo();
      if (h.loai === "hop-bong" && (h.vang < 0 || h.do < 0 || h.vang + h.do < 1 || h.vang + h.do > 15)) sai("số bóng lạ");
      if (h.loai === "nhiet-ke" && (h.do < 0 || h.do > 50 || h.do % 5)) sai(`${h.do} độ không nằm đúng vạch`);
      break;
    }
    case "tam-giac": khop("đáy", h.day); khop("chiều cao", h.cao); break;
    case "hinh-thang": khop("đáy lớn", h.lon); khop("đáy bé", h.be); khop("chiều cao", h.cao); if (parseFloat(h.lon) <= parseFloat(h.be)) sai("đáy lớn không lớn hơn đáy bé"); break;
    case "hinh-tron": khop(h.ghi === "r" ? "bán kính" : "đường kính", h.so); break;
    case "khai-trien": loiKhaiTrien(h.o, de).forEach(sai); break;
    case "khai-trien-tru": loiKhaiTrienKhoi([h.duongKinh, h.cao], de, /1 hình chữ nhật và 2 hình tròn bằng nhau/).forEach(sai); break;
    case "khai-trien-hop":
      loiKhaiTrienKhoi([h.dai, h.rong, h.cao], de, /3 cặp hình chữ nhật/).forEach(sai);
      if (h.donVi) { khop("chiều dài", `${h.dai} ${h.donVi}`); khop("chiều rộng", `${h.rong} ${h.donVi}`); khop("chiều cao", `${h.cao} ${h.donVi}`); }
      break;
    // "Khối hộp trong hình…" mà đề không nêu chiều nào: bé đọc số đo ngay trên hình, nên chỉ xét hình tự nó hợp lệ
    case "hop": if (/ trong hình /.test(de) && !/chiều (dài|rộng|cao)/.test(de)) { loiHopTrenHinh([h.dai, h.rong, h.cao]).forEach(sai); break; } khop("chiều dài", h.dai); khop("chiều rộng", h.rong); khop("chiều cao", h.cao); break;
    case "gap-khuc": {
      duong("đoạn", ...h.doan);
      const ten = /Đường gấp khúc ([A-Z]+)/.exec(de), deu = /gồm (\d+) đoạn thẳng, mỗi đoạn dài (\d+) ([\p{L}]+)/u.exec(de);
      if (ten && ten[1].length !== h.doan.length + 1) sai(`đề có ${ten[1].length} điểm, hình có ${h.doan.length} đoạn`);
      if (!deu) khongSo();
      else if (h.doan.length !== Number(deu[1]) || h.doan.some((x) => x !== Number(deu[2])) || h.donVi !== deu[3]) sai(`đề nói ${deu[0]}, hình vẽ ${h.doan} ${h.donVi}`);
      break;
    }
    case "trung-diem": {
      duong("độ dài", h.dai, h.tai, h.dai - h.tai);
      if (/AB dài/.test(de)) khop("AB dài", `${h.dai} ${h.donVi}`);
      if (/M là trung điểm của đoạn/.test(de) && h.tai * 2 !== h.dai) sai("M không nằm chính giữa AB");
      if (/AM =/.test(de)) { khop("AM =", `${h.tai} ${h.donVi}`); khop("MB =", `${h.dai - h.tai} ${h.donVi}`); }
      break;
    }
    case "bang": coTen(h.hang.map((x) => x[0])); if (h.hang.some((x) => x.length !== h.cot.length)) sai("số ô mỗi hàng không bằng số cột"); break;
    case "bieu-do-tranh": {
      coTen(h.muc.map((x) => x.ten)); duong("số hình", h.moi, ...h.muc.map((x) => x.so));
      if (!VAT[h.vat] || !de.includes(VAT[h.vat])) sai(`vẽ “${h.vat}” mà đề không nhắc`);
      if (h.moi > 1 !== /Mỗi hình là/.test(de)) sai("đề và hình không cùng nói mỗi hình là mấy");
      break;
    }
    case "bieu-do-cot": coTen(h.muc.map((x) => x.ten)); duong("số", ...h.muc.map((x) => x.so)); if (!de.startsWith(h.ten)) sai(`tên biểu đồ “${h.ten}” không khớp đề`); break;
    case "bieu-do-quat": coTen(h.muc.map((x) => x.ten)); duong("số phần trăm", ...h.muc.map((x) => x.so)); if (h.muc.reduce((a, b) => a + b.so, 0) !== 100) sai("các phần không cộng lại thành 100%"); break;
    case "tuan": {
      const k = /Hôm nay là (.+?)\. /.exec(de);
      if (THU.indexOf(k?.[1].toLowerCase() ?? "") !== h.chon) sai(`đề nói ${k?.[1]}, hình tô ${THU[h.chon]}`);
      break;
    }
    case "tien": if (!h.to.length || h.to.some((x) => !TO_TIEN.includes(x))) sai(`không có tờ tiền mệnh giá ${h.to}`); khongSo(); break;
    case "dat-tinh": if (!phep || phep[1] !== h.a || phep[2] !== h.phep || phep[3] !== h.b) sai(`đặt tính ${h.a} ${h.phep} ${h.b} không khớp “${d.cuoi}”`); break;
    case "so-do": {
      // sơ đồ "gấp mấy lần": đoạn AB một phần, đoạn CD k phần
      if (h.ghi.startsWith("Đoạn ")) {
        const k = /^Đoạn AB dài (\d+) (\S+)\. Đoạn CD dài gấp (\d+) lần đoạn AB\./.exec(de);
        if (!k || h.ghi !== `Đoạn AB dài ${k[1]} ${k[2]}` || h.dong.map((x) => `${x.ten} ${x.phan}`).join("; ") !== `Đoạn AB 1; Đoạn CD ${k?.[3]}` || h.dong.some((x) => x.them)) sai(`sơ đồ “${h.ghi}” không khớp đề`);
        break;
      }
      const [ten, ghi] = h.ghi.split(": "), x = giaTri(ghi ?? ""), [tong, y] = d.s;
      if (h.dong.length !== 2 || !y) { sai("sơ đồ cần hai dòng và đề cần hai số"); break; }
      if (!x || !bang(x.v, tong)) sai(`ghi “${h.ghi}” không khớp số đầu tiên của đề`);
      const hieu = !/^Tổng/.test(de) && (/^Hiệu/.test(de) || /^[^.]+ (ít|ngắn) hơn /.test(de));
      if (ten !== (hieu ? "Hiệu" : "Tổng")) sai(`đề cho ${hieu ? "hiệu" : "tổng"} mà sơ đồ ghi ${ten}`);
      const [a, b] = h.dong;
      if (b.them !== undefined) { const z = giaTri(b.them); if (a.them || a.phan !== b.phan || !z || !bang(z.v, y)) sai("phần thêm không đúng bằng hiệu"); }
      // "gấp 3 lần" là tỉ số 1/3
      else if (!bang(q(a.phan, b.phan), nguyen(y) ? q(1n, y.t) : y)) sai(`vẽ ${a.phan} phần và ${b.phan} phần, đề cho tỉ số khác`);
      break;
    }
    default: sai("loại hình mới, máy chưa biết kiểm tra");
  }
  return loi;
}
