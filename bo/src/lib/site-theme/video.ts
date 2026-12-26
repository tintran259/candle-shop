// Hiển thị video trên Cloudinary (Kho ảnh còn video của hero cũ). Web không còn video nền hero từ 26/12/2026
// Video trên Cloudinary: nén tự động, bề ngang tối đa width, luôn MP4 (mọi trình duyệt chạy được). Video khác giữ nguyên
const CLOUD = /^https:\/\/res\.cloudinary\.com\/.+\/video\/upload\//;
export function videoUrl(src: string, width: number) {
  if (!CLOUD.test(src)) return src;
  return src.replace("/video/upload/", `/video/upload/q_auto,vc_auto,c_limit,w_${width}/`).replace(/\.\w+$/, ".mp4");
}
// Ảnh khung đầu của video (hiện trong lúc video tải / máy bật giảm chuyển động)
export function videoPoster(src: string, width: number) {
  if (!CLOUD.test(src)) return undefined;
  return src.replace("/video/upload/", `/video/upload/so_0,q_auto,c_limit,w_${width}/`).replace(/\.\w+$/, ".jpg");
}
