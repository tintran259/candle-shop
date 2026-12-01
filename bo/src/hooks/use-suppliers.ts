import { useMemo } from "react";
import { api } from "@/lib/api";
import { REMOTE } from "@/lib/data-mode";
import { createLocalStore, upsert, useLocalStore } from "@/lib/local-store";
import { mockSuppliers, type Supplier } from "@/lib/suppliers/types";

// Nguồn sỉ nguyên liệu: /api/admin/suppliers (docs/api.md#nguồn-sỉ)
const store = createLocalStore<Supplier[]>("bo-suppliers-v1", REMOTE ? [] : mockSuppliers, undefined, () => api<Supplier[]>("GET", "/admin/suppliers"));

const save = (supplier: Supplier) => {
  const exists = store.get().some((x) => x.id === supplier.id);
  return store.sync(upsert(supplier, true)(store.get()), async () =>
    upsert(await api<Supplier>(exists ? "PUT" : "POST", exists ? `/admin/suppliers/${supplier.id}` : "/admin/suppliers", supplier), true),
  );
};

const remove = (id: string) =>
  store.sync(
    store.get().filter((x) => x.id !== id),
    () => api("DELETE", `/admin/suppliers/${id}`),
  );

export function useSuppliers() {
  const { data: suppliers, loading } = useLocalStore(store);
  return useMemo(() => ({ suppliers, loading, save, remove }), [suppliers, loading]);
}
