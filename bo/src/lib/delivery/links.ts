// Mở Google Maps chỉ đường (trên điện thoại tự mở app Google Maps) — https://developers.google.com/maps/documentation/urls/get-started
// Đích là địa chỉ chữ của đơn: Google tìm địa chỉ Việt Nam (số nhà, hẻm) chính xác hơn tọa độ OpenStreetMap — tọa độ chỉ dùng để xếp thứ tự giao
const BASE = "https://www.google.com/maps/dir/?api=1&travelmode=two-wheeler";

// Từ vị trí hiện tại tới địa chỉ, đi xe máy
export const directionsTo = (address: string) => `${BASE}&destination=${encodeURIComponent(address.trim())}`;

// Số điện thoại → link gọi (bỏ dấu cách, chấm)
export const telLink = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

// Mở địa chỉ trên Google Maps (xem vị trí / chép tọa độ, nguồn sỉ)
export const searchMap = (address: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.trim())}`;
