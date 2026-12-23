import { Card, Flex, Form, Input, Select, Switch, Typography } from "antd";
import { SingleImage } from "@/components/site-theme/single-image";
import { ASPECT } from "@/lib/crop";
import { useProducts } from "@/hooks/use-products";
import { fold } from "@/lib/search";
import { TopicSelect } from "@/components/posts/topic-select";
import { LIMITS, SITE_URL, slugify, type Post } from "@/lib/posts/types";

// Cột phải màn viết bài: chủ đề, ảnh bìa, ghim, mẫu nến gắn kèm; phần Google: đường dẫn, tiêu đề / mô tả SEO (đếm ký tự) + xem trước kết quả tìm kiếm
type Props = { post: Post; change: (p: Partial<Post>) => void; slugError?: string };

// Đếm ký tự: vượt mức khuyên dùng thì vàng (Google cắt bớt), vượt giới hạn thì BE từ chối
const Count = ({ n, ok, max }: { n: number; ok: number; max: number }) => (
  <Typography.Text type={n > max ? "danger" : n > ok ? "warning" : "secondary"} style={{ fontSize: 12 }}>
    {n}/{ok}
  </Typography.Text>
);

export function PostSide({ post, change, slugError }: Props) {
  const { products } = useProducts();
  const slug = post.slug || slugify(post.title);
  const seoTitle = post.seoTitle || post.title || "Tiêu đề bài";
  const seoDesc = post.seoDescription || post.excerpt || "Mô tả bài hiện ở đây — điền Mô tả SEO hoặc Đoạn mở đầu.";

  return (
    <Flex vertical gap={16}>
      <Card size="small" title="Cài đặt bài">
        <Form layout="vertical" component="div">
          <Form.Item label="Chủ đề" extra="Thêm chủ đề mới ở cuối danh sách thả xuống.">
            <TopicSelect value={post.topic} postId={post.id} onChange={(topic) => change({ topic })} />
          </Form.Item>
          <Form.Item label="Ảnh bìa" extra="Ảnh ngang từ 1200px (khoảng 16:9). Cũng là ảnh khi chia sẻ link lên Zalo / Facebook.">
            <SingleImage
              value={post.cover}
              onChange={(cover) => change({ cover })}
              aspects={[ASPECT.wide, ASPECT.free]}
              cropHint="ở đầu bài viết (thẻ bài trong danh sách cắt bớt hai bên)"
              label="Ảnh bìa"
              maxSide={2000}
              minWidth={1200}
              emptyText="Chưa có ảnh bìa"
            />
          </Form.Item>
          <Form.Item label="Ghim lên đầu trang Cẩm nang" extra="Bài nổi bật cỡ lớn. Ghim bài này thì bỏ ghim bài khác.">
            <Switch checked={post.pinned} onChange={(pinned) => change({ pinned })} aria-label="Ghim bài" />
          </Form.Item>
          <Form.Item label="Mẫu nến gắn kèm" extra={`Hiện cuối bài, tối đa ${LIMITS.products} mẫu. Mẫu đang ẩn web bỏ qua.`} style={{ marginBottom: 0 }}>
            <Select
              mode="multiple"
              value={post.productIds}
              onChange={(productIds: string[]) => change({ productIds: productIds.slice(0, LIMITS.products) })}
              options={products.map((p) => ({ value: p.id, label: p.status === "active" ? p.name : `${p.name} (đang ẩn)` }))}
              filterOption={(q, o) => fold(String(o?.label ?? "")).includes(fold(q))}
              placeholder="Chọn mẫu nến"
              aria-label="Mẫu nến gắn kèm"
            />
          </Form.Item>
        </Form>
      </Card>

      <Card size="small" title="Google">
        <Form layout="vertical" component="div">
          <Form.Item label="Đường dẫn" validateStatus={slugError ? "error" : undefined} help={slugError} extra={!slugError && "Trống = tự tạo từ tiêu đề. Đổi sau khi đăng thì link cũ không còn."}>
            <Input
              addonBefore="/cam-nang/"
              value={post.slug}
              placeholder={slugify(post.title) || "tu-tao-tu-tieu-de"}
              onChange={(e) => change({ slug: e.target.value })}
              onBlur={() => post.slug && change({ slug: slugify(post.slug) })}
              maxLength={LIMITS.slug}
              aria-label="Đường dẫn"
            />
          </Form.Item>
          <Form.Item
            label={
              <Flex justify="space-between" gap={8} style={{ width: "100%" }}>
                Tiêu đề SEO <Count n={post.seoTitle?.length ?? 0} ok={LIMITS.seoTitle} max={LIMITS.seoTitleMax} />
              </Flex>
            }
            extra="Trống = dùng tiêu đề bài. Nên có cụm khách hay tìm (vd “nến thơm”)."
          >
            <Input value={post.seoTitle} onChange={(e) => change({ seoTitle: e.target.value })} maxLength={LIMITS.seoTitleMax} placeholder={post.title} aria-label="Tiêu đề SEO" />
          </Form.Item>
          <Form.Item
            label={
              <Flex justify="space-between" gap={8} style={{ width: "100%" }}>
                Mô tả SEO <Count n={post.seoDescription?.length ?? 0} ok={LIMITS.seoDescription} max={LIMITS.seoDescriptionMax} />
              </Flex>
            }
            extra="Trống = dùng đoạn mở đầu."
          >
            <Input.TextArea
              value={post.seoDescription}
              onChange={(e) => change({ seoDescription: e.target.value })}
              maxLength={LIMITS.seoDescriptionMax}
              autoSize={{ minRows: 2, maxRows: 4 }}
              placeholder={post.excerpt}
              aria-label="Mô tả SEO"
            />
          </Form.Item>
        </Form>
        <div className="google-preview" aria-label="Xem trước trên Google">
          <div className="google-preview-url">{`${SITE_URL.replace(/^https?:\/\//, "")} › cam-nang › ${slug || "…"}`}</div>
          <div className="google-preview-title">{`${seoTitle} | 2510 Candle`}</div>
          <div className="google-preview-desc">{seoDesc}</div>
        </div>
      </Card>
    </Flex>
  );
}
