import { Col, Flex, Form, Input, Row, Switch } from "antd";
import { FormSection } from "@/components/form/form-section";
import { BlockFields } from "@/components/site-theme/block-fields";
import { EffectFields } from "@/components/site-theme/effect-fields";
import { CollectionFields } from "@/components/site-theme/collection-fields";
import { SingleImage } from "@/components/site-theme/single-image";
import { CARE_STEPS, type BlocksTheme, type CareStep } from "@/lib/site-theme/blocks";
import { LIMITS, webAssets, webDefaults, type BaseTheme, type HeroTheme } from "@/lib/site-theme/types";

type Values = {
  announcementOn?: boolean;
  announcement?: string;
  logoLight?: string;
  logoDark?: string;
  title?: string;
  text?: string;
  cta?: string;
  cTitle?: string;
  cHeading?: string;
  cNote?: string;
  cEyebrow?: string;
  productIds?: string[];
} & BlocksTheme;

// Bước điền lẻ (vd chỉ bước 2) để lại chỗ trống trong mảng → lưu thành null, BE từ chối: luôn đủ 3 bước, bước trống là {}; cả 3 trống thì bỏ
const careSteps = (steps?: CareStep[]) =>
  steps?.some((s) => s?.title || s?.text)
    ? Array.from({ length: CARE_STEPS }, (_, i) => ({ ...(steps[i]?.title && { title: steps[i].title }), ...(steps[i]?.text && { text: steps[i].text }) }))
    : undefined;

const toValues = (p: BaseTheme): Values => ({
  announcementOn: p.announcementOn ?? true,
  announcement: p.announcement,
  logoLight: p.logo?.light,
  logoDark: p.logo?.dark,
  title: p.hero?.title,
  text: p.hero?.text,
  cta: p.hero?.cta,
  cTitle: p.collection?.title,
  cHeading: p.collection?.heading,
  cNote: p.collection?.note,
  cEyebrow: p.collection?.eyebrow,
  productIds: p.collection?.productIds ?? [],
  // Các khối trang chủ: tên trường lồng, giữ nguyên dạng
  story: p.story,
  care: p.care,
  contact: p.contact,
  footer: p.footer,
  effect: p.effect,
});
// hero: dữ liệu hero đã lưu — trường cũ không còn ô nhập (ảnh, video…) giữ nguyên
const fromValues = (v: Values, isBase: boolean, hero: HeroTheme | undefined): BaseTheme => ({
  ...(isBase && { announcementOn: v.announcementOn }),
  announcement: v.announcement || undefined,
  logo: { light: v.logoLight || undefined, dark: v.logoDark || undefined },
  hero: {
    ...hero,
    title: v.title?.trim() || undefined,
    text: v.text || undefined,
    cta: v.cta || undefined,
  },
  collection: {
    title: v.cTitle || undefined,
    heading: v.cHeading || undefined,
    note: v.cNote || undefined,
    eyebrow: v.cEyebrow || undefined,
    productIds: v.productIds?.length ? v.productIds : undefined,
  },
  story: v.story,
  care: v.care && { ...v.care, steps: careSteps(v.care.steps) },
  contact: v.contact,
  footer: v.footer,
  effect: v.effect,
});

type Props = {
  part: BaseTheme;
  // Đang sửa Mặc định (true) hay một concept (false — trường trống lấy của mặc định)
  isBase: boolean;
  // Giá trị dùng khi để trống: của mặc định (concept) hoặc nội dung có sẵn của web
  fallback: BaseTheme;
  onChange: (part: BaseTheme) => void;
};

