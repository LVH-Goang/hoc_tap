/**
 * Xuất, nhập, xoá dữ liệu (C9). Thành phần thuần: mọi việc đọc ghi nhận qua props,
 * tiêu đề trang và nút quay lại do màn hình chứa nó lo (đặt trong KhungPhuHuynh để nút đúng kiểu).
 */
import { useState, type ChangeEvent } from "react";
import type { Be } from "../luu-tru/kieu-luu";
import { TOI_DA_KI_TU, type TepSaoLuu } from "../luu-tru/sao-luu";
import { tenKemLop } from "../thanh-phan/DauTrang";
import { Bt, DongLoi, DongThanhCong, HopHoi, useDangXuLy } from "../thanh-phan/PhuHuynh";
import { ConVat } from "../thanh-phan/Ve";
import "./du-lieu.css";

/** kiemTep giới hạn theo số kí tự, còn file đo theo byte: mỗi kí tự dài nhất 3 byte UTF-8 nên không chặn nhầm file đọc được */
const TOI_DA_BYTE = TOI_DA_KI_TU * 3;

export interface KetQuaNhap { beMoi: number; beGop: number; traLoiThem: number; luotThem: number; boQua: string[]; lyDo?: Record<string, string> }
interface Props {
  dsBe: Be[];
  /** Mã các bé đã thuộc tài khoản: không xoá ở màn này */
  beTaiKhoan: string[];
  xuat: () => Promise<TepSaoLuu>;
  kiemTep: (chuoi: string) => { ok: true; gt: TepSaoLuu } | { ok: false; loi: string };
  nhap: (tep: TepSaoLuu) => Promise<KetQuaNhap>;
  xoaBe: (id: string) => Promise<void>;
  datLaiTienDo: (id: string) => Promise<void>;
}

/** Đếm trong tệp đã qua kiểm tra để phụ huynh xem trước */
function tomTat({ be }: TepSaoLuu) {
  return {
    tenBe: be.map((b) => tenKemLop(b.hoSo)),
    traLoi: be.reduce((n, b) => n + b.traLoi.length, 0),
    luot: be.reduce((n, b) => n + b.luotHoc.length, 0),
  };
}

/** Phần bị bỏ qua khi nhập, ghi bằng tên bé và lý do */
function lyDoBoQua(tep: TepSaoLuu, kq: KetQuaNhap) {
  const ds = kq.boQua.map((id) => {
    const b = tep.be.find((x) => x.hoSo.id === id);
    return `${b ? tenKemLop(b.hoSo) : "Một bé"}: ${kq.lyDo?.[id] ?? "bé này đã được xoá và đang chờ xoá trong tài khoản, nên không nhập lại."}`;
  });
  // Màn chứa đã lọc bé của tài khoản khác trước khi nhập, nên chỉ biết được số lượng
  const khac = tep.be.length - kq.beMoi - kq.beGop - kq.boQua.length;
  if (khac > 0) ds.push(`${khac} bé thuộc tài khoản khác trên máy này, nên không nhập.`);
  return ds;
}

type Phan = "xuat" | "nhap" | "xoa";
type Tin = { phan: Phan; loai: "loi" | "xong"; cau: string } | null;

