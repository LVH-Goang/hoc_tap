import { boSinh, chon, raSo, vs, demNho, type May } from "./cong-cu";

type Kieu = "soHang" | "soBiTru" | "soTru" | "thuaSo" | "soBiChia" | "soChia";
interface Bai { kieu: Kieu; de: string; x: number; a: number; c: number; tinh: string; quyTac: string; sai: number }

/** Lớp 3: a + b (và phép trừ ngược lại) nhớ không quá hai lượt, không ở hai hàng liền nhau */
const nhoDuoc = (a: number, b: number) => { const n = demNho(a, b, "+"); return n.luot <= 2 && !n.lienTiep; };
/** Tổng c từ 100 đến 999 và một phần a của nó, đúng giới hạn nhớ */
const tongVaPhan = (r: May, cTu: number, cDen: number, it: number) => r.lap(() => { const c = r.so(cTu, cDen); return { c, a: r.so(it, c - it) }; }, (x) => nhoDuoc(x.a, x.c - x.a));

/** Một phép tính còn thiếu một thành phần x; `tinh` là phép tính tìm x, `sai` là kết quả khi dùng nhầm phép ngược */
const tao = (r: May, kieu: Kieu): Bai => {
  if (kieu === "soHang") {
    const { c, a } = tongVaPhan(r, 100, 999, 12), x = c - a, dau = r.co();
    return { kieu, de: dau ? `? + ${a} = ${c}` : `${a} + ? = ${c}`, x, a, c, tinh: `${c} − ${a} = ${x}`, quyTac: "Muốn tìm số hạng, lấy tổng trừ đi số hạng kia.", sai: c + a };
  }
  if (kieu === "soBiTru") {
    const { c: x, a } = tongVaPhan(r, 100, 999, 12), c = x - a;
    return { kieu, de: `? − ${a} = ${c}`, x, a, c, tinh: `${c} + ${a} = ${x}`, quyTac: "Muốn tìm số bị trừ, lấy hiệu cộng với số trừ.", sai: Math.abs(c - a) };
  }
  if (kieu === "soTru") {
    const { c: a, a: x } = tongVaPhan(r, 100, 999, 12), c = a - x;
    return { kieu, de: `${a} − ? = ${c}`, x, a, c, tinh: `${a} − ${c} = ${x}`, quyTac: "Muốn tìm số trừ, lấy số bị trừ trừ đi hiệu.", sai: a + c };
  }
  const k = r.so(2, 9), q = r.so(2, 10);
  if (kieu === "thuaSo") {
    const c = k * q, dau = r.co();
    return { kieu, de: dau ? `? × ${k} = ${c}` : `${k} × ? = ${c}`, x: q, a: k, c, tinh: `${c} : ${k} = ${q}`, quyTac: "Muốn tìm thừa số, lấy tích chia cho thừa số kia.", sai: c - k };
  }
  if (kieu === "soBiChia") return { kieu, de: `? : ${k} = ${q}`, x: k * q, a: k, c: q, tinh: `${q} × ${k} = ${k * q}`, quyTac: "Muốn tìm số bị chia, lấy thương nhân với số chia.", sai: q + k };
  const t = r.lap(() => r.so(2, 10), (n) => n !== k);
  return { kieu, de: `${k * t} : ? = ${k}`, x: t, a: k * t, c: k, tinh: `${k * t} : ${k} = ${t}`, quyTac: "Muốn tìm số chia, lấy số bị chia chia cho thương.", sai: k * t - k };
};

const cau = (r: May, kieu: Kieu) => {
  const b = tao(r, kieu);
  return raSo(r, `Tìm số thích hợp thay cho dấu ?:\n${b.de}`, b.x, [[b.sai, "Con thử thay số đó vào phép tính xem có đúng không."], [b.x + (b.x > 20 ? 10 : 1), "Con tính lại cẩn thận nhé."], [b.x > 20 ? b.x - 10 : b.x - 1, "Con tính lại cẩn thận nhé."]],
    [b.quyTac, b.tinh, `Thử lại: ${b.de.replace("?", vs(b.x))}.`]);
};

