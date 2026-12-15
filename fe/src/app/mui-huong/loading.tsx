// Màn chờ trang Mùi hương: đầu trang, hàng nhóm hương, lưới thẻ 4:5 — components/loading/page-loading.tsx
import { Bone, HeadBones, PageBones } from "@/components/loading/page-loading";

export default function Loading() {
  return (
    <PageBones>
      <HeadBones />
      <div className="mt-12 flex gap-2 overflow-hidden">
        {["w-16", "w-28", "w-24", "w-28", "w-24"].map((w, i) => (
          <Bone key={i} className={`h-9 shrink-0 ${w}`} />
        ))}
      </div>
      <div className="mt-12 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i}>
            <Bone className="aspect-[4/5] w-full" />
            <Bone className="mt-5 h-3 w-1/4" />
            <Bone className="mt-3 h-7 w-3/4" />
            <Bone className="mt-3 h-3 w-full" />
          </div>
        ))}
      </div>
    </PageBones>
  );
}
