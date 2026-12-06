# ruaxbonz-turbo

Turbo performance patcher + local bot cho Zalo PC. Vá `app.asar` để bật chế độ **Siêu mượt**:
tắt blur/shadow/animation, lazy-render danh sách dài, hoãn tải media, giảm reflow khi quét tin.

## Dùng nhanh (không cần cài)

```bash
npx ruaxbonz-turbo@latest
```

Chạy trong thư mục cài Zalo (hoặc kéo-thả thư mục Zalo vào `ruaxbonz-turbo.exe`).

## Cài toàn cục

```bash
npm install -g ruaxbonz-turbo
ruaxbonz-turbo
```

## Tùy chọn

```bash
ruaxbonz-turbo <duong-dan-Zalo>   # chỉ định thư mục Zalo / app.asar
ruaxbonz-turbo --check            # chỉ kiểm tra, không ghi
ruaxbonz-turbo --restore          # khôi phục từ backup
```

## Cách hoạt động

1. Tự tìm `resources/app.asar` của Zalo (cạnh exe, thư mục hiện tại, đường cài phổ biến).
2. Đọc `pc-dist/index.html`, gỡ bản cũ (nếu có), nhúng CSS + JS tối ưu.
3. Tính lại integrity/hash của ASAR, ghi nguyên tử, tự kiểm tra lại.
4. Tạo backup `app.asar.before-local-bot` (chỉ lần đầu).

Sau khi vá: mở Zalo → **Bot local** → `/menu` → bật **"Siêu mượt"**.

## Lưu ý

- Phải **tắt hẳn Zalo** trước khi vá (file đang bị khóa sẽ báo lỗi và không ghi).
- Bản mod gắn với cấu trúc Zalo hiện tại; nâng version Zalo có thể cần cập nhật lại.
- `--restore` đưa về bản gốc từ backup.

## Cập nhật

```bash
npx ruaxbonz-turbo@latest   # luôn lấy bản mới nhất
```
