// Quy tắc nhận dạng cho "Dán & nhập tự động" (lib/orders/paste.ts). Mọi biểu thức so trên chữ đã bỏ dấu (flat) nên \b dùng được với tiếng Việt
import { fold } from "@/lib/address/text";
import type { OrderChannel } from "@/lib/orders/create";

export type Field = "name" | "sender" | "phone" | "email" | "address" | "channel" | "note";
export const LABELS: [Field, RegExp][] = [
  ["name", /^(?:ho\s*(?:va\s*)?ten|ten(?:\s*(?:khach(?:\s*hang)?|nguoi\s*nhan))?|nguoi\s*nhan|khach(?:\s*hang)?|name)$/],
  ["sender", /^nguoi\s*(?:dat|mua|gui)$/],
  ["phone", /^(?:sdt|so|so\s*dien\s*thoai|so\s*dt|dien\s*thoai|dt|phone|tel|(?:so\s*)?zalo)$/],
  ["email", /^(?:e-?mail|mail)$/],
  ["address", /^(?:dia\s*chi(?:\s*(?:giao|nhan)(?:\s*hang)?)?|d\s*\/\s*c|dc|address|giao\s*(?:toi|den|ve))$/],
  ["channel", /^(?:dat\s*qua|kenh|nguon)$/],
  ["note", /^(?:ghi\s*chu|luu\s*y|note)$/],
];

// Bỏ dấu, giữ nguyên độ dài để vị trí tìm được dùng thẳng cho chữ gốc
export const flat = (s: string) => {
  const f = fold(s);
  return f.length === s.length ? f : [...Array(s.length).keys()].map((i) => fold(s[i])[0] ?? " ").join("");
};

// Số Việt Nam: 0xxxxxxxxx / +84 / 84, cho phép dấu cách, chấm, gạch giữa các số (không qua dòng khác).
// Di động đúng 10 số — không nuốt số nhà đứng sau ("0933 222 111 9 Pasteur"); số bàn và dạng khác 9–11 số
// Mã vùng có thể trong ngoặc: "(+84) 900.000.132", "(028) 3822 1234"
export const PHONE = /(?<!\d)(?:(?:\(?\+?84\)?[^\S\n]?0?|0)[^\S\n]?[35789](?:[^\S\n]|[.-])?(?:\d(?:[^\S\n]|[.-])?){7}\d(?!\d)|(?:\(?\+?84\)?|\(?0)(?:\)?(?:[^\S\n]|[.-])?\d){8,10}(?!\d))/;
export const PHONES = new RegExp(PHONE.source, "g");
export const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
export const LINKS = /(?:https?:\/\/|www\.)\S+|(?<![\w@.])(?:[\w-]+\.)+(?:com|vn|me|net)\/\S*/gi;

// Dấu hiệu địa chỉ: số nhà, đường, phường, quận… So chữ CÓ DẤU trước ("Phương", "Quân", "Dương" là tên người, không phải phường, quận, đường).
// Từ đứng cuối đoạn cũng là tên ("Xuân Trường", "Quang Đường"): từ địa chỉ luôn có chữ theo sau.
// Chỉ đoạn không có dấu nào mới so không dấu, và từ trùng tên người phải có số hoặc ít nhất hai chữ theo sau ("phuong ben nghe", không phải "Thu Phuong", "Phuong Anh")
const ADDRESS_VN =
  /(?<!\p{L})(?:số|đường|phố|phường|xã|quận|huyện|thị xã|thị trấn|thành phố|ấp|thôn|khu|hẻm|ngõ|ngách|chung cư|tòa|toà|căn hộ|ký túc xá|kí túc xá|đại học|bệnh viện|công ty|tp|kp|ktx|block|kdc|kcn|đhqg|landmark|vinhomes|masteri|sunrise)(?=[\s.]+\S)|(?<!\p{L})(?:chợ|cổng|trường)(?=\s+\p{L})|(?<!\p{L})(?:[pqf]|phuong|quan)\.?\s*\d|(?<!\p{L})[pq]\.\s*\p{L}/iu;
