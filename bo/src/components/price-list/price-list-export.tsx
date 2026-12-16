// Tạo và tải file PDF bảng giá (docs/pages/price-list.md). Thư viện PDF + mẫu PDF chỉ tải khi bấm xuất (tách bundle)
import { saveBlob, toJpeg } from "@/components/pdf/pdf-image";
import { priceListFileName, type PriceSection } from "@/lib/price-list";
import type { PriceListPdfProps } from "./price-list-pdf";

// Ảnh vuông trong bảng
const THUMB = 160;

export async function downloadPriceList(props: Omit<PriceListPdfProps, "logo" | "sections"> & { sections: PriceSection[] }) {
  const [{ pdf }, { PriceListPdf }] = await Promise.all([import("@react-pdf/renderer"), import("./price-list-pdf")]);
  const sections = await Promise.all(props.sections.map(async (sec) => ({ ...sec, rows: await Promise.all(sec.rows.map(async (r) => ({ ...r, image: await toJpeg(r.image, THUMB) }))) })));
  const blob = await pdf(<PriceListPdf {...props} sections={sections} logo={`${window.location.origin}/logo-2510-light.png`} />).toBlob();
  saveBlob(blob, priceListFileName());
  return blob.size;
}
