import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import type { Goi, QuyenDung } from "../luu-tru/thanh-toan";
import { useThanhToan } from "../thanh-toan";
import { DangTaiKhung, LoiTai, ngayConLai, ngayViet, thoiHanGoi, tien } from "../thanh-phan/GoiHoc";
import { Bt, CanPhien, DongLoi, KhungPhuHuynh, cauLoiApi, giu, useDangXuLy } from "../thanh-phan/PhuHuynh";
import { CongPhuHuynh } from "./GocPhuHuynh";
import "./thanh-toan.css";

/**
 * Màn hình 11 (C13b): các gói học. Phụ huynh so sánh gói miễn phí và gói trả phí, thấy giá, thời hạn, hoàn tiền,
 * chọn một gói rồi bấm một nút để lấy mã QR. Đường dẫn đề xuất: /goi
 */
export default function ThanhToanCacGoi() {
  return <CongPhuHuynh><CanPhien>{() => <NoiDung />}</CanPhien></CongPhuHuynh>;
}

/** Tình trạng gói hiện có, viết bằng lời */
function TinhTrangGoi({ q }: { q: QuyenDung }) {
  if (q.conGoi && q.hetHanLuc) {
    const con = ngayConLai(q.hetHanLuc);
    return q.sapHet
      ? <p className="dong-bo" data-kieu="luu-y" role="status"><Bt ten="canh-bao" /><span><b>Gói sắp hết hạn.</b> {giu(`Còn ${Math.max(con, 0)} ngày, đến ${ngayViet(q.hetHanLuc)}. Gói không tự gia hạn: muốn học tiếp thì mua thêm ở dưới.`)}</span></p>
      : <p className="dong-bo" data-kieu="tot" role="status"><Bt ten="dung" /><span><b>Đang có gói trả phí.</b> {giu(`Còn đến ${ngayViet(q.hetHanLuc)} (còn ${con} ngày).`)}</span></p>;
  }
  if (q.hetHanLuc) {
    return <p className="dong-bo" data-kieu="luu-y" role="status"><Bt ten="canh-bao" /><span><b>Gói đã hết hạn ngày {ngayViet(q.hetHanLuc)}.</b> {giu("Phần trả phí đang khoá. Tiến độ và báo cáo cũ vẫn xem được.")}</span></p>;
  }
  return <p className="dong-bo" role="status"><Bt ten="tat" /><span><b>Đang dùng gói miễn phí.</b> Mua gói trả phí để mở thêm bài.</span></p>;
}

function TheGoiMienPhi({ g }: { g: Goi }) {
  return (
    <section className="tt-goi tt-mien-phi" aria-label={g.ten}>
      <div className="tt-goi-dau"><b className="tt-ten">{g.ten}</b><span className="nhan-thu">Đang có sẵn</span></div>
      <p className="tt-gia">0&nbsp;đ</p>
      <ul className="tt-ds">{g.moTa.map((m) => <li key={m}><Bt ten="dung" co={20} /><span>{giu(m)}</span></li>)}</ul>
    </section>
  );
}