const ADDRESS_PLAIN = /\b(?:hem|ap|thon|khu pho|chung cu|toa|ky tuc xa|dhqg)\b|\b(?:so|duong|pho|phuong|xa|quan|huyen|thi xa|thi tran|thanh pho)\s+(?:\d|[a-z]+\s+[a-z])/i;
export function addressWord(s: string) {
  const at = s.search(ADDRESS_VN);
  return at < 0 && flat(s) === s.toLowerCase() ? s.search(ADDRESS_PLAIN) : at;
}
// "nhà ở 12 Lê Lợi", "nhà em ở số 5": bỏ cụm dẫn trước địa chỉ (giữ "nhà thờ", "nhà văn hóa")
export const ADDRESS_LEAD = /^(?:(?:nhà|ở|tại|em|mình|chị|anh|địa chỉ|là|của)\s+)+(?=\p{Lu}|\d|(?:số|hẻm|ngõ|ấp|thôn|khu|chung cư|tòa|toà|đường|phố|phường|xã|chợ|ktx)\s)/iu;

const CHANNELS: [OrderChannel, RegExp][] = [
  ["zalo", /\bzalo\b/],
  ["facebook", /\b(?:facebook|fb|messenger|mess|fanpage|inbox page)\b/],
  ["store", /\b(?:tai cua hang|tai shop|ghe shop|den shop|mua truc tiep)\b/],
  // "gọi điện trước khi giao" là lời dặn, không phải kênh đặt
  ["phone", /\b(?:goi dien(?!\s+(?:truoc|cho|khi|roi))|qua dien thoai|hotline)\b/],
  ["other", /\b(?:instagram|ig|tiktok|shopee)\b/],
];
export const channelOf = (s: string) => CHANNELS.find(([, re]) => re.test(fold(s)))?.[0];

// Lời chào đầu tin: "Chị ơi, …", "Shop ơi …", "Hello shop"
export const GREETING = /^(?:da\s+)?(?:(?:chi|anh|em|shop|ban|c|a|ad)\s+oi|(?:hi|hello|alo|chao)(?:\s+(?:chi|anh|em|shop|ban|ad))?)(?=$|[\s,.!])[\s,.!]*/;
// "… giao về / ship tới / gửi đến …": phần sau thường là địa chỉ
export const SHIP_TO = /\b(?:giao|ship|gui)(?:\s+(?:hang|giup|cho|em|minh|chi|anh|toi))*\s+(?:(?:ve|toi|den|qua)\s+(?=\S)|(?:\S+\s+){1,6}?(?:ve|toi|den)\s+(?=(?:so\s+)?\d+(?!\d*\s*(?:h|gio)\b)))/;
// Cụm mở đầu trước tên: "ship cho", "giao giúp em cho", "mình tên là"
export const LEAD_IN =
  /^(?:(?:ship|giao|gui|chuyen|nhan)\s+(?:hang\s+)?(?:(?:giup|gium|ho)\s+)?(?:(?:em|minh|chi|anh|toi)\s+)?(?:cho|toi|den)\s+|(?:(?:em|minh|chi|anh|toi|khach)\s+)?ten\s+(?:la\s+)?|(?:em|minh|chi|anh|toi)\s+la\s+|cho\s+)+/;
