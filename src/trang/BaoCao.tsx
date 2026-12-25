/**
 * Báo cáo học tập cho phụ huynh (C9). Thành phần thuần: mọi số liệu nhận qua props,
 * tiêu đề trang và nút quay lại do màn hình chứa nó lo.
 */
import type { BaoCao as DuLieuBaoCao, LoiGap } from "../luyen-tap/bao-cao";
import { congNgay, ngayCua } from "../luyen-tap/lich-on";
import { BAI, CAU_KHAC, CAU_TV } from "../noi-dung";
import { ChuToan } from "../thanh-phan/ChuToan";
import { NhomChon } from "../thanh-phan/NhomChon";
import { Cay } from "../thanh-phan/Ve";
import "./bao-cao.css";

interface Props {
  baoCao: DuLieuBaoCao;
  tenBai: (ma: string) => string;
  viDuLoi?: (l: LoiGap) => string | null;
  chonKy: (n: 7 | 30) => void;
  ky: 7 | 30;
}

type Ngay = DuLieuBaoCao["theoNgay"][number];

/** Bài (hoặc câu soạn sẵn của bài) chưa có người duyệt */
const CHUA_DUYET = new Set([...CAU_TV, ...CAU_KHAC].filter((c) => c.trangThai === "cho-duyet").map((c) => c.maBai));
const banThu = (ma: string) => BAI[ma]?.trangThai === "cho-duyet" || CHUA_DUYET.has(ma);

export const ngayThang = (ngay: string) => `${ngay.slice(8, 10)}/${ngay.slice(5, 7)}`;
function ngayCuaLuc(luc: string) {
  const d = new Date(luc);
  return Number.isNaN(d.getTime()) ? "" : ngayThang(ngayCua(d));
}
/** Không để số có dấu cách hàng nghìn ("12 345") bị tách xuống hai dòng */
const lienSo = (s: string) => s.replace(/(\d) (?=\d{3}(?!\d))/g, "$1\u00a0");
/** Có học mà chưa tròn một phút thì ghi "<1", không ghi 0 */
const phut = (giay: number) => (giay <= 0 ? "0" : giay < 30 ? "<1" : String(Math.round(giay / 60)));

