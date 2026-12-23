import type { CauHoi, MucDo } from "../kieu";
import { bam } from "../noi-dung/xao";
import { dauVet } from "./luot";
import { NGUON, type NguonCau } from "./nguon";

/** Phiếu bài tập in giấy: chỉ dựng danh sách câu, không lưu gì. */
export interface YeuCauPhieu { lop: 1 | 2 | 3 | 4 | 5; maBai: string[]; soCau: number; hat: number }

const MUC: readonly MucDo[] = [1, 2, 3];
/** Số hạt liên tiếp thử cho một mức của bộ sinh đề trước khi coi là hết câu mới */
const SO_LAN_THU = 200;

const TEN_MAU = /màu|đỏ|xanh|vàng|đen|trắng|red|blue|green|yellow|black|white/i;

/** Phiếu in đen trắng: câu phải phân biệt màu trên hình thì không làm được */
function canMau(c: CauHoi): boolean {
  const loai = c.hinh?.loai;
  // Bóng trong hộp và quạt tròn chỉ khác nhau ở màu
  if (loai === "hop-bong" || loai === "bieu-do-quat") return true;
  if (loai !== "dem-vat" && loai !== "cac-hinh") return false;
  return TEN_MAU.test([c.de, ...("veTrai" in c ? c.veTrai : []), ...("luaChon" in c ? c.luaChon : [])].join(" "));
}

/** Tranh chỉ khác nhau ở màu, in đen trắng thì không phân biệt được */
const TRANH_MAU = ["red", "blue", "green", "yellow", "black", "white"];
const canTranhMau = (c: CauHoi) => (c.hinh?.loai === "tranh" && TRANH_MAU.includes(c.hinh.ma)) || Object.values(c.hinhLuaChon ?? {}).some((x) => TRANH_MAU.includes(x));

/** Đổi lời bảo thao tác trên màn hình, hay nói tới màu, thành lời dùng được trên giấy. Không sửa câu gốc. */
function trenGiay(c: CauHoi): CauHoi {
  let de = c.de.replace("Phần tô đỏ", "Phần tô đậm");
  if (c.dang === "sap-xep") de = de.replace(/^Chạm /, "Viết ");
  if (c.dang === "dong-ho") de = de.replace("Chỉnh đồng hồ", "Vẽ kim đồng hồ");
  const giaiThich = c.giaiThich.map((x) => x.replace("Phần tô đỏ", "Phần tô đậm").replace(/(kim ngắn|cột) màu đỏ/gi, "$1"));
  return { ...c, de, giaiThich };
}

/** Trả về hàm lấy câu chưa có trong phiếu của một bài ở một mức, hết thì undefined */
function nguonCuaBai(bo: NguonCau, ma: string, hat: number, daCo: Set<string>) {
  const hatDau = bam(`${hat}|${ma}`);
  const daThu: Record<MucDo, number> = { 1: 0, 2: 0, 3: 0 };
  // Câu soạn sẵn: xáo sẵn danh sách hạt của từng mức theo hạt giống của phiếu
  const soanSan = bo.hatCo && Object.fromEntries(MUC.map((m) => [m, bo.hatCo!(m)
    .map((x) => [bam(`${hat}|${x}`), x] as const)
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .map((x) => x[1])])) as Record<MucDo, number[]> | undefined;

  return (mucDo: MucDo): CauHoi | undefined => {
    if (!soanSan && !Object.keys(bo.mau[mucDo]).length) return;
    // Bộ sinh đề: mỗi lần gọi được thử lại đủ số hạt, con trỏ hạt đi tiếp chứ không quay lại
    for (let i = 0; soanSan ? daThu[mucDo] < soanSan[mucDo].length : i < SO_LAN_THU; i++) {
      const n = daThu[mucDo]++;
      const c = bo.sinhDe(soanSan ? soanSan[mucDo][n] : hatDau + n, mucDo);
      const vet = dauVet(c);
      // Câu nghe không làm được trên giấy
      if (c.doc || daCo.has(vet) || canMau(c) || canTranhMau(c)) continue;
      daCo.add(vet);
      return trenGiay(c);
    }
  };
}

/**
 * Mỗi vòng mỗi bài góp một câu, nên số câu chia đều (dư thì bài đứng trước được thêm), mức 1, 2, 3 xen kẽ.
 * Bài thiếu câu ở một mức thì lấy mức khác của chính bài đó; hết cả bài thì các bài còn câu làm thay.
 * `thieu` chỉ lớn hơn 0 khi mọi bài đã chọn đều hết câu. Mã bài lặp, không có câu hoặc khác lớp thì bỏ qua.
 */
export function taoPhieu(yc: YeuCauPhieu): { cau: CauHoi[]; thieu: number } {
  const soCau = Math.max(0, Math.floor(yc.soCau) || 0);
  const daCo = new Set<string>();
  let conCau = [...new Set(yc.maBai)]
    .filter((ma) => Object.hasOwn(NGUON, ma) && Number(ma[1]) === yc.lop)
    .map((ma, thuTu) => ({ thuTu, lay: nguonCuaBai(NGUON[ma], ma, yc.hat, daCo) }));

  const cau: CauHoi[] = [];
  for (let vong = 0; cau.length < soCau && conCau.length; vong++) {
    conCau = conCau.filter((b) => {
      if (cau.length >= soCau) return true;
      // Lệch mức theo thứ tự bài, để phiếu nhiều bài ít câu vẫn trộn mức
      const dau = (b.thuTu + vong) % MUC.length;
      for (let k = 0; k < MUC.length; k++) {
        const c = b.lay(MUC[(dau + k) % MUC.length]);
        if (c) { cau.push(c); return true; }
      }
      return false;
    });
  }
  return { cau, thieu: soCau - cau.length };
}

const nhoInDuoc = new Map<string, boolean>();
/** Bài còn ít nhất một câu in được. Bài chỉ có câu nghe hoặc câu nhìn màu thì không. */
export function inDuoc(maBai: string): boolean {
  let co = nhoInDuoc.get(maBai);
  if (co === undefined) nhoInDuoc.set(maBai, (co = taoPhieu({ lop: Number(maBai[1]) as YeuCauPhieu["lop"], maBai: [maBai], soCau: 1, hat: 1 }).cau.length > 0));
  return co;
}
