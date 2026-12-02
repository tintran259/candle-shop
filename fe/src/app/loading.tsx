// Màn chờ chung (trang chủ và trang chưa có màn chờ riêng): khối ảnh lớn + 3 thẻ — components/loading/page-loading.tsx
import { Bone, LoadingShell } from "@/components/loading/page-loading";
import { Container } from "@/components/ui/primitives";

export default function Loading() {
  return (
    <LoadingShell>
      <Bone className="h-[max(560px,min(90svh,860px))] w-full" />
      <Container className="py-20">
        <div className="grid gap-8 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i}>
              <Bone className="aspect-square w-full" />
              <Bone className="mt-5 h-6 w-2/3" />
              <Bone className="mt-3 h-3 w-1/3" />
            </div>
          ))}
        </div>
      </Container>
    </LoadingShell>
  );
}