const LOI_NOI: Record<Kieu, (b: Bai) => string> = {
  soHang: (b) => `Một số cộng với ${b.a} thì được ${b.c}. Số đó là bao nhiêu?`,
  soBiTru: (b) => `Một số trừ đi ${b.a} thì còn ${b.c}. Số đó là bao nhiêu?`,
  soTru: (b) => `Lấy ${b.a} trừ đi một số thì còn ${b.c}. Số đó là bao nhiêu?`,
  thuaSo: (b) => `Một số nhân với ${b.a} thì được ${b.c}. Số đó là bao nhiêu?`,
  soBiChia: (b) => `Một số chia cho ${b.a} thì được ${b.c}. Số đó là bao nhiêu?`,
  soChia: (b) => `Lấy ${b.a} chia cho một số thì được ${b.c}. Số đó là bao nhiêu?`,
};
const TAT_CA = ["soHang", "soBiTru", "soTru", "thuaSo", "soBiChia", "soChia"] as const;

const TEN_TIM: Record<Kieu, [string, string, readonly string[]]> = {
  soHang: ["số hạng", "Lấy tổng trừ đi số hạng kia", ["Lấy tổng cộng với số hạng kia", "Lấy số hạng kia trừ đi tổng", "Lấy tổng chia cho số hạng kia"]],
  soBiTru: ["số bị trừ", "Lấy hiệu cộng với số trừ", ["Lấy hiệu trừ đi số trừ", "Lấy số trừ trừ đi hiệu", "Lấy hiệu nhân với số trừ"]],
  soTru: ["số trừ", "Lấy số bị trừ trừ đi hiệu", ["Lấy số bị trừ cộng với hiệu", "Lấy hiệu trừ đi số bị trừ", "Lấy số bị trừ chia cho hiệu"]],
  thuaSo: ["thừa số", "Lấy tích chia cho thừa số kia", ["Lấy tích nhân với thừa số kia", "Lấy tích trừ đi thừa số kia", "Lấy tích cộng với thừa số kia"]],
  soBiChia: ["số bị chia", "Lấy thương nhân với số chia", ["Lấy thương chia cho số chia", "Lấy thương cộng với số chia", "Lấy số chia trừ đi thương"]],
  soChia: ["số chia", "Lấy số bị chia chia cho thương", ["Lấy số bị chia nhân với thương", "Lấy số bị chia trừ đi thương", "Lấy thương cộng với số bị chia"]],
};

/** Bài lời văn một bước: [kiểu, đề, câu gợi ý, đơn vị] */
const loiVan = (r: May) => {
  const k = r.so(2, 9), q = r.so(3, 10), { c, a } = tongVaPhan(r, 120, 900, 15);
  return r.chon([
    { de: `Cửa hàng có một số quả cam. Bán đi ${a} quả thì còn lại ${c - a} quả. Lúc đầu cửa hàng có bao nhiêu quả cam?`, x: c, tinh: `${c - a} + ${a} = ${c}`, goi: "Muốn biết lúc đầu, gộp số đã bán với số còn lại.", sai: Math.abs(c - 2 * a) },
    { de: `Thư viện có ${a} quyển sách. Sau khi mua thêm một số quyển thì thư viện có ${c} quyển. Thư viện đã mua thêm bao nhiêu quyển sách?`, x: c - a, tinh: `${c} − ${a} = ${c - a}`, goi: "Lấy số sách lúc sau trừ số sách lúc đầu.", sai: c + a },
    { de: `Một cửa hàng có ${c} kg gạo. Sau khi bán, cửa hàng còn ${a} kg. Cửa hàng đã bán bao nhiêu ki-lô-gam gạo?`, x: c - a, tinh: `${c} − ${a} = ${c - a}`, goi: "Số đã bán bằng số lúc đầu trừ số còn lại.", sai: c + a },
    { de: `Có ${k} hộp bánh như nhau, tất cả ${k * q} cái bánh. Mỗi hộp có bao nhiêu cái bánh?`, x: q, tinh: `${k * q} : ${k} = ${q}`, goi: "Chia đều số bánh cho số hộp.", sai: k * q - k },
    { de: `Cô giáo chia một số quyển vở đều cho ${k} bạn, mỗi bạn được ${q} quyển. Cô đã chia bao nhiêu quyển vở?`, x: k * q, tinh: `${q} × ${k} = ${k * q}`, goi: "Gộp số vở của tất cả các bạn.", sai: q + k },
    { de: `Xếp ${k * q} cái ghế thành các hàng, mỗi hàng ${q} cái. Xếp được bao nhiêu hàng ghế?`, x: k, tinh: `${k * q} : ${q} = ${k}`, goi: "Tìm xem tất cả số ghế gồm mấy hàng như thế.", sai: k * q - q },
    { de: `Một xưởng may, buổi sáng may được ${a} chiếc khẩu trang, cả ngày may được ${c} chiếc khẩu trang. Buổi chiều xưởng may được bao nhiêu chiếc khẩu trang?`, x: c - a, tinh: `${c} − ${a} = ${c - a}`, goi: "Cả ngày gồm buổi sáng và buổi chiều.", sai: c + a },
  ]);
};

