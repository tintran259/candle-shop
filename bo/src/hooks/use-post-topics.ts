import { useMemo } from "react";
import { api } from "@/lib/api";
import { createLocalStore, useLocalStore } from "@/lib/local-store";
import { DEFAULT_TOPICS, isDefaultTopic, slugify, type PostTopic } from "@/lib/posts/types";
import { fold } from "@/lib/search";

// Chủ đề bài Cẩm nang: 3 chủ đề có sẵn + chủ đề thêm ở BO — /api/admin/post-topics (docs/api.md#cẩm-nang)
const store = createLocalStore<PostTopic[]>("bo-post-topics-v1", DEFAULT_TOPICS, undefined, () => api<PostTopic[]>("GET", "/admin/post-topics"));

// Tên trùng (không phân biệt hoa / thường / dấu) hoặc trùng mã: trả lỗi để hiện ngay, không gửi BE
export const topicError = (name: string, list: PostTopic[]) => {
  const n = name.trim().replace(/\s+/g, " ");
  if (!n) return "Nhập tên chủ đề.";
  if (!slugify(n)) return "Tên chủ đề cần có chữ hoặc số.";
  if (list.some((t) => fold(t.name) === fold(n) || t.slug === slugify(n) || t.id === slugify(n))) return `Chủ đề "${n}" đã có.`;
  return null;
};

// Thêm ngay trên giao diện (id = tên bỏ dấu, như BE), gửi BE ở nền; trả id để chọn luôn cho bài đang viết
const add = (name: string) => {
  const n = name.trim().replace(/\s+/g, " ");
  const id = slugify(n).slice(0, 60).replace(/-+$/, "");
  const topic: PostTopic = { id, name: n, slug: id };
  store.sync([...store.get(), topic], async () => {
    const saved = await api<PostTopic>("POST", "/admin/post-topics", { name: n });
    return (list: PostTopic[]) => list.map((t) => (t.id === id ? saved : t));
  });
  return id;
};

// Xóa chủ đề đã thêm (trang gọi chỉ khi không còn bài nào dùng — BE kiểm tra lại, đang có bài thì từ chối và BO tải lại)
const remove = (id: string) => {
  if (isDefaultTopic(id)) return;
  store.sync(
    store.get().filter((t) => t.id !== id),
    () => api("DELETE", `/admin/post-topics/${encodeURIComponent(id)}`),
  );
};

export function usePostTopics() {
  const { data: topics, loading } = useLocalStore(store);
  return useMemo(() => ({ topics, loading, byId: new Map(topics.map((t) => [t.id, t])), add, remove }), [topics, loading]);
}
