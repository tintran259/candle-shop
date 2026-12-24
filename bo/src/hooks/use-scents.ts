import { useMemo } from "react";
import { api } from "@/lib/api";
import { uploadImages } from "@/lib/image";
import { REMOTE } from "@/lib/data-mode";
import { createLocalStore, upsert, useLocalStore } from "@/lib/local-store";
import { mockScents, scentSlug, type Scent } from "@/lib/scents/types";

// Mùi hương cho trang web /mui-huong: /api/admin/scents (docs/api.md#mùi-hương)
const store = createLocalStore<Scent[]>("bo-scents-v1", REMOTE ? [] : mockScents, undefined, () => api<Scent[]>("GET", "/admin/scents"));

const sorted = (list: Scent[]) => [...list].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "vi"));

// Ảnh mới chọn tải lên Cloudinary trước (lỗi thì ném ra, drawer giữ nguyên). Trùng đường dẫn / tinh dầu đã xóa: BE từ chối, drawer giữ nguyên
const save = async (scent: Scent) => {
  const [image] = scent.image ? await uploadImages([scent.image], "site", `Mùi hương ${scent.name}`) : [undefined];
  const next: Scent = { ...scent, image, slug: scentSlug(scent), updatedAt: new Date().toISOString() };
  const exists = store.get().some((x) => x.id === scent.id);
  await store.commit(
    (list) => sorted(upsert(next, true)(list)),
    async () => {
      const saved = await api<Scent>(exists ? "PUT" : "POST", exists ? `/admin/scents/${scent.id}` : "/admin/scents", next);
      return (list: Scent[]) => sorted(upsert(saved, true)(list));
    },
  );
  return next;
};

const remove = (id: string) =>
  store.commit(
    (list) => list.filter((x) => x.id !== id),
    () => api("DELETE", `/admin/scents/${id}`),
  );

export function useScents() {
  const { data: scents, loading } = useLocalStore(store);
  return useMemo(() => ({ scents, loading, save, remove }), [scents, loading]);
}