// Tìm thành phần chưa biết: một bước, bảng nhân chia hoặc phạm vi 1000
export default boSinh("T3-15", 1000, {
  1: {
    soHang: (r) => cau(r, "soHang"),
    soBiTru: (r) => cau(r, "soBiTru"),
    thuaSo: (r) => cau(r, "thuaSo"),
  },
  2: {
    soTru: (r) => cau(r, "soTru"),
    soBiChia: (r) => cau(r, "soBiChia"),
    soChia: (r) => cau(r, "soChia"),
    quyTac: (r) => {
      const b = tao(r, r.chon(TAT_CA)), [ten2, dung, sai] = TEN_TIM[b.kieu];
      return chon(r, `Cho ${b.de}. Muốn tìm ${ten2} chưa biết ở chỗ dấu ?, ta làm thế nào?`, dung, sai.map((s) => [s] as const), ["Thử với một phép tính nhỏ con đã biết.", `Muốn tìm ${ten2}: ${dung.toLowerCase()}.`]);
    },
  },
  3: {
    loiNoi: (r) => {
      const b = tao(r, r.chon(TAT_CA));
      return raSo(r, LOI_NOI[b.kieu](b), b.x, [[b.sai, "Con viết phép tính có dấu ? rồi thử lại."], [b.x + (b.x > 20 ? 10 : 1), "Con tính lại nhé."]], ["Viết thành phép tính, số chưa biết là dấu ?.", `${b.de}`, `${b.quyTac} ${b.tinh}.`]);
    },
    loiVan: (r) => { const b = loiVan(r); return raSo(r, b.de, b.x, [[b.sai, "Con xem đề hỏi phần nào, rồi chọn phép tính."], [b.x + (b.x > 20 ? 10 : 1), "Con tính lại nhé."]], [b.goi, b.tinh]); },
    chonPhep: (r) => {
      const b = tao(r, r.chon(["soTru", "soBiTru", "soHang"] as const));
      const dung = b.tinh.split(" = ")[0], [p, q] = dung.split(/ [+−] /);
      // phép trừ nhầm thì lấy số lớn trừ số bé, không để ra số âm
      const nham = !dung.includes("+") ? `${p} + ${q}` : Number(p) >= Number(q) ? `${p} − ${q}` : `${q} − ${p}`;
      return chon(r, `Để tìm số ở chỗ dấu ? trong ${b.de}, con làm phép tính nào?`, dung, [[nham, "Con nhầm phép cộng với phép trừ."], [`${p} × ${q}`, "Bài này chỉ dùng cộng hoặc trừ."], [`${p} : ${q}`, "Bài này chỉ dùng cộng hoặc trừ."]], [b.quyTac, b.tinh]);
    },
  },
});
