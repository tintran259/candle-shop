// Tạo và tải PDF thẻ QR thiệp lời chúc. Thư viện PDF + mẫu chỉ tải khi bấm In (tách bundle)
import { saveBlob } from "@/components/pdf/pdf-image";
import type { Greeting } from "@/lib/greetings/types";

export async function downloadQrTags(greetings: Greeting[]) {
  const [{ pdf }, { QrTagsPdf }] = await Promise.all([import("@react-pdf/renderer"), import("./qr-tags-pdf")]);
  const blob = await pdf(<QrTagsPdf greetings={greetings} logo={`${window.location.origin}/logo-2510-light.png`} />).toBlob();
  saveBlob(blob, greetings.length === 1 ? `the-qr-${greetings[0].code}.pdf` : `the-qr-thiep-${greetings.length}.pdf`);
}