function NoiDung() {
  const dv = useThanhToan();
  const di = useNavigate();
  const [ds, datDs] = useState<Goi[] | null>(null);
  const [quyen, datQuyen] = useState<QuyenDung | null>(null);
  const [loiTai, datLoiTai] = useState("");
  const [chon, datChon] = useState("");
  const [loi, datLoi] = useState("");
  const { dang, chay } = useDangXuLy();
  // Mỗi lần mở màn hình một khoá riêng cho từng gói: bấm hai lần chỉ ra một đơn
  const khoa = useRef(new Map<string, string>());

  const tai = useCallback(async () => {
    datLoiTai("");
    const [g, q] = await Promise.all([dv.dsGoi(), dv.quyenDung()]);
    if (!g.ok) { datLoiTai(cauLoiApi(g.loi)); return; }
    datDs(g.gt);
    if (q.ok) datQuyen(q.gt);
    const dauTien = g.gt.find((x) => x.ma !== "mien-phi");
    datChon((c) => c || dauTien?.id || "");
  }, [dv]);
  useEffect(() => { void tai(); }, [tai]);

  const traPhi = ds?.filter((g) => g.ma !== "mien-phi") ?? [];
  const mienPhi = ds?.find((g) => g.ma === "mien-phi");
  const goiChon = traPhi.find((g) => g.id === chon);

  async function mua() {
    if (!goiChon) return;
    datLoi("");
    await chay(async () => {
      if (!khoa.current.has(goiChon.id)) khoa.current.set(goiChon.id, crypto.randomUUID());
      const r = await dv.taoDon(goiChon.id, khoa.current.get(goiChon.id)!);
      if (!r.ok) { datLoi(cauLoiApi(r.loi)); return; }
      di(`/thanh-toan/${r.gt.don.id}`, { state: { don: r.gt } });
    });
  }

  return (
    <KhungPhuHuynh tieuDe="Các gói học" moTa="Chọn một gói rồi trả bằng mã QR. Gói không tự gia hạn." lop="tt">
      {loiTai ? <LoiTai chu={loiTai} onThuLai={() => void tai()} />
        : !ds ? <DangTaiKhung chu="Đang tải các gói…" />
        : (
          <>
            {quyen && <TinhTrangGoi q={quyen} />}
            {mienPhi && <TheGoiMienPhi g={mienPhi} />}
            {traPhi.length === 0
              ? <p className="khung-ph tt-trong">Chưa có gói trả phí nào. Bạn quay lại sau nhé.</p>
              : (
                <form className="khung-ph tt-mua" onSubmit={(e) => { e.preventDefault(); void mua(); }} aria-busy={dang}>
                  <fieldset className="tt-chon">
                    <legend>Chọn gói trả phí</legend>
                    {traPhi.map((g) => {
                      const dau = `goi-${g.id}`;
                      const moiThang = g.soNgay > 30 ? Math.round(g.gia / (g.soNgay / 30)) : 0;
                      return (
                        <div className="tt-goi" key={g.id} data-chon={g.id === chon || undefined}>
                          <input type="radio" name="goi" value={g.id} checked={g.id === chon} onChange={() => { datChon(g.id); datLoi(""); }}
                            aria-labelledby={`${dau}-ten`} aria-describedby={`${dau}-gia ${dau}-han ${dau}-hoan`} />
                          <div className="tt-goi-dau">
                            <b className="tt-ten" id={`${dau}-ten`}>{g.ten}</b>
                            <span className="tt-dau-chon" aria-hidden="true"><Bt ten="dung" co={22} /></span>
                          </div>
                          <p className="tt-gia" id={`${dau}-gia`}>{tien(g.gia)}</p>
                          <p className="tt-han" id={`${dau}-han`}>
                            {thoiHanGoi(g.soNgay)}. Không tự gia hạn.
                            {moiThang > 0 && <span> Tính ra {tien(moiThang)} mỗi tháng.</span>}
                          </p>
                          <ul className="tt-ds">{g.moTa.map((m) => <li key={m}><Bt ten="dung" co={20} /><span>{giu(m)}</span></li>)}</ul>
                          <p className="tt-hoan" id={`${dau}-hoan`}><Bt ten="dong-bo" co={20} /><span><b>Hoàn tiền: </b>{giu(g.hoanTien)}</span></p>
                        </div>
                      );
                    })}
                  </fieldset>
                  {loi && <DongLoi>{loi}</DongLoi>}
                  <button className="nut chinh to" disabled={dang || !goiChon}>
                    {dang ? "Đang tạo mã…" : goiChon ? `Trả bằng mã QR: ${tien(goiChon.gia)}` : "Chọn một gói"}
                  </button>
                  <p className="ghi-chu">Bước sau sẽ hiện mã QR để quét bằng ứng dụng ngân hàng. Chỉ tính tiền khi bạn chuyển khoản.</p>
                </form>
              )}
            <nav className="tt-lien-ket" aria-label="Việc khác">
              <Link className="nut phu" to="/don-hang">Xem các đơn đã mua</Link>
              <Link className="nut phu" to="/phu-huynh">Về góc phụ huynh</Link>
            </nav>
          </>
        )}
    </KhungPhuHuynh>
  );
}
