/** Chấm câu điền từ tiếng Việt: hai cách đặt dấu thanh ("hoà", "hòa") là một, còn khác dấu thì vẫn sai. */
import { describe, expect, it } from "vitest";
import type { CauHoi } from "../src/kieu";
import { cham } from "../src/luyen-tap/cham";

const cau = (dapAn: string, chapNhan?: string[]): CauHoi => ({ id: "v", maBai: "V5-14", mau: "dien", mucDo: 1, de: "Điền từ.", trangThai: "cho-duyet", giaiThich: ["a", "b"], dang: "dien-tu", dapAn, chapNhan });

describe("dấu thanh đặt kiểu cũ hay kiểu mới đều đúng", () => {
  it.each([["hoà", "hòa"], ["hòa bình", "hoà bình"], ["thuỷ", "thủy"], ["khoẻ mạnh", "khỏe mạnh"], ["hoà", "HÒA"], ["hoà", "  hòa. "], ["hoà", "hòa".normalize("NFD")]])("đáp án %s, bé gõ %s", (dapAn, go) => {
    expect(cham(cau(dapAn), go)).toBe(true);
    expect(cham(cau(go.trim().replace(".", "")), dapAn)).toBe(true);
  });
  it("cả đáp án chấp nhận thêm cũng vậy", () => { expect(cham(cau("yên", ["hoà thuận"]), "hòa thuận")).toBe(true); });
});
describe("khác nghĩa thì vẫn sai", () => {
  it.each([["hoà", "hoá"], ["hoà", "hoa"], ["hoà", "hoạ"], ["hoà", "họa"], ["mùa", "múa"], ["hoà bình", "hoa bình"], ["hoà bình", "hoa bìǹh"], ["tô", "to"], ["mơ", "mo"]])("đáp án %s, bé gõ %s", (dapAn, go) => {
    expect(cham(cau(dapAn), go)).toBe(false);
  });
});
