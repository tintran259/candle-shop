// Chuẩn hóa chữ địa chỉ để so (docs/pages/address.md#tự-nhận-địa-chỉ): bỏ dấu, chữ thường, mở rộng viết tắt (P. / Q. / TP / F1 / HCM…), tách đoạn theo dấu phẩy

export const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase();

// Chỉ giữ chữ + số, một dấu cách; số bỏ 0 đứng đầu ("Phường 01" = "phuong 1")
export const words = (s: string) =>
  fold(s)
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b0+(\d)/g, "$1")
    .trim();

const ABBR: [RegExp, string][] = [
  [/\b(?:tp\.?\s*)?h\.?\s*c\.?\s*m\b/g, " ho chi minh "],
  [/\btp\.?\s*(?=[a-z])/g, " thanh pho "],
  [/\b(?:p|f|ph|phuong)\.?\s*(\d{1,2})\b/g, " phuong $1 "],
  [/\b(?:q|quan)\.?\s*(\d{1,2})\b/g, " quan $1 "],
  [/\btx\.?\s+/g, " thi xa "],
  [/\btt\.?\s+/g, " thi tran "],
  [/\bp\.\s*/g, " phuong "],
  [/\bq\.\s*/g, " quan "],
  [/\bh\.\s*/g, " huyen "],
  [/\bx\.\s*/g, " xa "],
];

const expand = (s: string) => ABBR.reduce((acc, [re, to]) => acc.replace(re, to), fold(s));

// Đoạn (theo dấu phẩy, chấm phẩy, xuống dòng, " - ") đã chuẩn hóa + chuỗi nối có dấu cách hai đầu để tìm theo từ
export type Prepared = { segments: string[]; starts: number[]; joined: string };

export function prepare(text: string): Prepared {
  const segments = expand(text)
    .split(/[,;\n|]|\s[-–]\s/)
    .map(words)
    .filter(Boolean);
  const starts: number[] = [];
  let joined = " ";
  for (const s of segments) {
    starts.push(joined.length);
    joined += `${s} , `;
  }
  return { segments, starts, joined };
}

// Đoạn chữ gốc (giữ dấu) theo dấu phẩy — dùng khi bỏ tên phường / tỉnh cũ khỏi ô địa chỉ
export const splitParts = (text: string) => text.split(/\s*[,;]\s*/).filter((p) => p.trim());
