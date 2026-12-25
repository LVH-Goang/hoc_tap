/** Tranh Tự nhiên và Xã hội, để riêng: không phải từ vựng Tiếng Anh, bài A không dùng */
export const TEN_TRANH_TU_NHIEN: Record<string, string> = {
  "cay-cac-phan": "cây có rễ, thân, lá, hoa, quả",
  "meo-dung": "con mèo đang đứng",
  "den-nguoi-do": "đèn đi bộ hình người đứng màu đỏ",
  "den-nguoi-xanh": "đèn đi bộ hình người đang đi màu xanh",
  "bien-cam-di-bo": "biển tròn viền đỏ, người đi bộ bị gạch chéo",
  "bien-sang-duong": "biển vuông màu xanh, người đi trên vạch",
  "bien-tre-em": "biển tam giác viền đỏ, có hình trẻ em",
};

/**
 * Mã tranh từ vựng Tiếng Anh lớp 1–3: mã → tên tiếng Việt (dùng làm nhãn cho trình đọc màn hình).
 * Người soạn bài chỉ dùng mã có ở đây; người vẽ (thanh-phan) phải vẽ đủ, mỗi tranh khác rõ các tranh còn lại.
 */
const TEN_TRANH_TIENG_ANH: Record<string, string> = Object.fromEntries(`
hello:hai bạn vẫy tay chào|goodbye:bạn đeo cặp vẫy tay tạm biệt|
red:màu đỏ|blue:màu xanh da trời|green:màu xanh lá cây|yellow:màu vàng|black:màu đen|white:màu trắng|
one:số 1|two:số 2|three:số 3|four:số 4|five:số 5|six:số 6|seven:số 7|eight:số 8|nine:số 9|ten:số 10|
eleven:số 11|twelve:số 12|thirteen:số 13|fourteen:số 14|fifteen:số 15|sixteen:số 16|seventeen:số 17|eighteen:số 18|nineteen:số 19|twenty:số 20|
mum:mẹ|dad:bố|brother:anh hoặc em trai|sister:chị hoặc em gái|baby:em bé|grandma:bà|grandpa:ông|friend:hai người bạn|
cat:con mèo|dog:con chó|bird:con chim|fish:con cá|rabbit:con thỏ|duck:con vịt|cow:con bò|pig:con lợn|chicken:con gà|horse:con ngựa|sheep:con cừu|goat:con dê|elephant:con voi|monkey:con khỉ|
book:quyển sách|pen:bút mực|pencil:bút chì|ruler:thước kẻ|bag:cặp sách|rubber:cục tẩy|desk:bàn học|chair:cái ghế|board:cái bảng|notebook:quyển vở|
ball:quả bóng|doll:búp bê|car:ô tô|kite:cái diều|robot:người máy|teddy:gấu bông|yo-yo:cái yo-yo|train:tàu hoả|plane:máy bay|
milk:sữa|water:nước|juice:nước ép|rice:cơm|bread:bánh mì|egg:quả trứng|cake:bánh ngọt|soup:bát canh|
head:cái đầu|eye:con mắt|ear:cái tai|nose:cái mũi|mouth:cái miệng|hand:bàn tay|foot:bàn chân|hair:mái tóc|
hat:cái mũ|shirt:áo sơ mi|dress:váy liền|shoes:đôi giày|socks:đôi tất|coat:áo khoác|shorts:quần đùi|
bed:cái giường|door:cửa ra vào|window:cửa sổ|table:cái bàn|lamp:cái đèn|sofa:ghế dài|kitchen:phòng bếp|bedroom:phòng ngủ|bathroom:phòng tắm|living-room:phòng khách|house:ngôi nhà|garden:khu vườn|
apple:quả táo|banana:quả chuối|orange:quả cam|mango:quả xoài|grapes:chùm nho|watermelon:quả dưa hấu|
run:bạn đang chạy|jump:bạn đang nhảy|swim:bạn đang bơi|sing:bạn đang hát|dance:bạn đang múa|read:bạn đang đọc sách|draw:bạn đang vẽ|
sunny:trời nắng|rainy:trời mưa|cloudy:trời nhiều mây|windy:trời có gió|hot:trời nóng|cold:trời lạnh|
classroom:lớp học|library:thư viện|computer-room:phòng máy tính|playground:sân chơi|school:trường học|
chess:chơi cờ|football:đá bóng|badminton:đánh cầu lông|skipping:nhảy dây|hide-and-seek:chơi trốn tìm
`.split("|").map((x) => x.trim().split(":") as [string, string]));

/** Tên của mọi tranh, để tra nhãn và kiểm tra mã */
export const TEN_TRANH: Record<string, string> = { ...TEN_TRANH_TIENG_ANH, ...TEN_TRANH_TU_NHIEN };
