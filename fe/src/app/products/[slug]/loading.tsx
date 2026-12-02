// Màn chờ trang chi tiết mẫu nến: đường dẫn, ảnh lớn trái, tên / giá / mô tả / thông số / nút phải — components/loading/page-loading.tsx
import { Bone, PageBones } from "@/components/loading/page-loading";

export default function Loading() {
  return (
    <PageBones>
      <Bone className="h-3 w-48" />
      <div className="mt-8 grid gap-10 md:grid-cols-[1.1fr_1fr] md:gap-14 xl:gap-20">
        <Bone className="aspect-square w-full" />
        <div>
          <Bone className="h-3 w-24" />
          <Bone className="mt-4 h-[clamp(40px,4.4vw,60px)] w-3/4" />
          <Bone className="mt-6 h-6 w-32" />
          <div className="mt-8 space-y-2.5">
            <Bone className="h-3 w-full" />
            <Bone className="h-3 w-full" />
            <Bone className="h-3 w-2/3" />
          </div>
          <div className="mt-8 space-y-4">
            {[0, 1, 2, 3].map((i) => (
              <Bone key={i} className="h-4 w-full" />
            ))}
          </div>
          <Bone className="mt-8 h-12 w-full" />
        </div>
      </div>
    </PageBones>
  );
}