// Form một bộ giao diện. Ô ảnh trống: Mặc định hiện ảnh / logo gốc của web, giao diện khác để trống (lấy của Mặc định). Trang mount lại theo key (Mặc định / từng concept) nên form luôn bắt đầu từ dữ liệu đúng
export function ThemeForm({ part, isBase, fallback, onChange }: Props) {
  const [form] = Form.useForm<Values>();
  const hint = (own: string | undefined, web: string) => own || web;
  const inherit = isBase ? "Để trống = nội dung có sẵn của web" : "Để trống = dùng của Mặc định";
  // Cảnh báo logo khó thấy trên nền của nó (vd logo màu kem đặt ở ô Logo tối — đã gặp với giao diện Noel 2026)
  const logoReset = isBase ? " Hoặc bấm Bỏ ảnh để dùng logo có sẵn của web." : " Hoặc bấm Bỏ ảnh để dùng logo của Mặc định.";
  const titleRule = {
    validator: (_: unknown, v?: string) => {
      const lines = (v ?? "").split("\n");
      return lines.length > 2 || lines.some((l) => l.trim().length > LIMITS.titleLine) ? Promise.reject(new Error(`Tối đa 2 dòng, mỗi dòng ${LIMITS.titleLine} ký tự.`)) : Promise.resolve();
    },
  };

  return (
    <Form form={form} layout="vertical" initialValues={toValues(part)} onValuesChange={(_, all) => onChange(fromValues(all, isBase, part.hero))}>
      <Flex vertical gap={16}>
        <FormSection title="Thanh thông báo" description="Dải chữ nhỏ trên cùng mọi trang.">
          {isBase && (
            <Form.Item name="announcementOn" label="Hiện thanh thông báo" valuePropName="checked">
              <Switch aria-label="Hiện thanh thông báo" />
            </Form.Item>
          )}
          <Form.Item name="announcement" label="Nội dung" extra={inherit} style={{ marginBottom: 0 }}>
            <Input maxLength={LIMITS.announcement} showCount placeholder={hint(fallback.announcement, webDefaults.announcement)} aria-label="Nội dung thanh thông báo" />
          </Form.Item>
        </FormSection>

        <FormSection title="Logo" description="PNG / SVG nền trong suốt, ngang từ 400px. Để trống = logo hiện tại.">
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="logoLight" label="Logo sáng (trên ảnh hero tối)">
                <SingleImage
                  label="Logo sáng"
                  maxSide={1200}
                  minWidth={400}
                  backdrop="dark"
                  height={90}
                  emptyText={isBase ? "Logo có sẵn của web" : "Dùng logo của Mặc định"}
                  fallback={isBase ? { src: webAssets.logo, tint: "#f5f2e9" } : undefined}
                  contrastWarning={`Logo này tối màu, trên ảnh hero tối sẽ khó thấy. Chọn bản logo màu sáng (trắng, kem).${logoReset}`}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="logoDark" label="Logo tối (trên nền kem)">
                <SingleImage
                  label="Logo tối"
                  maxSide={1200}
                  minWidth={400}
                  backdrop="light"
                  height={90}
                  emptyText={isBase ? "Logo có sẵn của web" : "Dùng logo của Mặc định"}
                  fallback={isBase ? { src: webAssets.logo, tint: "#876042" } : undefined}
                  contrastWarning={`Logo này sáng màu, trên nền kem gần như không thấy (trang Sản phẩm, Cẩm nang, chân trang, menu điện thoại). Chọn bản logo màu tối (nâu, đen).${logoReset}`}
                />
              </Form.Item>
            </Col>
          </Row>
        </FormSection>

        <FormSection title="Hero" description="Ly nến thạch cao trên lụa đỏ bằm ở đầu trang chủ, khách rê chuột / chạm vào bấc thì nến cháy. Đổi được chữ; ảnh ly nến cố định theo thiết kế web.">
          <Form.Item name="title" label="Tiêu đề (tối đa 2 dòng)" extra={`${inherit}. Nằm đè lên ly nến — nên dưới 26 ký tự, dài hơn thì chữ tự nhỏ lại.`} rules={[titleRule]}>
            <Input.TextArea autoSize={{ minRows: 2, maxRows: 2 }} placeholder={hint(fallback.hero?.title, webDefaults.title)} />
          </Form.Item>
          <Form.Item name="text" label="Đoạn giới thiệu" extra={inherit}>
            <Input.TextArea autoSize={{ minRows: 2, maxRows: 4 }} maxLength={LIMITS.text} showCount placeholder={hint(fallback.hero?.text, webDefaults.text)} />
          </Form.Item>
          <Form.Item name="cta" label="Chữ trên nút" extra={`${inherit}. Nút dẫn tới khối Xưởng nến.`} style={{ marginBottom: 0 }}>
            <Input maxLength={LIMITS.cta} showCount placeholder={hint(fallback.hero?.cta, webDefaults.cta)} />
          </Form.Item>
        </FormSection>

        <EffectFields isBase={isBase} fallback={fallback.effect} />

        <CollectionFields isBase={isBase} fallback={fallback.collection} />

        <BlockFields isBase={isBase} fallback={fallback} />
      </Flex>
    </Form>
  );
}