// Dòng đặt hàng: "đặt 2 cây vanilla", "2 hũ Moon Morning" (không phải đường Cây Trâm, Cây Keo…)
export const ORDER_LINE = /\b(?:dat|mua|lay|order|chot)\b.*\b(?:cay|nen|hu|ly|hop|set|mau|mui)\b|\b\d+\s*(?:cay(?!\s+(?:tram|keo|diep|go|xoai|da|sung|queo|thi)\b)|nen|hu|hop|set)\b|\bso luong\b/;
// Lời dặn giao hàng / gói quà
export const REQUEST =
  /\bgio hanh chinh\b|\b\d{1,2}\s*(?:h\d{0,2}|gio)\b|\b(?:goi|alo|nhan tin|bao)\b.*\btruoc\b|\btruoc khi (?:giao|ship|den|toi)\b|\b(?:giao|ship|nhan)\s+(?:truoc|sau|ngay|gap|som|buoi|sang|trua|chieu|hoa toc)\b|\b(?:buoi|sang|trua|chieu|toi) (?:nay|mai)\b|\bgoi (?:qua|giup|dien)\b|\b(?:qua tang|thiep|che ten|hoa toc|cuoi tuan)\b|\bkhong (?:goi|kiem|cho|ghi|de)\b/;
export const THANKS = /\b(?:cam on|thank|thanks|tks)\b|^(?:cho|de)\s+(?:em|minh|chi|anh|toi)\s+hoi$/;
// Đoạn chỉ gồm lời đệm ("nha shop", "giúp chị với ạ") không có thông tin gì → bỏ hẳn.
// So chữ có dấu: bỏ dấu thì "hộ", "chị", "mình" trùng "Hồ Chí Minh" và tên Chi, Minh
const FILLER = new Set(
  "nha nhé nhe nhen nghen ạ a ah à shop em ơi oi giúp giup giùm dùm hộ cho chị với voi anh mình tôi bạn dạ da vâng ok oke nhưng và thì là gửi gui giao ship về đến tới hàng đặt hoặc hay ở tại nhận nhà số của".split(
    " ",
  ),
);
export const isFiller = (s: string) => (s.toLowerCase().match(/[\p{L}\d]+/gu) ?? []).every((w) => FILLER.has(w));
// Hết câu ("77 Hùng Vương. Phường Thuận Hóa"), không phải viết tắt ("TP. Huế", "P. 2")
export const SENTENCE = /(?<=\p{L}{3}|\sạ)\.\s+(?=\p{Lu})|\.{2,}|…/gu;
// "gửi về 12 Lê Lợi, TP.HCM cho Lê Long An": tên sau "cho" là đoạn riêng, không thì "Long An" bị đọc thành tỉnh ("ship cho …" giữ nguyên)
export const FOR_NAME = /(?<!(?:[Ss]hip|[Gg]iao|[Gg]ửi|[Gg]ui|[Cc]huyển|[Nn]hận|giúp|giup|giùm|hộ|hàng|em|mình|chị|anh|tôi))\s+cho\s+(?=(?:(?:anh|chị|em|bạn|cô|chú)\s+)?\p{Lu})/gu;
// Lời đệm cuối câu, chữ thường; "em" chỉ là lời đệm khi đi sau từ khác ("nha em") — "Lê Hoàng Em" là tên
export const PARTICLE = /(?:\s+(?:nha|nhé|nhe|ạ|nhen|nghen|shop|ơi|giúp|với)(?:\s+(?:em|anh|chị|mình))*)+[\s.…!]*$/u;

