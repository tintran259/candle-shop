// Danh sách mẫu thiệp: tên, dịp hợp, bìa + bên trong. Thêm mẫu: thêm id ở lib/greetings.ts + be/src/greetings/code.ts, vẽ Cover / Inside ở đây
import type { GreetingCard, TemplateId } from "@/lib/greetings";
import { EmbossCover, EmbossInside, KraftCover, KraftInside } from "./kraft-emboss";
import { LetterCover, LetterInside, PostcardCover, PostcardInside } from "./letter-postcard";
import { TetCover, TetInside, ValentineCover, ValentineInside } from "./seasonal";

type Part = (p: { card: GreetingCard }) => React.ReactNode;
// backdrop: màu nền quanh thiệp (màn hình rộng hơn thiệp); group: nhóm trong catalog chọn mẫu (template-catalog.tsx)
export type TemplateGroup = "everyday" | "holiday";
export type Template = { id: TemplateId; name: string; hint: string; group: TemplateGroup; backdrop: string; Cover: Part; Inside: Part };

export const TEMPLATES: Template[] = [
  { id: "thu-tay", name: "Thư tay", hint: "Sinh nhật, người thương", group: "everyday", backdrop: "#2a221d", Cover: LetterCover, Inside: LetterInside },
  { id: "buu-thiep", name: "Bưu thiếp", hint: "Kỷ niệm, bạn bè", group: "everyday", backdrop: "#2a2622", Cover: PostcardCover, Inside: PostcardInside },
  { id: "kraft", name: "Nhãn kraft", hint: "Cảm ơn, đồng nghiệp", group: "everyday", backdrop: "#a8865f", Cover: KraftCover, Inside: KraftInside },
  { id: "in-noi", name: "In nổi", hint: "Trang trọng, đối tác", group: "everyday", backdrop: "#e4dfd5", Cover: EmbossCover, Inside: EmbossInside },
  { id: "valentine", name: "Valentine", hint: "14/2, ngày yêu", group: "holiday", backdrop: "#e9e1d7", Cover: ValentineCover, Inside: ValentineInside },
  { id: "tet", name: "Tết", hint: "Tết Nguyên đán", group: "holiday", backdrop: "#3a0306", Cover: TetCover, Inside: TetInside },
];

export const templateOf = (id: string) => TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
