/** Nối các màn góc phụ huynh (chặng 3) với dữ liệu thật. Đọc ghi đều qua useVuon và src/luu-tru. */
import { useLocation, useNavigate } from "react-router";
import { useEffect, useState } from "react";
import { BAI } from "./noi-dung";
import { NGUON } from "./luyen-tap/nguon";
import { lapBaoCao, type LoiGap } from "./luyen-tap/bao-cao";
import { ngayCua } from "./luyen-tap/lich-on";
import type { Be } from "./luu-tru/kieu-luu";
import { docSaoLuu, type TepSaoLuu } from "./luu-tru/sao-luu";
import type { DichVuThanhToan } from "./luu-tru/thanh-toan";
import { useTaiKhoan } from "./tai-khoan";
import { useVuon } from "./vuon";
import { BaoCao } from "./trang/BaoCao";
import { BaoCauSai } from "./trang/BaoCauSai";
import { DuLieu } from "./trang/DuLieu";
import { CongPhuHuynh, GocPhuHuynh } from "./trang/GocPhuHuynh";
import { PhieuBaiTap } from "./trang/PhieuBaiTap";
import { KhungPhuHuynh } from "./thanh-phan/PhuHuynh";
import { DangTai } from "./thanh-phan/TrangThai";
import { DauTrang, tenKemLop } from "./thanh-phan/DauTrang";
import { ConVat } from "./thanh-phan/Ve";
import { NhomChon } from "./thanh-phan/NhomChon";

/** Bé của nhà đang dùng máy (bỏ bé của tài khoản khác), và trong đó bé nào đã thuộc tài khoản */
function useBeCuaNha() {
  const { dsBe, kho } = useVuon();
  const { dv, phien } = useTaiKhoan();
  const [loc, datLoc] = useState<{ khac: string[]; nay: string[] } | null>(null);
  useEffect(() => {
    let con = true;
    void Promise.all([dv.beCuaTaiKhoanKhac(kho()), dv.beCuaTaiKhoanNay(kho())]).then(
      ([khac, nay]) => { if (con) datLoc({ khac: khac.map((b) => b.id), nay: nay.map((b) => b.id) }); },
      () => { if (con) datLoc({ khac: dsBe.map((b) => b.id), nay: [] }); }, // không biết của ai thì không cho đụng
    );
    return () => { con = false; };
  }, [dv, dsBe, phien]); // eslint-disable-line react-hooks/exhaustive-deps
  return loc && { ds: dsBe.filter((b) => !loc.khac.includes(b.id)), trongTaiKhoan: loc.nay, khac: loc.khac, soBiAn: dsBe.filter((b) => loc.khac.includes(b.id)).length };
}

const BiAn = ({ so }: { so: number }) => (so ? <p>Máy còn {so} bé thuộc tài khoản khác. Đăng nhập tài khoản đó để xem.</p> : null);

function viDuLoi(l: LoiGap): string | null {
  try { return NGUON[l.maBai]?.sinhDe(l.hatGiong, l.mucDo, l.mau).de ?? null; } catch { return null; }
}

