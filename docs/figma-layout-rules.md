# Quy tắc layout Figma - FoodSave

Tài liệu này ghi lại các token và component UI hiện có trong ứng dụng mobile. Khi dựng màn mới, ưu tiên tái sử dụng chúng thay vì tạo màu, typography hoặc kích thước riêng.

## Nguồn thiết kế

- Token: `mobile/src/theme/index.ts`
- Component dùng chung: `mobile/src/components/ui.tsx`
- Font: Be Vietnam Pro, khai báo trong theme và nạp tại `mobile/src/app/_layout.tsx`

## Design tokens

### Màu sắc

| Vai trò | Token |
|---|---|
| Primary | `colors.primary500` |
| Primary đậm | `colors.primary700` |
| Nền nhấn xanh | `colors.primary50` |
| Accent | `colors.accent500` |
| Nền accent | `colors.accent50` |
| Chữ chính / phụ / mờ | `colors.text`, `colors.textSecondary`, `colors.textTertiary` |
| Nền trang / bề mặt / viền | `colors.bg`, `colors.surface`, `colors.border` |
| Trạng thái | `colors.success`, `colors.warning`, `colors.error`, `colors.info` |

Không khai báo lại các giá trị màu này trong màn hình. Dùng màu semantic từ theme để trạng thái và tương phản nhất quán.

### Typography

Chỉ dùng các variant hiện có từ `type`: `h1`, `h2`, `h3`, `body`, `bodyMedium`, `bodyS`, `bodySMedium`, `button`, `buttonS`, `caption`, `captionMedium`. Font mặc định là Be Vietnam Pro; không gán font khác cho text thường.

### Bo góc, khoảng cách và bóng

- Bán kính: `radius.sm` (8), `radius.md` (12), `radius.lg` (16), `radius.xl` (20), `radius.pill`.
- Gutter màn hình: `space.gutter` (20).
- Bóng card: `shadow.card`; chỉ dùng khi thiết kế cần phân lớp nổi.
- Ưu tiên các giá trị này thay vì thêm token hoặc magic number lặp lại.

## Component và bố cục

- `Screen`: khung trang có safe area; `padded` mặc định tạo gutter ngang 20. Dùng `scroll` cho nội dung dài, `header` cho app bar và `footer` cho CTA cố định.
- `TopAppBar`: cao 56, dùng cho tiêu đề trang và nút quay lại.
- `Card`: nền trắng, viền trung tính, bo góc `radius.lg`, padding mặc định 16. Có thể override cục bộ cho card đặc biệt.
- `Row`: bố cục ngang, căn giữa theo trục dọc, khoảng cách mặc định 8; dùng `between` cho hai đầu hàng.
- `Button`: primary cao 52; size `S` cao 40. Truyền `loading`/`disabled` theo trạng thái thật.
- `Input`: chiều cao 52; dùng helper/error có sẵn thay vì dựng field khác biệt.
- `Chip`: cao 38; dùng trạng thái `selected` cho lựa chọn đơn.
- `Checkbox` và `Radio`: dùng cho lựa chọn phù hợp với tương tác.
- `Footer`: dành cho vùng thao tác cố định; giữ khoảng đệm safe area và có khoảng cách rõ giữa tổng tiền với CTA.

## Quy tắc áp dụng

1. Dùng component từ `@/components/ui` và token từ `@/theme` trước khi tạo style riêng.
2. Giữ safe area, gutter ngang 20 và phân cấp tiêu đề/nội dung/nội dung phụ nhất quán.
3. Với CTA cố định, đặt trong `Screen.footer`; không đặt nút cuối danh sách khiến người dùng phải cuộn mới thao tác được.
4. Chỉ dùng màu trạng thái cho đúng ngữ nghĩa; không truyền giá trị màu tùy ý nếu đã có token tương ứng.
5. Giữ nội dung tiếng Việt UTF-8, không dùng text giả cho trạng thái API hoặc thao tác chưa được hỗ trợ.
6. Các màn nhiều dữ liệu cần có loading, lỗi và empty state; không thay lỗi bằng dữ liệu thành công giả.
