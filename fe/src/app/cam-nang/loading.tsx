// Màn chờ trang Cẩm nang: đầu trang, hàng chủ đề, bài nổi bật, lưới 3 bài — components/loading/page-loading.tsx
import { Bone, HeadBones, PageBones } from "@/components/loading/page-loading";

export default function Loading() {
  return (
    <PageBones>
      <HeadBones />
      <div className="mt-12 flex gap-2 overflow-hidden">
        {["w-16", "w-32", "w-32", "w-24", "w-28"].map((w, i) => (
          <Bone key={i} className={`h-9 shrink-0 ${w}`} />
        ))}
      </div>
      <div className="mt-12 grid gap-6 md:grid-cols-[1.25fr_1fr] md:items-center md:gap-12">
        <Bone className="aspect-[16/10] w-full" />
        <div>
          <Bone className="h-3 w-40" />
          <Bone className="mt-4 h-10 w-full" />
          <Bone className="mt-2 h-10 w-2/3" />
          <Bone className="mt-5 h-3 w-full" />
          <Bone className="mt-2 h-3 w-4/5" />
        </div>
      </div>
      <div className="mt-16 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i}>
            <Bone className="aspect-[4/3] w-full" />
            <Bone className="mt-5 h-3 w-1/3" />
            <Bone className="mt-3 h-6 w-4/5" />
            <Bone className="mt-3 h-3 w-full" />
          </div>
        ))}
      </div>
    </PageBones>
  );
}
