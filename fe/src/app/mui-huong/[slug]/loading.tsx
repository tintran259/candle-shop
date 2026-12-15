// Màn chờ trang một mùi hương: ảnh 4:5 trái, chữ phải — components/loading/page-loading.tsx
import { Bone, PageBones } from "@/components/loading/page-loading";

export default function Loading() {
  return (
    <PageBones>
      <Bone className="h-3 w-56" />
      <div className="mt-8 grid gap-10 md:grid-cols-[1fr_1.1fr] md:gap-14">
        <Bone className="aspect-[4/5] w-full" />
        <div>
          <Bone className="h-3 w-24" />
          <Bone className="mt-4 h-14 w-3/4" />
          <Bone className="mt-5 h-4 w-full" />
          <Bone className="mt-2 h-4 w-5/6" />
          <Bone className="mt-10 h-24 w-full" />
        </div>
      </div>
    </PageBones>
  );
}
