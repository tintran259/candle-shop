import { DeleteOutlined } from "@ant-design/icons";
import { Alert, App, Button, Descriptions, Drawer, Flex, Form, Grid, Input, Popconfirm, Typography } from "antd";
import dayjs from "dayjs";
import { useDeferredValue, useState } from "react";
import { FormSection, SwitchField } from "@/components/form/form-section";
import { ImageUpload } from "@/components/form/image-upload";
import { cleanBuild, fromFormValues, toFormValues, type ProductFormValues } from "@/components/products/product-form";
import { ProductPreview } from "@/components/products/product-preview";
import { ProductBuildFields } from "@/components/products/product-build";
import { BuildSummary } from "@/components/products/product-price";
import { ProductClassifySection, ProductPriceSection } from "@/components/products/product-sections";
import { RatingText } from "@/components/products/product-view";
import { useProductFormDraft } from "@/components/products/use-product-form-draft";
import { DrawerFormSkeleton } from "@/components/skeletons";
import { useCategories } from "@/hooks/use-categories";
import { useConcepts } from "@/hooks/use-concepts";
import { useCraftConfig } from "@/hooks/use-craft-config";
import { useInventory } from "@/hooks/use-inventory";
import type { ProductsApi } from "@/hooks/use-products";
import { slugify } from "@/lib/craft/groups";
import { formatNumber } from "@/lib/format";
import { toMap } from "@/lib/inventory/stock";
import { MAX_FILE_MB, MAX_IMAGES, uploadError, uploadImages } from "@/lib/craft/image";
import { buildCapacity, sizeFromCapacity } from "@/lib/products/build";
import type { Product } from "@/lib/products/types";

// prefill: giá trị điền sẵn khi tạo mới (từ nến hủy đơn); onCreated chạy sau khi tạo mới thành công
type Props = { open: boolean; product?: Product; prefill?: ProductFormValues; source?: string; api: ProductsApi; onCreated?: (product: Product) => void; onClose: () => void };

// Sản phẩm mới chưa có danh mục thì chọn sẵn danh mục đầu tiên đang hiện. Concept đã bị xóa thì bỏ khỏi lựa chọn (lưu lên BE sẽ bị từ chối)
const withCategory = (v: ProductFormValues, fallback: string | undefined, concepts: Set<string>) => ({
  ...v,
  categoryId: v.categoryId || fallback,
  conceptIds: (v.conceptIds ?? []).filter((id) => concepts.has(id)),
});

