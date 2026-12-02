import { useMemo } from "react";
import { api } from "@/lib/api";
import { uploadImages } from "@/lib/craft/image";
import { createLocalStore, upsert, useLocalStore } from "@/lib/local-store";
import type { Post } from "@/lib/posts/types";

// Cẩm nang (blog): /api/admin/posts (docs/api.md#cẩm-nang). Lưu: tải ảnh bìa mới lên Cloudinary (thư mục blog) rồi gửi bài
const store = createLocalStore<Post[]>("bo-posts-v1", [], undefined, () => api<Post[]>("GET", "/admin/posts"));

// Ghim một bài thì bỏ ghim bài khác (như BE)
const unpinOthers = (post: Post) => (list: Post[]) => (post.pinned ? list.map((x) => (x.id !== post.id && x.pinned ? { ...x, pinned: false } : x)) : list);

const save = async (post: Post) => {
  const [cover] = post.cover ? await uploadImages([post.cover], "blog", `Cẩm nang ${post.title} bìa`) : [undefined];
  const now = new Date().toISOString();
  const next: Post = { ...post, cover, updatedAt: now, publishedAt: post.published ? (post.publishedAt ?? now) : post.publishedAt };
  const exists = store.get().some((x) => x.id === post.id);
  store.sync(unpinOthers(next)(upsert(next, true)(store.get())), async () => {
    const saved = await api<Post>(exists ? "PUT" : "POST", exists ? `/admin/posts/${post.id}` : "/admin/posts", next);
    return (list: Post[]) => unpinOthers(saved)(upsert(saved, true)(list));
  });
  return next;
};

const remove = (id: string) =>
  store.sync(
    store.get().filter((x) => x.id !== id),
    () => api("DELETE", `/admin/posts/${id}`),
  );

export function usePosts() {
  const { data: posts, loading } = useLocalStore(store);
  return useMemo(() => ({ posts, loading, byId: new Map(posts.map((p) => [p.id, p])), save, remove }), [posts, loading]);
}