// So có dấu, chữ thường (trừ chữ đầu đoạn): "Hợp", "Quân" vẫn là tên
const NOT_NAME = /(?<!\p{L})(?:nến|nen|cây|hộp|gửi|quà|thiệp|không|giúp|shop|gọi|nhé|sđt|sdt|chuyển khoản|cọc|gần|đối diện)(?!\p{L})/u;
export const looksName = (s: string) => /^\p{L}[\p{L}\s.']*$/u.test(s) && s.split(" ").length <= 6 && s.length <= 50 && !NOT_NAME.test(s[0].toLowerCase() + s.slice(1)) && !isFiller(s);

// Nhãn nằm giữa dòng ("… 2 cây, tên Lan, sđt 0900…, địa chỉ 25 Nguyễn Huệ"): có dấu hai chấm thì sau khoảng trắng / dấu ngăn đều nhận;
// không có dấu hai chấm thì chỉ nhận ở đầu dòng hoặc sau dấu ngăn; SĐT có số điện thoại đi liền, "địa chỉ" có số nhà đi liền thì sau khoảng trắng cũng nhận
const LABEL_WORD =
  "(?:ho va ten|ho ten|ten khach hang|ten khach|ten nguoi nhan|ten|nguoi nhan|nguoi dat|nguoi mua|nguoi gui|khach hang|so dien thoai|so dt|sdt|dien thoai|dt|phone|so zalo|zalo|e-?mail|dia chi giao hang|dia chi nhan hang|dia chi giao|dia chi nhan|dia chi|d/c|dc|ghi chu|luu y)";
const LABEL_MARKS = [
  new RegExp(`(?:^|[\\s,.;|/–-])(${LABEL_WORD})\\s*[:：]\\s*`, "g"),
  /(?:^|[,;|]\s*|\.\s+|\s[-–]\s*)(?:(?:em|minh|chi|anh|toi)\s+(?=ten\s))?((?:ho va ten|ho ten|ten khach hang|ten khach|ten nguoi nhan|ten(?! lua)|nguoi nhan|nguoi dat|so dien thoai|e-?mail|dia chi giao hang|dia chi nhan hang|dia chi giao|dia chi nhan|dia chi)(?=\s)|(?:d\/c|dc)(?=\s*\d))\s*(?:(?:(?:em|minh|chi|anh|toi|khach)\s+)?la\s+)?/g,
  // "sdt em 090…", "số mình là 090…", "Quỳnh Như số 090…"
  /(?:^|[\s,;|/])(so dien thoai|sdt|so dt|dien thoai|dt|phone|so zalo|zalo|so)\s*(?:(?:cua|em|minh|chi|anh|toi|la)\s+)*(?=\s*\(?(?:\+?84|0\d))/g,
  // "Dạ em tên Hồng Ánh ạ": có xưng hô đứng trước thì "tên" nằm giữa câu cũng nhận
  /(?:^|\s)(?:em|minh|chi|anh|toi)\s+(ten)\s+(?:la\s+)?/g,
  /\s(dia chi)\s+(?=(?:so\s+)?\d)/g,
];

export const clean = (s: string) => s.replace(/^[\s,.;:/…–-]+|[\s,;:/…–-]+$|(?<=[^\s.]{3})\.+$/g, "").replace(/\s+/g, " ");

// Tách một dòng thành các đoạn, mỗi đoạn bắt đầu ở một nhãn (đoạn đầu có thể không nhãn)
export function splitLabels(line: string): { label?: Field; text: string }[] {
  const f = flat(line);
  const marks = LABEL_MARKS.flatMap((re) => [...f.matchAll(re)])
    .map((m) => ({ at: m.index + m[0].indexOf(m[1]), end: m.index + m[0].length, field: LABELS.find(([, re]) => re.test(m[1]))?.[0] }))
    .sort((x, y) => x.at - y.at || y.end - x.end)
    // Nhãn lồng nhau ("số điện thoại" chứa "điện thoại") → giữ nhãn đứng trước, dài hơn
    .filter((m, i, list) => !list.slice(0, i).some((p) => m.at < p.end));
  if (!marks.length) {
    const m = f.match(/^([^:]{1,30}?)\s*:\s*(?=\S)/);
    const field = m && LABELS.find(([, re]) => re.test(m[1].replace(/[^a-z/\s-]/g, "").trim()))?.[0];
    return [field ? { label: field, text: clean(line.slice(m[0].length)) } : { text: line }];
  }
  const parts = marks.map((m, i) => ({ label: m.field, text: clean(line.slice(m.end, marks[i + 1]?.at)) }));
  return [{ text: line.slice(0, marks[0].at) }, ...parts].filter((p) => p.text.trim());
}
