import { useMemo } from "react";
import { api } from "@/lib/api";
import { uploadImages } from "@/lib/image";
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
  let result = next;
  await store.commit(
    (list) => unpinOthers(next)(upsert(next, true)(list)),
    async () => {
      const saved = await api<Post>(exists ? "PUT" : "POST", exists ? `/admin/posts/${post.id}` : "/admin/posts", next);
      result = saved;
      return (list: Post[]) => unpinOthers(saved)(upsert(saved, true)(list));
    },
  );
  return result;
};

const remove = (id: string) =>
  store.commit(
    (list) => list.filter((x) => x.id !== id),
    () => api("DELETE", `/admin/posts/${id}`),
  );

export function usePosts() {
  const { data: posts, loading } = useLocalStore(store);
  return useMemo(() => ({ posts, loading, byId: new Map(posts.map((p) => [p.id, p])), save, remove }), [posts, loading]);
}