/** Đáp án lưu dạng chữ. Dạng nối, sắp xếp, đồng hồ, đúng sai được lưu bằng JSON nên đổi lại cho dễ đọc. */
function vietDapAn(s: string): string {
  let v: unknown = s;
  if (/^([[{]|true$|false$)/.test(s)) {
    try { v = JSON.parse(s); } catch { return s; }
  }
  if (typeof v === "boolean") return v ? "Đúng" : "Sai";
  if (Array.isArray(v)) return v.join("; ");
  if (v && typeof v === "object" && "gio" in v && "phut" in v) return `${v.gio} giờ ${v.phut} phút`;
  // Số bé gõ liền được viết lại kiểu Việt Nam: 12 000
  if (/^\d{4,}$/.test(s)) return s.replace(/\B(?=(\d{3})+$)/g, "\u00a0");
  return lienSo(s.trim()) || "(để trống)";
}

/** Một hàng cột cho cả kỳ. 7 ngày ghi số và ngày dưới từng cột; 30 ngày cột mảnh, mỗi tuần một nhãn ngày. Chữ giữ nguyên cỡ dù khung rộng hay hẹp. */
const BieuDo = ({ ds }: { ds: Ngay[] }) => <CotNgay moTa="Thời gian học" toiThieu={60} ds={ds.map((n) => ({ ngay: n.ngay, gt: n.giayLam, so: phut(n.giayLam), chu: `${phut(n.giayLam)} phút` }))} />;
/** `so` là số ghi trên cột khi chỉ có 7 ngày, `chu` là câu khi rê chuột và cho trình đọc màn hình. Dùng cả ở báo cáo quản trị. */
export function CotNgay({ ds, moTa: ten, toiThieu = 1 }: { ds: { ngay: string; gt: number; so?: string; chu: string }[]; moTa: string; toiThieu?: number }) {
  const caoNhat = Math.max(toiThieu, ...ds.map((n) => n.gt));
  const thua = ds.length <= 7;
  const moTa = ds.map((n) => `ngày ${ngayThang(n.ngay)}: ${n.chu}`).join("; ");
  return (
    <div className="bc-cot" data-thua={thua || undefined} role="img" aria-label={`${ten}, ${moTa}`}>
      {ds.map((n, i) => {
        const coNhan = thua || (ds.length - 1 - i) % 7 === 0;
        return (
          <div key={n.ngay} className="bc-ngay" title={`${ngayThang(n.ngay)}: ${n.chu}`}>
            <div className="bc-ong">
              {thua && <b className={n.gt > 0 ? undefined : "khong"}>{n.so ?? n.gt}</b>}
              <i data-khong={n.gt > 0 ? undefined : ""} style={n.gt > 0 ? { height: `${Math.max(5, (n.gt / caoNhat) * 100)}%` } : undefined} />
            </div>
            <span>{coNhan ? ngayThang(n.ngay) : ""}</span>
          </div>
        );
      })}
    </div>
  );
}

function DanhSachBai({ ten, ma, trong, trangThai, tenBai }: { ten: string; ma: string[]; trong: string; trangThai: "vung" | "dang-luyen"; tenBai: Props["tenBai"] }) {
  return (
    <section className="khung-ph bc-ds">
      <h2>{ten}{ma.length > 0 && ` (${ma.length})`}</h2>
      {ma.length === 0 ? <p>{trong}</p> : (
        <ul className="bc-bai">
          {ma.map((m, i) => <li key={m}><Cay trangThai={trangThai} giong={i} co={28} /><span>{tenBai(m)}</span></li>)}
        </ul>
      )}
    </section>
  );
}

function MotLoi({ loi, tenBai, viDuLoi }: { loi: LoiGap } & Pick<Props, "tenBai" | "viDuLoi">) {
  const viDu = viDuLoi?.(loi);
  const lanCuoi = ngayCuaLuc(loi.lanCuoi);
  return (
    <li>
      <p><b>{tenBai(loi.maBai)}</b></p>
      {viDu && <p className="bc-vi-du"><ChuToan>{lienSo(viDu)}</ChuToan></p>}
      <p>Bé đã trả lời: <b><ChuToan>{vietDapAn(loi.dapAnBe)}</ChuToan></b></p>
      <p className="bc-phu">Sai {loi.soLan} lần{lanCuoi && `, gần nhất ngày ${lanCuoi}`}</p>
    </li>
  );
}

const SO_LOI_HIEN = 5;

export function BaoCao({ baoCao, tenBai, viDuLoi, chonKy, ky }: Props) {
  const { soCau, soDung, baiVung, baiCanLuyen, loiHayGap } = baoCao;
  // Ngày không học có thể vắng trong dữ liệu, điền cho đủ cả kỳ
  const theo = new Map(baoCao.theoNgay.map((n) => [n.ngay, n]));
  const ds: Ngay[] = Array.from({ length: ky }, (_, i) => {
    const ngay = congNgay(baoCao.denNgay, i + 1 - ky);
    return theo.get(ngay) ?? { ngay, giayLam: 0, soCau: 0 };
  });
  const tongGiay = ds.reduce((t, n) => t + n.giayLam, 0);
  const coHoc = soCau > 0 || tongGiay > 0;
  const coGi = coHoc || baiVung.length > 0 || baiCanLuyen.length > 0 || loiHayGap.length > 0;
  const khoaLoi = (l: LoiGap) => `${l.maBai} ${l.mau}`;
  const coBanThu = [...baiVung, ...baiCanLuyen, ...loiHayGap.map((l) => l.maBai)].some(banThu);
  // Ngày học lâu nhất, để biểu đồ 30 ngày (không ghi số trên cột) vẫn đọc được độ lớn
  const nhieuNhat = ds.reduce((a, n) => (n.giayLam > a.giayLam ? n : a), ds[0]);

  return (
    <div className="bao-cao">
      <NhomChon<7 | 30> lop="bc-ky" nhan="Chọn khoảng thời gian" giaTri={ky} onChon={chonKy}
        muc={[{ giaTri: 7, noiDung: "7 ngày" }, { giaTri: 30, noiDung: "30 ngày" }]} />

      {!coGi ? (
        <section className="khung-ph bc-trong">
          <Cay trangThai="moi" co={72} />
          <h2>Chưa có dữ liệu</h2>
          <p>Bé chưa học trong {ky} ngày này. Khi bé làm bài, báo cáo sẽ hiện ở đây.</p>
        </section>
      ) : (
        <>
          {coBanThu && <p className="bc-ban-thu"><span className="nhan-thu">Bản thử</span><span>Có bài trong báo cáo này chưa được giáo viên duyệt, có thể còn chỗ chưa đúng.</span></p>}

          <section className="khung-ph bc-chinh">
            <h2>Thời gian học</h2>
            <p className="bc-phu">Từ {ngayThang(ds[0].ngay)} đến {ngayThang(baoCao.denNgay)}</p>
            {coHoc ? (
              <>
                <dl className="bc-tong">
                  <div><dt>Phút học</dt><dd>{phut(tongGiay)}</dd></div>
                  <div><dt>Câu đã làm</dt><dd>{soCau}</dd></div>
                  <div><dt>Câu đúng lần đầu</dt><dd>{soDung}/{soCau}</dd></div>
                </dl>
                <p className="bc-phu">{ky === 7 ? "Số trên mỗi cột là số phút." : nhieuNhat.giayLam > 0 ? `Mỗi cột là một ngày. Học lâu nhất: ${phut(nhieuNhat.giayLam)} phút, ngày ${ngayThang(nhieuNhat.ngay)}.` : "Mỗi cột là một ngày."}</p>
                <BieuDo ds={ds} />
              </>
            ) : <p>Bé chưa làm câu nào trong {ky} ngày này.</p>}
          </section>

          <div className="bc-phai">
            <DanhSachBai ten="Bài đã vững" ma={baiVung} trangThai="vung" tenBai={tenBai} trong="Chưa có bài nào vững. Bài vững khi bé làm đúng từ 8 trên 10 câu vào 2 ngày khác nhau." />
            <DanhSachBai ten="Bài cần luyện thêm" ma={baiCanLuyen} trangThai="dang-luyen" tenBai={tenBai} trong="Hiện chưa có bài nào cần luyện thêm." />
          </div>

          <section className="khung-ph">
            <h2>Lỗi hay gặp</h2>
            {loiHayGap.length === 0 ? <p>Chưa ghi nhận lỗi nào trong {ky} ngày này.</p> : (
              <>
                {baiCanLuyen.length === 0 && <p className="bc-phu">Đây là những câu bé sai ở lần trả lời đầu. Sai vài câu chưa có nghĩa là phải luyện lại cả bài.</p>}
                <ul className="bc-loi">
                  {loiHayGap.slice(0, SO_LOI_HIEN).map((l) => <MotLoi key={khoaLoi(l)} loi={l} tenBai={tenBai} viDuLoi={viDuLoi} />)}
                </ul>
                {loiHayGap.length > SO_LOI_HIEN && (
                  <details className="bc-them">
                    <summary>Xem thêm {loiHayGap.length - SO_LOI_HIEN} lỗi</summary>
                    <ul className="bc-loi">
                      {loiHayGap.slice(SO_LOI_HIEN).map((l) => <MotLoi key={khoaLoi(l)} loi={l} tenBai={tenBai} viDuLoi={viDuLoi} />)}
                    </ul>
                  </details>
                )}
              </>
            )}
          </section>
        </>
      )}

      <p className="ghi-chu">Thời gian chỉ tính lúc bé làm câu hỏi. Thời gian xem bài giảng và đọc lời giải chưa được tính.</p>
    </div>
  );
}