export function DuLieu({ dsBe, beTaiKhoan, xuat, kiemTep, nhap, xoaBe, datLaiTienDo }: Props) {
  const [tin, datTin] = useState<Tin>(null);
  const [cho, datCho] = useState<{ ten: string; gt: TepSaoLuu } | null>(null);
  const [ketQua, datKetQua] = useState<(KetQuaNhap & { cauBoQua: string[] }) | null>(null);
  const [hoi, datHoi] = useState<{ viec: "be" | "tien-do"; be: Be } | null>(null);
  const [loiHoi, datLoiHoi] = useState("");
  const { dang, chay } = useDangXuLy();

  const bao = (phan: Phan, loai: "loi" | "xong", cau: string) => datTin({ phan, loai, cau });
  const hienTin = (phan: Phan) => tin?.phan !== phan ? null
    : tin.loai === "loi" ? <DongLoi>{tin.cau}</DongLoi> : <DongThanhCong>{tin.cau}</DongThanhCong>;

  const taiVe = () => chay(async () => {
    datTin(null);
    try {
      const blob = new Blob([JSON.stringify(await xuat())], { type: "application/json" });
      const tep = `khu-vuon-cua-em-du-lieu-${new Date().toLocaleDateString("sv-SE")}.json`;
      const url = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = url; a.download = tep; document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      bao("xuat", "xong", `Đã tải file ${tep} về máy.`);
    } catch { bao("xuat", "loi", "Chưa tạo được file. Thử lại nhé."); }
  });

  const chonTep = (e: ChangeEvent<HTMLInputElement>) => {
    const o = e.target, f = o.files?.[0];
    o.value = ""; // chọn lại đúng file cũ vẫn chạy
    if (!f) return;
    void chay(async () => {
      datTin(null); datCho(null); datKetQua(null);
      if (f.size > TOI_DA_BYTE) { bao("nhap", "loi", "File lớn quá nên chưa đọc. Chọn đúng file đã tải từ Khu vườn của em nhé."); return; }
      try {
        const k = kiemTep(await f.text());
        if (k.ok) datCho({ ten: f.name, gt: k.gt });
        else bao("nhap", "loi", k.loi);
      } catch { bao("nhap", "loi", "Không đọc được file này. Máy chưa thay đổi gì."); }
    });
  };

  const xacNhanNhap = () => chay(async () => {
    if (!cho) return;
    datTin(null);
    try {
      const kq = await nhap(cho.gt);
      datKetQua({ ...kq, cauBoQua: lyDoBoQua(cho.gt, kq) });
      datCho(null);
    } catch { bao("nhap", "loi", "Chưa nhập xong. Thử lại nhé."); }
  });

  const hoiXoa = (viec: "be" | "tien-do", be: Be) => { datTin(null); datLoiHoi(""); datHoi({ viec, be }); };
  const dongHoi = () => { if (!dang) datHoi(null); };
  const xacNhanXoa = () => chay(async () => {
    if (!hoi) return;
    const { viec, be } = hoi;
    datLoiHoi("");
    try {
      await (viec === "be" ? xoaBe(be.id) : datLaiTienDo(be.id));
      datHoi(null);
      bao("xoa", "xong", viec === "be" ? `Đã xoá bé ${tenKemLop(be)}.` : `Đã xoá tiến độ học của bé ${tenKemLop(be)}.`);
    } catch (e) { datLoiHoi(e instanceof Error && !(e instanceof DOMException) && e.message ? e.message : "Chưa xoá được. Thử lại nhé."); }
  });

  const xem = cho ? tomTat(cho.gt) : null;

  return (
    <div className="du-lieu">
      <section className="khung-ph" aria-labelledby="dl-xuat">
        <h2 id="dl-xuat">Tải dữ liệu về máy</h2>
        <p>File có dữ liệu của bé: biệt danh, lớp và việc học. Cất cẩn thận, không gửi cho người lạ.</p>
        {hienTin("xuat")}
        {dsBe.length === 0
          ? <p>Máy này chưa có bé nào nên chưa có gì để tải.</p>
          : <button type="button" className={cho ? "nut" : "nut chinh"} disabled={dang} onClick={taiVe}>Tải file dữ liệu</button>}
      </section>

      <section className="khung-ph" aria-labelledby="dl-nhap">
        <h2 id="dl-nhap">Nhập dữ liệu từ file</h2>
        <p>Chọn file .json đã tải trước đó. Máy kiểm tra trước, bấm xác nhận thì mới ghi.</p>
        <label className={`nut dl-chon${!cho && dsBe.length === 0 ? " chinh" : ""}`}>
          <input className="an" type="file" accept=".json,application/json" disabled={dang} onChange={chonTep} />
          {cho ? "Chọn file khác" : "Chọn file"}
        </label>
        {hienTin("nhap")}
        {cho && xem && (
          <div className="dl-tom-tat" role="status">
            <p><b>File {cho.ten}</b> đọc được. Chưa ghi gì vào máy.</p>
            <ul>
              <li>Số bé: {xem.tenBe.length}{xem.tenBe.length > 0 && ` (${xem.tenBe.join(", ")})`}</li>
              <li>Số lượt học: {xem.luot.toLocaleString("vi-VN")}</li>
              <li>Số câu trả lời: {xem.traLoi.toLocaleString("vi-VN")}</li>
            </ul>
            <div className="hang-nut">
              <button type="button" className="nut chinh" disabled={dang} onClick={xacNhanNhap}>{dang ? "Đang nhập…" : "Nhập vào máy này"}</button>
              <button type="button" className="nut" disabled={dang} onClick={() => { datCho(null); datTin(null); }}>Huỷ</button>
            </div>
          </div>
        )}
        {ketQua && (
          <>
            <DongThanhCong>Đã nhập xong.</DongThanhCong>
            <ul className="dl-ket-qua">
              <li>Bé mới thêm: {ketQua.beMoi}</li>
              <li>Bé được gộp: {ketQua.beGop}</li>
              <li>Lượt học thêm: {ketQua.luotThem.toLocaleString("vi-VN")}</li>
              <li>Câu trả lời thêm: {ketQua.traLoiThem.toLocaleString("vi-VN")}</li>
            </ul>
            {ketQua.cauBoQua.length > 0 && (
              <details className="dl-bo-qua">
                <summary>Có phần bị bỏ qua</summary>
                <ul>{ketQua.cauBoQua.map((x, i) => <li key={i}>{x}</li>)}</ul>
              </details>
            )}
          </>
        )}
      </section>

      <section className="khung-ph nguy-hiem" aria-labelledby="dl-xoa">
        <h2 id="dl-xoa"><Bt ten="canh-bao" />Xoá dữ liệu</h2>
        <p>Đã xoá là mất hẳn. Muốn giữ lại thì tải file dữ liệu trước.</p>
        {hienTin("xoa")}
        {dsBe.length === 0 ? <p>Máy này chưa có bé nào.</p> : (
          <ul className="ds-be-ph dl-ds-be">
            {dsBe.map((b) => (
              <li key={b.id}>
                <ConVat ma={b.conVat} co={48} />
                <span className="ten-ph"><b>{tenKemLop(b)}</b></span>
                {beTaiKhoan.includes(b.id)
                  ? <p className="dl-tai-khoan">Bé thuộc tài khoản: muốn xoá thì vào mục Hồ sơ của các bé.</p>
                  : <span className="dl-nut-be">
                    <button type="button" className="nut nho nguy" disabled={dang} onClick={() => hoiXoa("tien-do", b)} aria-label={`Xoá tiến độ của bé ${tenKemLop(b)}`}>Xoá tiến độ</button>
                    <button type="button" className="nut nho nguy" disabled={dang} onClick={() => hoiXoa("be", b)} aria-label={`Xoá bé ${tenKemLop(b)}`}>Xoá bé</button>
                  </span>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <HopHoi mo={!!hoi} tieuDe={!hoi ? "" : hoi.viec === "be" ? `Xoá bé ${tenKemLop(hoi.be)}?` : `Xoá tiến độ của bé ${tenKemLop(hoi.be)}?`} onDong={dongHoi}>
        {hoi?.viec === "be"
          ? <p>Bé và mọi dữ liệu học của bé (bài đã học, kết quả, ngày ôn) sẽ bị xoá khỏi máy này ngay. Nếu có dùng tài khoản thì trong tài khoản sẽ xoá khi đồng bộ được. Mất hẳn, không khôi phục được.</p>
          : <p>Bài đã học, kết quả và ngày ôn của bé sẽ bị xoá, bé học lại từ đầu. Hồ sơ của bé (biệt danh, lớp, con vật) vẫn còn. Mất hẳn, không khôi phục được. Nếu sau này nhập lại file đã tải trước đó, mà bé vẫn giữ tên, hình và lớp, thì tiến độ cũ trong file sẽ được gộp trở lại vào bé này.</p>}
        {loiHoi && <DongLoi>{loiHoi}</DongLoi>}
        <div className="hang-nut doc">
          <button type="button" className="nut chinh" autoFocus disabled={dang} onClick={dongHoi}>{hoi?.viec === "be" ? "Giữ bé lại" : "Giữ tiến độ"}</button>
          <button type="button" className="nut nguy" disabled={dang} onClick={xacNhanXoa}><Bt ten="canh-bao" />{dang ? "Đang xoá…" : hoi?.viec === "be" ? "Xoá bé và dữ liệu học" : "Xoá tiến độ học"}</button>
        </div>
      </HopHoi>
    </div>
  );
}
