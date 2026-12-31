import { useMemo } from "react";
import { api } from "@/lib/api";
import { REMOTE } from "@/lib/data-mode";
import { createLocalStore, upsert, useLocalStore } from "@/lib/local-store";
import { localCode, mockGreetings, normalizeCode, type Greeting, type GreetingInput, type GreetingPatch } from "@/lib/greetings/types";

// Thiệp lời chúc: /api/admin/greetings (docs/api.md#thiệp-lời-chúc). Lưu thì chờ BE nhận (BE tải ảnh lên, tạo mã, tìm đơn theo mã) rồi lấy bản BE trả
const store = createLocalStore<Greeting[]>("bo-greetings-v1", REMOTE ? [] : mockGreetings, undefined, () => api<Greeting[]>("GET", "/admin/greetings"));

const now = () => new Date().toISOString();

// Shop tạo hộ: thiệp mở ngay; orderCode có thì gắn luôn
const create = (input: GreetingInput & { orderCode?: string }) => {
  const local: Greeting = {
    ...input,
    id: crypto.randomUUID(),
    code: localCode(),
    status: "active",
    source: "shop",
    orderId: input.orderCode || null,
    orderCode: input.orderCode || null,
    views: 0,
    createdAt: now(),
    updatedAt: now(),
  };
  return store.commit(upsert(local, true), async () => upsert(await api<Greeting>("POST", "/admin/greetings", input), true));
};

// Gắn đơn cho thiệp nháp thì thiệp mở (như BE)
const apply = (g: Greeting, patch: GreetingPatch): Greeting => {
  const { orderCode, ...rest } = patch;
  const link = orderCode === undefined ? {} : { orderId: orderCode || null, orderCode: orderCode || null };
  const status = patch.status ?? (orderCode && g.status === "draft" ? "active" : g.status);
  return { ...g, ...rest, ...link, status, updatedAt: now() };
};

const update = (id: string, patch: GreetingPatch) =>
  store.commit(
    (list) => list.map((g) => (g.id === id ? apply(g, patch) : g)),
    async () => upsert(await api<Greeting>("PATCH", `/admin/greetings/${id}`, patch)),
  );

const remove = (id: string) =>
  store.commit(
    (list) => list.filter((g) => g.id !== id),
    () => api("DELETE", `/admin/greetings/${id}`),
  );

// Tìm thiệp theo mã khách gửi; chưa có trong kho (khách vừa tạo sau khi mở BO) thì tải lại một lần
const findByCode = async (raw: string) => {
  const code = normalizeCode(raw);
  const hit = () => store.get().find((g) => g.code === code);
  if (!hit()) await store.reload();
  return hit();
};

export function useGreetings() {
  const { data: greetings, loading } = useLocalStore(store);
  return useMemo(() => ({ greetings, loading, create, update, remove, findByCode }), [greetings, loading]);
}