// Drawer thêm/sửa sản phẩm. Trang mount lại theo key nên form luôn bắt đầu từ dữ liệu mới.
export function ProductDrawer({ open, product, prefill, source, api, onCreated, onClose }: Props) {
  const { message, modal } = App.useApp();
  const screens = Grid.useBreakpoint();
  // Từ 1200px: hai cột, drawer rộng hơn
  const wide = !!screens.xl;
  // Nguyên liệu chọn theo các bước Thủ công (giống nến tự phối); công thức, cỡ trên web, loại sáp suy ra từ đó
  const { materials } = useInventory();
  const { config } = useCraftConfig();
  const { categories } = useCategories();
  const concepts = useConcepts();
  // Drawer trượt ra ngay với khung xương; form (nặng) mount ngay sau ở chế độ ưu tiên thấp để không chặn hiệu ứng
  const ready = useDeferredValue(true, false);
  const [form] = Form.useForm<ProductFormValues>();
  const [dirty, setDirty] = useState(false);
  // Thêm sản phẩm (không phải sửa / tạo từ nến hủy đơn): tự lưu nháp, mở lại điền tiếp
  const drafting = !product && !prefill;
  const draft = useProductFormDraft(form, drafting);
  // Đang tải ảnh mới lên kho ảnh khi bấm Lưu
  const [saving, setSaving] = useState(false);
  // Slug tự đi theo tên cho tới khi người dùng tự sửa slug (sản phẩm đã có thì giữ nguyên)
  const [slugLocked, setSlugLocked] = useState(() => !!product || (!!draft.restored?.values.slug && draft.restored.values.slug !== slugify(draft.restored.values.name ?? "")));

  const requestClose = () => {
    // Đang thêm sản phẩm: đóng là giữ nháp, không hỏi
    if (drafting) {
      draft.flush();
      return onClose();
    }
    if (!dirty) return onClose();
    modal.confirm({
      title: "Bỏ các thay đổi chưa lưu?",
      content: "Những gì bạn vừa sửa sẽ không được lưu lại.",
      okText: "Bỏ thay đổi",
      okButtonProps: { danger: true },
      cancelText: "Tiếp tục sửa",
      onOk: onClose,
    });
  };

  const finish = async (values: ProductFormValues) => {
    if (saving) return;
    let next = fromFormValues(values, product, config, toMap(materials));
    // Sản phẩm mới lấy slug làm id — trùng slug mà không chặn sẽ ghi đè sản phẩm cũ
    if (api.products.some((p) => p.id !== product?.id && (p.slug === next.slug || p.id === next.id))) {
      return form.setFields([{ name: "slug", errors: ["Slug đã được dùng cho sản phẩm khác."] }]);
    }
    setSaving(true);
    try {
      next = { ...next, images: await uploadImages(next.images, "products", next.name) };
    } catch (e) {
      return message.error(uploadError(e));
    } finally {
      setSaving(false);
    }
    if (!api.save(next)) return message.error("Bộ nhớ trình duyệt đã đầy — bớt ảnh rồi lưu lại.");
    if (drafting) draft.clear();
    message.success(product ? `Đã lưu ${next.name}` : `Đã thêm ${next.name}`);
    if (!product) onCreated?.(next);
    onClose();
  };

  const discardDraft = () =>
    modal.confirm({
      title: "Bỏ sản phẩm nháp?",
      content: "Những gì đã nhập sẽ bị xóa, không mở lại được.",
      okText: "Bỏ nháp",
      okButtonProps: { danger: true },
      cancelText: "Giữ lại",
      onOk: () => {
        draft.clear();
        onClose();
      },
    });

  // Tạo từ nến hủy đơn: điền sẵn cỡ gợi ý theo hũ trong công thức (vẫn đổi được). Thêm sản phẩm: điền tiếp nháp nếu có
  const initial = (): ProductFormValues =>
    prefill
      ? { ...prefill, size: prefill.size ?? sizeFromCapacity(buildCapacity(cleanBuild(prefill.build), config, toMap(materials))) }
      : { ...toFormValues(product, config), ...draft.restored?.values };

  const remove = () => {
    if (!product) return;
    api.remove([product.id]);
    message.success(`Đã xóa ${product.name}`);
    onClose();
  };

  // Các khối form — xếp một cột (điện thoại / màn hẹp) hoặc hai cột (máy tính rộng)
  const head = (
    <>
      {source && <Alert type="info" showIcon title={source} />}
      {draft.restored && (
        <Alert
          type="info"
          showIcon
          title={`Đang tiếp tục sản phẩm nháp lưu lúc ${dayjs(draft.restored.savedAt).format("HH:mm DD/MM")}`}
          description="Form tự lưu nháp khi bạn nhập, đóng form vẫn giữ. Sản phẩm chỉ lên web sau khi bấm Thêm sản phẩm."
        />
      )}
      <ProductPreview />
    </>
  );
  const build = <ProductBuildFields required={!product || !!product.recipe?.length} />;
  const basic = (
    <FormSection title="Thông tin cơ bản" description="Tên, đường dẫn và mô tả hiển thị trên trang sản phẩm.">
      <Form.Item name="name" label="Tên sản phẩm" rules={[{ required: true, whitespace: true, message: "Nhập tên sản phẩm." }]}>
        <Input autoFocus placeholder="VD: Moon Morning" maxLength={80} />
      </Form.Item>
      <Form.Item
        name="slug"
        label="Slug (đường dẫn)"
        extra={slugLocked ? "Đổi slug sẽ làm link cũ của sản phẩm không còn dùng được." : "Tự tạo theo tên — sửa nếu muốn."}
        rules={[
          { required: true, message: "Nhập slug." },
          { pattern: /^[a-z0-9]+(-[a-z0-9]+)*$/, message: "Chỉ dùng chữ thường không dấu, số và dấu gạch ngang." },
        ]}
      >
        <Input prefix={<Typography.Text type="secondary">/products/</Typography.Text>} placeholder="moon-morning" />
      </Form.Item>
      <Form.Item
        name="description"
        label="Mô tả"
        extra="Trên web: dòng trống = đoạn mới, xuống dòng giữ nguyên dòng, dòng bắt đầu bằng • hoặc - thành danh sách (vd • Nốt đầu: Nho đen, lá chanh)."
        style={{ marginBottom: 20 }}
      >
        <Input.TextArea
          autoSize={{ minRows: 4, maxRows: 14 }}
          showCount
          maxLength={2000}
          placeholder="Mùi hương lúc mở nắp và khi đốt, cảm giác, dịp phù hợp… Cách một dòng trống để xuống đoạn mới."
        />
      </Form.Item>
    </FormSection>
  );
  const images = (
    <FormSection title="Hình ảnh" description={`Tối đa ${MAX_IMAGES} ảnh, mỗi ảnh ≤ ${MAX_FILE_MB}MB. Ảnh đầu tiên là ảnh chính — bấm ☆ để đổi.`}>
      <Form.Item name="images" rules={[{ required: true, type: "array", min: 1, message: "Thêm ít nhất một ảnh." }]} style={{ marginBottom: 0 }}>
        <ImageUpload cropHint="trên thẻ sản phẩm và trang chi tiết" />
      </Form.Item>
    </FormSection>
  );
  const show = (
    <FormSection title="Hiển thị">
      <SwitchField name="active" label="Đang bán" description="Tắt để tạm ẩn khỏi web — link cũ sẽ báo không còn bán." />
      <SwitchField name="isNew" label="Nhãn “Mới”" description="Hiện nhãn Mới trên thẻ sản phẩm." />
      <SwitchField name="isFeatured" label="Nổi bật" description="Ưu tiên ở trang chủ và sắp xếp “Nổi bật”." last />
    </FormSection>
  );
  const stats = product && (
    <FormSection title="Số liệu" description="Tự cập nhật từ đơn hàng và đánh giá — không sửa được.">
      <Descriptions
        size="small"
        column={{ xs: 1, sm: 2 }}
        items={[
          { key: "sold", label: "Đã bán", children: formatNumber(product.sold) },
          { key: "rating", label: "Đánh giá", children: <RatingText product={product} /> },
          { key: "created", label: "Tạo ngày", children: product.createdAt },
          { key: "updated", label: "Cập nhật", children: product.updatedAt },
        ]}
      />
    </FormSection>
  );

  return (
    <Drawer
      open={open}
      onClose={requestClose}
      title={product ? "Sửa sản phẩm" : prefill ? "Tạo sản phẩm trưng bày" : "Thêm sản phẩm"}
      size={screens.sm === false ? "100%" : wide ? 1120 : 680}
      destroyOnHidden
      styles={{ header: { background: "#fff" }, body: { padding: 16 }, footer: { background: "#fff" } }}
      footer={
        <Flex gap={8} align="center">
          {product && (
            <Popconfirm
              title={`Xóa “${product.name}”?`}
              description="Không thể hoàn tác. Đơn hàng cũ vẫn giữ thông tin sản phẩm."
              okText="Xóa"
              okButtonProps={{ danger: true }}
              cancelText="Hủy"
              onConfirm={remove}
            >
              <Button danger type="text" icon={<DeleteOutlined />}>
                Xóa
              </Button>
            </Popconfirm>
          )}
          {drafting && (dirty || draft.restored) && (
            <Button danger type="text" icon={<DeleteOutlined />} onClick={discardDraft}>
              Bỏ nháp
            </Button>
          )}
          {(dirty || draft.restored) && (
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>
              {drafting ? "Đã lưu nháp" : "Có thay đổi chưa lưu"}
            </Typography.Text>
          )}
          <Button onClick={requestClose} style={{ marginLeft: "auto" }}>
            Hủy
          </Button>
          <Button type="primary" loading={saving} onClick={() => form.submit()}>
            {product ? "Lưu thay đổi" : prefill ? "Tạo sản phẩm trưng bày" : "Thêm sản phẩm"}
          </Button>
        </Flex>
      }
    >
      {ready ? (
        <Form
          form={form}
          layout="vertical"
          initialValues={withCategory(initial(), categories.find((c) => !c.hidden)?.id, new Set(concepts.byId.keys()))}
          onFinish={finish}
          onValuesChange={(changed: Partial<ProductFormValues>) => {
            setDirty(true);
            draft.touch();
            if ("slug" in changed) setSlugLocked(true);
            else if ("name" in changed && !slugLocked) form.setFieldValue("slug", slugify(changed.name ?? ""));
          }}
          scrollToFirstError={{ behavior: "smooth", block: "center", focus: true }}
        >
          {wide ? (
            // Máy tính rộng: cột trái khai báo sản phẩm (thông tin, nguyên liệu, phân loại, ảnh); cột phải đứng yên khi cuộn: tổng tiền nguyên liệu, giá bán / giá giảm
            <div className="product-form-cols">
              <Flex vertical gap={16} className="product-form-main">
                {head}
                {basic}
                {build}
                <ProductClassifySection />
                {images}
                {show}
                {stats}
              </Flex>
              <Flex vertical gap={16} className="product-form-side" role="complementary" aria-label="Giá sản phẩm">
                <BuildSummary />
                <ProductPriceSection />
              </Flex>
            </div>
          ) : (
            <Flex vertical gap={16}>
              {head}
              {basic}
              {build}
              <BuildSummary />
              <ProductPriceSection />
              <ProductClassifySection />
              {images}
              {show}
              {stats}
            </Flex>
          )}
        </Form>
      ) : (
        <DrawerFormSkeleton />
      )}
    </Drawer>
  );
}
