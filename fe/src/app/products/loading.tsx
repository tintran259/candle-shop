// Màn chờ trang Sản phẩm: đầu trang, hàng lọc, lưới 8 thẻ — components/loading/page-loading.tsx
import { Bone, HeadBones, PageBones } from "@/components/loading/page-loading";

export default function Loading() {
  return (
    <PageBones>
      <HeadBones />
      <div className="mt-12 flex gap-2 overflow-hidden">
        {["w-20", "w-28", "w-24", "w-32", "w-20"].map((w, i) => (
          <Bone key={i} className={`h-9 shrink-0 ${w}`} />
        ))}
      </div>
      <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-4 md:gap-x-6">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i}>
            <Bone className="aspect-square w-full" />
            <Bone className="mt-5 h-3 w-1/3" />
            <Bone className="mt-3 h-6 w-3/4" />
            <Bone className="mt-3 h-3 w-1/2" />
          </div>
        ))}
      </div>
    </PageBones>
  );
}
