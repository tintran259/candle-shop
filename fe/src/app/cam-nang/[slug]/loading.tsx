// Màn chờ trang bài Cẩm nang: đường dẫn, tiêu đề giữa, ảnh bìa, mục lục + các đoạn văn — components/loading/page-loading.tsx
import { Bone, PageBones } from "@/components/loading/page-loading";

export default function Loading() {
  return (
    <PageBones>
      <Bone className="h-3 w-56" />
      <div className="mx-auto mt-10 flex max-w-[760px] flex-col items-center">
        <Bone className="h-3 w-48" />
        <Bone className="mt-5 h-12 w-full" />
        <Bone className="mt-2 h-12 w-2/3" />
        <Bone className="mt-6 h-3 w-4/5" />
      </div>
      <Bone className="mx-auto mt-12 aspect-[16/9] w-full max-w-[1100px]" />
      <div className="mx-auto mt-14 grid max-w-[1100px] gap-10 lg:grid-cols-[220px_1fr] lg:gap-14">
        <div className="space-y-3 max-lg:hidden">
          {[0, 1, 2, 3].map((i) => (
            <Bone key={i} className="h-3 w-full" />
          ))}
        </div>
        <div className="max-w-[720px] space-y-3">
          {["w-full", "w-full", "w-11/12", "w-full", "w-3/4", "w-full", "w-full", "w-2/3"].map((w, i) => (
            <Bone key={i} className={`h-3.5 ${w}`} />
          ))}
        </div>
      </div>
    </PageBones>
  );
}
