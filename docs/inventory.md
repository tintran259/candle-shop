# Kho nguyên liệu: đặc tả dữ liệu & nghiệp vụ

Tài liệu cho người làm **BE**: lưu nguyên liệu, ghi phiếu kho, công thức trừ Kho của sản phẩm / nến theo yêu cầu và trừ kho theo đơn. Trang Thủ công đã bỏ (22/12/2026): công thức chọn thẳng từ Kho ở form sản phẩm và popup Nến theo yêu cầu ([pages/products.md](./pages/products.md#công-thức)).

> **Trạng thái:** bản nháp, chưa có BE. BO đã dựng xong giao diện ở trang `/inventory`, dữ liệu đang lưu tạm trên trình duyệt (`localStorage`, khóa `bo-inventory-v2`).
>
> **Nguồn sự thật trong code** (tài liệu lệch code thì code đúng, hãy sửa tài liệu):
>
> | Nội dung | File |
> |---|---|
> | Kiểu dữ liệu | [`bo/src/lib/inventory/types.ts`](../bo/src/lib/inventory/types.ts) |
> | Dữ liệu mẫu (seed) | [`bo/src/lib/inventory/mock.ts`](../bo/src/lib/inventory/mock.ts) |
> | Mức tồn, nơi dùng, tồn theo cỡ hũ | [`bo/src/lib/inventory/stock.ts`](../bo/src/lib/inventory/stock.ts) |
> | Ghi phiếu kho | `move` trong [`bo/src/hooks/use-inventory.ts`](../bo/src/hooks/use-inventory.ts) |

## Mục lục

1. [Tổng quan](#1-tổng-quan)
2. [Nguyên liệu](#2-nguyên-liệu)
3. [Mức tồn](#3-mức-tồn)
4. [Phiếu kho](#4-phiếu-kho)
5. [Nơi dùng nguyên liệu](#5-nơi-dùng-nguyên-liệu)
6. [Lượng nguyên liệu mỗi hũ](#6-lượng-nguyên-liệu-mỗi-hũ)
7. [Số lượng tối đa & trừ kho theo đơn](#7-số-lượng-tối-đa--trừ-kho-theo-đơn)
8. [API](#8-api)
9. [Lưu trữ (Prisma, gợi ý)](#9-lưu-trữ-prisma-gợi-ý)
10. [BO đã có gì](#10-bo-đã-có-gì)

## 1. Tổng quan

- Kho là nơi **duy nhất** giữ số tồn của xưởng: sáp, tinh dầu, màu, bấc, hũ, nắp, phụ kiện, bao bì.
- Sản phẩm và nến theo yêu cầu **không giữ số tồn**: công thức (`recipe`) chỉ trỏ tới nguyên liệu qua id (mục 5).
- **Số tồn chỉ thay đổi qua phiếu kho** (nhập, xuất, kiểm kê, trừ theo đơn). Mỗi phiếu được lưu lại làm lịch sử, nên luôn biết vì sao số tồn thành như hiện tại.
- Khách trên web **không thấy** tên hay mã nội bộ của kho.

## 2. Nguyên liệu

### 2.1 `Material`

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `id` | `string` | Slug, **cố định sau khi tạo**: công thức sản phẩm, đơn hàng và lịch sử kho trỏ tới id này. |
| `name` | `string` | Tên nội bộ của xưởng. Khách không thấy. |
| `sku` | `string?` | Mã nội bộ hoặc mã nhà cung cấp. |
| `category` | `vessel \| wax \| fragrance \| wick \| dye \| decor \| packaging \| other` | Hũ & nắp, sáp, tinh dầu, bấc, màu nhuộm, trang trí, bao bì, khác. Chỉ để lọc. |
| `unit` | `pcs \| g \| ml` | Đơn vị đếm tồn (mục 2.2). |
| `tracked` | `boolean` | `false` = không đếm tồn, luôn coi là còn hàng. |
| `stock` | `number` | Số nguyên ≥ 0, tính theo `unit`. **Chỉ đổi qua phiếu kho.** |
| `lowStock` | `number` | Dưới ngưỡng này là "sắp hết". Mỗi nguyên liệu một ngưỡng riêng. |
| `unitCost` | `number?` | Giá nhập bình quân mỗi đơn vị, VNĐ, 2 chữ số lẻ. |
| `recipe` | `{ materialId, quantity }[]?` | Xưởng tự sản xuất: lượng từng nguyên liệu cho 1 đơn vị. Không có = mua về. Không được chứa chính nó, trực tiếp hay gián tiếp. |
| `jarType` | `string?` | Loại hũ (vd gốm trụ). Hũ = Hũ & nắp có Loại hũ + Dung tích; nắp không có Loại hũ. |
| `capacity` | `number?` | Dung tích (ml). |
| `fill` | `number?` | Chỉ hũ: gram sáp đổ, trống = 80% dung tích. Form công thức điền sẵn Gram sáp theo số này. |
| `burnHours` | `number?` | Chỉ hũ: giờ cháy, điền sẵn vào sản phẩm. |
| `salePrice` | `number?` | Giá bán 1 đơn vị khi bán kèm đơn: vật dụng kèm đơn bật **Tính tiền khách** điền sẵn giá này ([pages/orders.md](./pages/orders.md#vật-dụng-kèm-đơn)). Drawer nguyên liệu, mục **Bán kèm đơn** (`material/sale-fields.tsx`), có nút **Dùng giá gợi ý** = giá nhập × hệ số gợi ý giá (Cài đặt), làm tròn lên nghìn. |
| `swatch` | `string?` | Màu nhận diện trong bảng kho. |
| `note` | `string?` | |
| `updatedAt` | `string` (ISO) | Cập nhật khi sửa thông tin hoặc có phiếu mới. |

### 2.2 Đơn vị

| `unit` | Tên trên BO | Dùng cho | Ngưỡng sắp hết mặc định |
|---|---|---|---|
| `pcs` | Cái | Hũ, nắp, bấc, khuôn, phụ kiện, bao bì | 10 |
| `g` | Gram | Sáp | 500 |
| `ml` | Mililít | Tinh dầu, màu lỏng | 500 |

Khi tính lượng tiêu hao, `ml` dùng chung công thức với `g` và coi **1ml ≈ 1g**. Tinh dầu thực tế nhẹ hơn nước một chút. Nếu cần chính xác, sau này thêm trường `density` cho nguyên liệu.

### 2.3 Hũ và nắp: mỗi dung tích là một nguyên liệu

Hũ 150ml và hũ 250ml không thay được cho nhau, nên **mỗi dung tích là một nguyên liệu riêng**. Nắp cũng vậy. Quy ước đặt id:

| Món | Id | Tên |
|---|---|---|
| Hũ | `jar-<loại>-<ml>` | `jar-ceramic-150` · "Hũ gốm trụ 150ml" |
| Nắp | `lid-<loại>-<ml>` | `lid-ceramic-150` · "Nắp gỗ hũ gốm 150ml" |

Quy ước này chỉ giúp dễ đọc, BE không dựa vào nó. Hũ nào dùng trong sản phẩm nào do công thức (`recipe`) quyết định.

## 3. Mức tồn

| Mức | Điều kiện | Nhãn |
|---|---|---|
| `untracked` | `tracked = false` | Không theo dõi |
| `out` | `stock ≤ 0` | Hết hàng |
| `low` | `stock < lowStock` | Sắp hết |
| `ok` | còn lại | Còn hàng |

Các mức này dùng chung cho bảng kho, khối "Cần nhập thêm", badge trên menu và thông báo.

## 4. Phiếu kho

### 4.1 `StockMovement`

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `id` | `string` | |
| `materialId` | `string` | |
| `type` | `in \| out \| adjust \| order \| cost` | Xem bảng dưới. |
| `change` | `number` | Lượng thay đổi có dấu: + là tăng, − là giảm. |
| `after` | `number` | Số tồn sau phiếu. |
| `note` | `string?` | Vd "Nhập lô tháng 10 — NCC Hạt Mộc", "Vỡ khi vận chuyển". |
| `orderCode` | `string?` | Mã đơn, khi `type = order` hoặc khi hoàn kho do hủy đơn. |
| `totalCost` | `number?` | Phiếu `in` do admin ghi: tổng tiền lô, 0 = hàng không mất tiền. Phiếu hoàn kho không có. |
| `unitCost` | `number?` | Phiếu `in`: `totalCost ÷ change`. Phiếu `cost`: giá mới. |
| `previousCost` | `number?` | Phiếu `cost`: giá trước khi sửa, không có nếu trước đó chưa có giá. |
| `batch` | `string?` | Phiếu `make`: mã mẻ, chung cho phiếu thành phẩm và các phiếu trừ nguyên liệu của mẻ. |
| `by` | `string` | Người thao tác; "Hệ thống" với phiếu tự động. |
| `at` | `string` (ISO) | |

### 4.2 Các loại phiếu

| `type` | Tên trên BO | Admin nhập | Kết quả |
|---|---|---|---|
| `in` | Nhập thêm | Số lượng nhập | `after = stock + amount` |
| `out` | Xuất / hao hụt | Số lượng xuất (≤ số tồn) | `after = stock − amount` |
| `adjust` | Kiểm kê | Số đếm thực tế | `after = amount` |
| `order` | Theo đơn hàng | (BE tự tạo) | `after = stock − lượng cần cho đơn` (mục 7) |
| `cost` | Sửa giá nhập | Giá mới mỗi đơn vị | `change = 0`, `after = stock`, đổi `Material.unitCost` |
| `make` | Sản xuất | Số lượng làm, tổng chi phí mẻ | Thành phẩm `after = stock + count`, có `totalCost`, `unitCost`; mỗi nguyên liệu trong `recipe` một phiếu `change = −quantity × count`. Thiếu nguyên liệu thì từ chối cả mẻ |

Quy tắc:

- `amount` ≥ 0: nguyên liệu tính theo g / ml nhận số lẻ (BO cho nhập 1 chữ số lẻ, vd 2,5 ml; lưu giữ 2 chữ số lẻ), tính theo cái là số nguyên. Số tồn không bao giờ âm.
- **Phiếu `in` do admin ghi bắt buộc có `totalCost`** (≥ 0; 0 là hàng tặng, mẫu thử). Thiếu thì từ chối (`400`) để giá vốn không sai lặng lẽ. Phiếu hoàn kho do hủy đơn không cần, giá bình quân giữ nguyên.
- **Xuất quá số đang có thì từ chối** (`400`), không tự đưa về 0: hao hụt thật phải được ghi đúng số. Đếm lại thấy lệch thì dùng kiểm kê.
- `change = after − stock` (với `adjust` có thể âm hoặc dương).
- Phiếu `in` / `out` làm số tồn không đổi (vd xuất khi đã hết) thì không ghi.
- Phiếu kiểm kê luôn được ghi, kể cả khi số đếm đúng bằng số tồn: đó là bằng chứng đã kiểm.
- **Không sửa, không xóa phiếu.** Ghi sai thì ghi thêm một phiếu ngược lại.
- Phiếu và số tồn mới phải lưu trong **cùng một transaction**.

## 5. Nơi dùng nguyên liệu

Công thức (`recipe`: `{ materialId, quantity }[]`, lượng cho 1 cây) nằm ở:

| Chỗ | Trường |
|---|---|
| Sản phẩm trưng bày | `Product.recipe` |
| Dòng nến theo yêu cầu trong đơn | `OrderItem.recipe` (bản chụp lúc tạo đơn) |
| Nguyên liệu tự sản xuất | `Material.recipe` |

**Nơi dùng (`usage`):** tính từ công thức sản phẩm và nguyên liệu sản xuất, không lưu riêng. Dùng cho mục "Dùng trong sản phẩm" ở drawer nguyên liệu, bộ lọc "Chưa dùng trong sản phẩm" và cảnh báo khi xóa.

## 6. Lượng nguyên liệu mỗi cây

Form công thức (`bo/src/lib/formula.ts`) quy ra `recipe`:

| Phần | Lượng mỗi cây |
|---|---|
| Hũ | 1 cái |
| Sáp (một hoặc nhiều loại, chia %) | Gram sáp × % |
| Tinh dầu (chia %) | Gram sáp × tỉ lệ tinh dầu × % (tỉ lệ mặc định 8%) |
| Nguyên liệu khác (bấc, nắp, màu, phụ kiện…) | Lượng nhập tay |

Ví dụ hũ gốm 150ml, 120 g sáp đậu nành, Vanilla 70% / Lavender 30%, tỉ lệ 8%:

| Nguyên liệu | Lượng trừ |
|---|---|
| `jar-ceramic-150` | 1 cái |
| `wax-soy` | 120 g |
| `oil-vanilla` | 120 × 0.08 × 70% = 6.72 ml |
| `oil-lavender` | 120 × 0.08 × 30% = 2.88 ml |

## 7. Số lượng tối đa & trừ kho theo đơn

**Số cây tối đa** làm được với một công thức:

```
N = min over mọi nguyên liệu có theo dõi ( floor( stock / lượng cần mỗi hũ ) )
```

BO dùng số này khi tạo đơn để cảnh báo thiếu Kho.

**Trừ kho:**

- Trừ khi đơn chuyển sang **"Đang làm"** (bấm "Bắt đầu làm"). Kho thiếu thì không cho bắt đầu và liệt kê nguyên liệu thiếu. Nến theo yêu cầu trừ theo `OrderItem.recipe`, bản chụp công thức 1 cây lúc tạo đơn. Nến có sẵn trừ theo công thức của sản phẩm (`Product.recipe`: `{ materialId, quantity }[]`, lượng cho 1 cây); sản phẩm chưa có công thức thì không trừ.
- Trong **một transaction**: khóa các dòng nguyên liệu liên quan, kiểm tra lại `stock` đủ (tránh bán âm khi hai đơn cùng lúc), trừ, rồi ghi một phiếu `order` cho mỗi nguyên liệu, kèm `orderCode`.
- Không đủ tồn thì từ chối với mã `outOfStock` cho bước liên quan.
- **Giữ nguyên liệu:** đơn ở trạng thái Đã thanh toán giữ lượng của cả đơn. `stock` không đổi; số dùng được = `stock` − tổng lượng giữ, dùng để kiểm tra khi tạo đơn. BO tính số giữ từ đơn, không lưu riêng. BE nên tính trong cùng transaction để hai đơn không giữ trùng.
- **Xác nhận tiền khi không đủ để giữ:** cảnh báo, admin vẫn xác nhận được vì tiền đã về.
- **Hủy đơn trước khi làm** (chờ thanh toán, đã thanh toán): chưa trừ nên `stock` không đổi, phần giữ tự nhả.
- **Hủy đơn đang làm:** nếu đơn có nến thủ công hoặc đã có phiếu `order`, bắt buộc trả lời "Bạn đã thực hiện làm sản phẩm này chưa?". Đơn toàn nến có sẵn chưa có công thức thì không hỏi.
  - **Chưa làm:** ghi phiếu `in` hoàn lại đúng lượng đã trừ, kèm `orderCode` và note "Hoàn kho do hủy đơn" (`cancelOutcome = returned`).
  - **Đã làm:** không hoàn kho, nến chuyển sang **Sản phẩm hủy đơn** (`cancelOutcome = stocked`).
  - Đơn toàn nến có sẵn đã làm: không hoàn kho, không tạo bản ghi (`cancelOutcome = consumed`).
- **Hủy đơn chờ giao:** nến đã xong nên không hỏi, nến thủ công luôn chuyển sang **Sản phẩm hủy đơn** (`cancelOutcome = stocked`).
- **Hủy sau khi hoàn về:** nến còn tốt thì như chờ giao; nến hỏng chỉ ghi vào đơn, không tạo bản ghi và không ghi phiếu kho.
- Hoàn theo **lượng đã ghi trong phiếu `order` của đơn**, không tính lại từ cấu hình hiện tại, vì cấu hình có thể đã đổi.

**Hai loại sản phẩm:**

- **Sản phẩm trưng bày** (`/products`): mẫu nến hiện trên web để khách đặt, không có số tồn thành phẩm, không kiểm tra Kho khi hiển thị, nguyên liệu tính theo `recipe`.
- **Sản phẩm hủy đơn** (`/cancelled-products`): nến thủ công có thật, chỉ quản lý ở BO, không hiện trên web.
  - Chỉ nến theo yêu cầu mới vào đây. Nến có sẵn đã có ở Sản phẩm trưng bày nên không sinh bản ghi, kể cả trong đơn có cả hai loại.
  - Mỗi dòng nến theo yêu cầu là một bản ghi kèm `quantity`: đơn đặt 2 cây cùng cấu hình là 1 sản phẩm số lượng 2. Tự tạo khi hủy đơn với `cancelOutcome = stocked`.
  - Mỗi bản ghi có 2 cách xử lý, áp dụng cho cả số lượng: **Tạo sản phẩm trưng bày** hoặc **Bỏ**.
  - **Tạo sản phẩm trưng bày:** sang trang Sản phẩm trưng bày, drawer tạo sản phẩm đã điền sẵn thông tin nến và công thức. Chỉ khi tạo thành công, bản ghi mới chuyển sang "Đã tạo trưng bày" và lưu `displayProductId`.
  - Đóng drawer mà không tạo thì bản ghi vẫn là Chờ xử lý.

## 8. API

| Method | Đường dẫn | Mô tả |
|---|---|---|
| `GET` | `/api/admin/inventory` | Danh sách nguyên liệu. Lọc `?status=out\|low\|ok\|untracked\|unused`, `?category=`, `?q=` (tên, sku, id). Sắp xếp `?sort=urgent\|name\|updated`. Mỗi dòng kèm `usage` (sản phẩm đang dùng). |
| `GET` | `/api/admin/inventory/:id` | Một nguyên liệu, kèm `usage` và 20 phiếu gần nhất. |
| `POST` | `/api/admin/inventory` | Tạo nguyên liệu. Nhận `stock` làm tồn ban đầu và ghi phiếu `in` với note "Tồn ban đầu" nếu > 0, kèm `openingTotal` (tiền mua số tồn đó, bắt buộc khi tạo từ Kho có tồn > 0) thì ra `unitCost` ban đầu. |
| `PATCH` | `/api/admin/inventory/:id` | Sửa thông tin. **Không nhận `stock`** (đổi tồn qua phiếu) và không cho đổi `id`. Chỉ nhận `unitCost` với nguyên liệu không theo dõi tồn; có theo dõi tồn thì sửa giá qua phiếu `cost`. |
| `DELETE` | `/api/admin/inventory/:id` | Xóa nguyên liệu. Đang được dùng thì trả `409` kèm danh sách nơi dùng, trừ khi có `?force=true`. |
| `POST` | `/api/admin/inventory/:id/movements` | Ghi phiếu `{ type: "in", amount, totalCost, note? }`, `{ type: "out" \| "adjust", amount, note? }` hoặc `{ type: "cost", unitCost }`. Trả nguyên liệu sau cập nhật và phiếu vừa ghi. |
| `POST` | `/api/admin/inventory/:id/produce` | Sản xuất một mẻ `{ count, totalCost?, note? }`. Bỏ `totalCost` thì tính theo giá nhập bình quân của nguyên liệu, nguyên liệu nào chưa có giá thì từ chối. Trừ nguyên liệu, cộng thành phẩm, ghi các phiếu `make` chung `batch`, tất cả trong một transaction. `POST /api/admin/inventory` nhận thêm `recipe` và `count` để làm mẻ đầu khi tạo. |
| `GET` | `/api/admin/inventory/movements` | Lịch sử phiếu, lọc `?materialId=`, `?type=`, `?orderCode=`, `?batch=`, `?from=lọc `?materialId=`, `?type=`, `?orderCode=`, phân trang, mới nhất trước.to=` (ngày), `?q=` (tên nguyên liệu, ghi chú, mã đơn, mã mẻ), phân trang, mới nhất trước. Trả kèm tổng theo bộ lọc (số phiếu, tiền nhập, số phiếu cộng / trừ tồn) cho trang Phiếu kho. |

**Kiểm tra dữ liệu:**

- `id` dạng `^[a-z0-9]+(-[a-z0-9]+)*$`, không trùng.
- `name` không rỗng; `category` và `unit` thuộc danh sách; `stock`, `lowStock`, `amount` ≥ 0 (g / ml nhận số lẻ, cái là số nguyên).
- **Đổi `unit` của nguyên liệu đang được dùng** làm thay đổi cách trừ kho (vd từ `pcs` sang `g`). Vẫn cho đổi, nhưng trả kèm cảnh báo; BO đã hiện nhắc nhở này.

## 9. Lưu trữ (Prisma, gợi ý)

```prisma
model Material {
  id        String   @id                // slug, cố định
  name      String
  sku       String?
  category  String                      // vessel | wax | fragrance | wick | dye | decor | packaging | other
  unit      String                      // pcs | g | ml
  tracked   Boolean  @default(true)
  stock     Int      @default(0)
  lowStock  Int
  unitCost  Decimal? @db.Decimal(12, 2) // giá nhập bình quân mỗi đơn vị, VNĐ, 2 chữ số lẻ
  recipe    Json?                       // sản xuất: [{ materialId, quantity }] cho 1 đơn vị
  swatch    String?
  note      String?
  updatedAt DateTime @updatedAt
  movements StockMovement[]
}

model StockMovement {
  id         String   @id @default(cuid())
  material   Material @relation(fields: [materialId], references: [id], onDelete: Cascade)
  materialId String
  type       String                     // in | out | adjust | order | cost | make
  change     Int
  after      Int
  note       String?
  orderCode  String?
  totalCost  Int?                       // phiếu nhập: tổng tiền lô, 0 = không mất tiền
  unitCost   Decimal? @db.Decimal(12, 2) // nhập: totalCost ÷ change; sửa giá: giá mới
  previousCost Decimal? @db.Decimal(12, 2) // sửa giá: giá trước đó
  batch      String?                    // sản xuất: mã mẻ
  by         String
  at         DateTime @default(now())
  @@index([materialId, at])
  @@index([orderCode])
  @@index([batch])
}
```

- **Giá nhập:** phiếu nhập có `totalCost` thì BE tính `unitCost` của lô và cập nhật giá bình quân của nguyên liệu trong cùng transaction: (tồn × giá cũ + lượng × giá lô) ÷ tổng. Phiếu `cost` đặt thẳng giá mới và giữ `previousCost`. Giá mẫu trong mock chỉ để tham khảo.
- **Seed** từ `bo/src/lib/inventory/mock.ts` (id khớp công thức sản phẩm mẫu).
- `usage` không lưu riêng: tính từ công thức sản phẩm mỗi lần đọc (dữ liệu nhỏ).
- Nếu không muốn mất lịch sử khi xóa nguyên liệu, đổi `onDelete: Cascade` thành xóa mềm (`deletedAt`).

## 10. BO đã có gì

Trang **Kho nguyên liệu** (`/inventory`):

- **Thống kê:** tổng nguyên liệu, sắp hết, hết hàng, chưa dùng trong sản phẩm.
- **Khối "Cần nhập thêm":** nguyên liệu hết hoặc sắp hết, bấm để mở.
- **Bộ lọc:**
  - trạng thái trên URL (`?status=out|low|ok|untracked|unused`), có số đếm từng trạng thái;
  - tìm theo tên, mã hoặc id; lọc theo loại;
  - sắp xếp "Cần nhập trước" (mặc định), "Tên A–Z", "Mới cập nhật".
- **Bảng:** tồn kho kèm thanh mức, ngưỡng sắp hết, thời gian cập nhật, nút **+** để nhập nhanh.
- **Drawer nguyên liệu** (`?material=<id>` hoặc `?material=new`):
  - số tồn hiện tại và phiếu nhanh: nhập thêm, sản xuất (thành phẩm), xuất, kiểm kê;
  - nguồn: nguyên liệu mua về hoặc sản xuất, kèm công thức "Sản xuất từ";
  - thông tin: tên, mã, loại, đơn vị (Cái / Gram / Mililít), theo dõi tồn hay không, ngưỡng sắp hết, màu, ghi chú;
  - hũ: Sáp đổ, Giờ cháy;
  - danh sách sản phẩm đang dùng, bấm để mở sản phẩm;
  - 20 phiếu gần nhất.
- **Nút "Phiếu kho":** ghi phiếu cho bất kỳ nguyên liệu nào, có xem trước số tồn sau phiếu.
- **Chặn xuất quá tồn** ở cả drawer và modal phiếu, kèm gợi ý dùng Kiểm kê.
- **Cột Tồn kho hiện "Đang giữ · Dùng được"** khi có đơn Đã thanh toán đang giữ nguyên liệu.
- **Tạo nguyên liệu có tồn ban đầu** tự ghi phiếu "Tồn ban đầu".
- **Ô chọn nguyên liệu** tìm không phân biệt dấu ("sap dau" ra "Sáp đậu nành").
- **Phiếu kho:** trang riêng `/inventory/movements` (xem [pages/stock-movements.md](./pages/stock-movements.md)), không hiện trên trang Kho.
- **Ở các chỗ khác:**
  - menu "Kho nguyên liệu" có badge số nguyên liệu hết hàng;
  - chuông thông báo báo hết hàng / sắp hết, bấm mở thẳng trang Kho đã lọc;
  - ô tìm kiếm trên header tìm được nguyên liệu;