function NoiBaoCao() {
  const nha = useBeCuaNha();
  const { docDuLieuBe, be: dangChon } = useVuon();
  const [chon, datChon] = useState("");
  const [ky, datKy] = useState<7 | 30>(7);
  const [dl, datDl] = useState<TepSaoLuu["be"][number] | null>(null);
  const [loi, datLoi] = useState(false);
  const be: Be | undefined = nha?.ds.find((b) => b.id === chon) ?? nha?.ds.find((b) => b.id === dangChon?.id) ?? nha?.ds[0];
  useEffect(() => {
    let con = true;
    datDl(null); datLoi(false);
    if (be) void docDuLieuBe(be.id).then((d) => { if (con) { datDl(d ?? null); datLoi(!d); } }, () => { if (con) datLoi(true); });
    return () => { con = false; };
  }, [be?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!nha) return <DangTai />;
  return (
    <KhungPhuHuynh tieuDe="Báo cáo học tập" moTa="Bé học bao lâu, vững bài nào và cần luyện thêm bài nào.">
      <BiAn so={nha.soBiAn} />
      {!be ? <p>Máy này chưa có hồ sơ bé nào để xem.</p> : <>
        {nha.ds.length > 1 ? <NhomChon nhan="Chọn bé" giaTri={be.id} muc={nha.ds.map((b) => ({ giaTri: b.id, noiDung: <><ConVat ma={b.conVat} co={34} />{tenKemLop(b)}</> }))} onChon={datChon} /> : <p className="bc-be"><ConVat ma={be.conVat} co={40} /><b>{tenKemLop(be)}</b></p>}
        {loi ? <p role="alert">Không đọc được dữ liệu học của bé. Hãy tải lại trang.</p> : dl ? <BaoCao baoCao={lapBaoCao(dl.tienDo, dl.traLoi, dl.luotHoc, ky, ngayCua(new Date()))} ky={ky} chonKy={datKy} tenBai={(ma) => BAI[ma]?.ten ?? ma} viDuLoi={viDuLoi} /> : <DangTai />}
      </>}
    </KhungPhuHuynh>
  );
}

function NoiDuLieu() {
  const nha = useBeCuaNha();
  const { xuatDuLieu, nhapDuLieu, xoaBe, datLaiTienDo } = useVuon();
  if (!nha) return <DangTai />;
  // C9: xoá dữ liệu trên máy chủ phải đăng nhập lại, nên bé thuộc tài khoản không xoá ở đây
  const chiBeTrenMay = (viec: (id: string) => Promise<void>) => async (id: string) => {
    if (nha.trongTaiKhoan.includes(id)) throw new Error("Bé này thuộc tài khoản. Hãy xoá ở mục Hồ sơ bé.");
    await viec(id);
  };
  return (
    <KhungPhuHuynh tieuDe="Sao lưu và xoá dữ liệu" moTa="Tải tiến độ về máy, khôi phục khi cần, hoặc xoá hẳn.">
      <BiAn so={nha.soBiAn} />
      <DuLieu dsBe={nha.ds} beTaiKhoan={nha.trongTaiKhoan} xuat={() => xuatDuLieu(nha.ds.map((b) => b.id))} kiemTep={docSaoLuu} nhap={(tep) => nhapDuLieu({ ...tep, be: tep.be.filter((b) => !nha.khac.includes(b.hoSo.id)) })} xoaBe={chiBeTrenMay(xoaBe)} datLaiTienDo={chiBeTrenMay(datLaiTienDo)} />
    </KhungPhuHuynh>
  );
}

export function TrangPhuHuynh({ thanhToan, nguonTin }: { thanhToan?: DichVuThanhToan; nguonTin?: DichVuThanhToan }) {
  const { luuBeGiuChon } = useVuon();
  return <><DauTrang ve="/" /><GocPhuHuynh luuBeGiuChon={luuBeGiuChon} thanhToan={thanhToan} nguonTin={nguonTin} /></>;
}
export const TrangBaoCao = () => <><DauTrang ve="/phu-huynh" /><CongPhuHuynh><NoiBaoCao /></CongPhuHuynh></>;
/** Lối vào nằm ngay chỗ bé đang học, nên bé bấm nhầm phải quay lại được đúng câu đang làm */
export function TrangBaoCau({ nguon }: { nguon: DichVuThanhToan }) {
  const tuBai = !!useLocation().state, di = useNavigate();
  return <><DauTrang ve="/phu-huynh" lui={tuBai} /><CongPhuHuynh loiVe={tuBai ? () => void di(-1) : undefined}><BaoCauSai nguon={nguon} /></CongPhuHuynh></>;
}
export const TrangDuLieu = () => <><DauTrang ve="/phu-huynh" /><CongPhuHuynh><NoiDuLieu /></CongPhuHuynh></>;
export function TrangPhieu() {
  const { be } = useVuon();
  return <><DauTrang ve="/phu-huynh" /><CongPhuHuynh><PhieuBaiTap lopDau={be?.lop} /></CongPhuHuynh></>;
}
