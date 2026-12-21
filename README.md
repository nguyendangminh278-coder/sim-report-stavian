# SIM Report | LME Report Checker & Market Dashboard

[Thị trường](https://nguyendangminh278-coder.github.io/sim-report-stavian/) · [Bản tin](https://nguyendangminh278-coder.github.io/sim-report-stavian/?tab=ban-tin) · [Đọc ảnh giao dịch](https://nguyendangminh278-coder.github.io/sim-report-stavian/?tab=doc-anh) · [Tổng hợp lệnh](https://nguyendangminh278-coder.github.io/sim-report-stavian/?tab=tong-hop-lenh) · [Báo cáo tuần](https://nguyendangminh278-coder.github.io/sim-report-stavian/?tab=bao-cao-tuan)

SIM Report kết hợp [dashboard kim loại](https://github.com/radiant-light-2785/stavian) với công cụ đối soát giao dịch LME trong một ứng dụng.

- **Thị trường** — So sánh tồn kho đồng, nhôm và kẽm trong 7, 30 hoặc 60 phiên. Xem giá giao ngay, giá kỳ hạn ba tháng và chênh lệch giá theo phiên. Lọc tin theo kim loại và mở bài gốc.
- **Bản tin** — Tra cứu 151 bài lưu từ 08/06 đến 20/08/2026 theo ngày, chủ đề, loại đánh giá hoặc từ khóa. Mỗi bài có đường dẫn riêng. Các nhận định phản ánh thời điểm viết.
- **Tin tức AI** — Chọn **Phân tích với AI** để chuyển ngày đang xem sang biểu mẫu lập báo cáo. Người dùng có thể chỉnh khoảng ngày trước khi chạy.
- **Đọc ảnh** — Trích xuất dữ liệu vị thế và hạch toán bằng AI. Kiểm tra dữ liệu, quy đổi lot sang tấn và đối chiếu lãi lỗ trước và sau phí.
- **Báo cáo** — Tổng hợp lệnh từ Excel và sử dụng kết quả để lập báo cáo tuần.

## Dữ liệu

Giá và tồn kho cuối phiên lấy từ Westmetall cho [đồng](https://www.westmetall.com/en/markdaten.php?action=table&field=LME_Cu_cash), [nhôm](https://www.westmetall.com/en/markdaten.php?action=table&field=LME_Al_cash) và [kẽm](https://www.westmetall.com/en/markdaten.php?action=table&field=LME_Zn_cash). Tiêu đề và liên kết bài viết được tổng hợp từ Google News. Giá và tồn kho có thể cập nhật chậm hơn tin tức. Kiểm tra ngày phiên và nguồn trước khi sử dụng.

Bản tin lịch sử dùng `public/ban-tin.json`, tách riêng khỏi dữ liệu cập nhật tự động. Chuyên mục đồng và nhôm ngày 06/07 được đối chiếu theo nội dung và nguồn, hai kỳ báo cáo cùng lưu ngày 15/07 có liên kết riêng.

Dashboard dùng tệp công khai `public/market.json`. Chỉ dữ liệu thị trường công khai được đưa vào tệp này. Nếu nguồn chưa cung cấp dữ liệu, bản dựng có thể sử dụng dữ liệu đã lưu. Chức năng AI sử dụng cấu hình riêng của người dùng. Không đưa khóa API, ảnh giao dịch hay bảng tính nội bộ vào kho mã nguồn.

## Phát triển

Dùng Node.js 22.13 trở lên, pnpm 10 và Python 3.11 trở lên.

```sh
pnpm install --frozen-lockfile
python scripts/market.py
pnpm dev
```

Kiểm tra trước khi triển khai bằng `pnpm run lint`, `pnpm exec tsc --noEmit` và `node --experimental-strip-types --test tests/*.test.ts`. Xem quy trình xuất trang tĩnh trong [Deploy GitHub Pages](.github/workflows/deploy-pages.yml).
