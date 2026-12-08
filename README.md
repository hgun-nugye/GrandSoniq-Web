<h1 align="center">
  <img src=".github/assets/grandsoniq-web.svg" alt="GrandSoniq Web · Trang quản trị" width="1200">
</h1>

<p align="center">
  <a href="#phạm-vi-quản-trị">Phạm vi</a> ·
  <a href="#quy-trình-vận-hành">Quy trình</a> ·
  <a href="#kiến-trúc">Kiến trúc</a> ·
  <a href="#phát-triển">Phát triển</a>
</p>

GrandSoniq Web là bảng điều khiển dành cho đội ngũ vận hành ứng dụng nghe nhạc GrandSoniq. Admin quản lý quyền nghe và trạng thái tài khoản. Editor kiểm duyệt nội dung và quyết định banner, playlist nổi bật, bảng xếp hạng nào xuất hiện trên Android.

> [!NOTE]
> Dự án đang ở giai đoạn thiết kế. Repository hiện chứa tài liệu định hướng cho frontend quản trị.

## Phạm vi quản trị

| Màn hình | Công việc chính | Quyền |
| --- | --- | --- |
| **Tổng quan** | Xem lượt nghe, nội dung chờ duyệt, báo cáo đang mở và thao tác gần đây | Admin, Editor |
| **Người dùng** | Tìm theo tên, email hoặc UID. Xem gói hiệu lực và vai trò. Khóa hoặc mở khóa tài khoản, kèm lý do | Admin |
| **Kiểm duyệt** | Xem hàng đợi báo cáo và nội dung gửi duyệt. Duyệt, từ chối hoặc gỡ bài hát, playlist và bình luận | Admin, Editor |
| **Biên tập** | Sắp thứ tự banner và playlist nổi bật. Chọn xếp hạng tự động theo lượt nghe hoặc theo thứ tự biên tập | Admin, Editor |
| **Gói và hạn mức** | Chỉnh thời lượng nghe thử, lượt bỏ qua, lượt tạo playlist bằng AI và chất lượng âm thanh được phép | Admin |
| **Nhật ký** | Lọc theo người thực hiện, đối tượng và thời điểm. Xem lý do cùng giá trị trước và sau khi thay đổi | Admin |

**Gói nghe** như Free và Premium quy định tính năng trên ứng dụng. **Vai trò quản trị** như Admin và Editor quy định thao tác trên web.

## Quy trình vận hành

### Xử lý báo cáo vi phạm

Editor mở báo cáo, kiểm tra nội dung đích và ghi lý do xử lý. Khi chọn **Gỡ nội dung**, backend cập nhật quyết định kiểm duyệt, kết quả báo cáo và nhật ký trong cùng giao dịch. Android áp dụng trạng thái kiểm duyệt khi hiển thị catalog và mở nội dung từ liên kết chia sẻ.

### Xuất bản nội dung lên Android

Editor chọn banner, playlist hoặc thứ tự xếp hạng, lưu bản nháp và xem trước. Khi chọn **Xuất bản**, server kiểm tra các nội dung được tham chiếu rồi phát hành một phiên bản mới. Android đọc bản đã xuất bản sau khi đồng bộ. Thao tác xuất bản lưu lại người thực hiện và thời điểm.

## Kiến trúc

**React + TypeScript + Vite** cho frontend. **Firebase Authentication, Cloud Functions và Cloud Firestore** cho xác thực, xử lý nghiệp vụ và dữ liệu. Web dự kiến triển khai trên Firebase Hosting và dùng chung backend với GrandSoniq Android.

```mermaid
flowchart LR
    Web["Web quản trị"] -->|"Đăng nhập"| Auth["Firebase Authentication"]
    Web -->|"Yêu cầu quản trị"| Functions["Cloud Functions"]
    Functions -->|"Thay đổi và audit log"| Firestore["Cloud Firestore"]
    Firestore -->|"Catalog, nội dung xuất bản, hạn mức"| Android["GrandSoniq Android"]
```

| Tận dụng từ GrandSoniq | Phần tích hợp cho web |
| --- | --- |
| `setAccountRoleAndTier` | Tra cứu tài khoản và thực hiện khóa/mở khóa từ màn hình Người dùng |
| `reviewCatalogSubmission` và `content_reports` | Hàng đợi kiểm duyệt, chi tiết báo cáo và xử lý đồng thời báo cáo với nội dung đích |
| `updateTierQuotaConfig` và `app_config/listening_tiers` | Biểu mẫu chỉnh hạn mức và xem lại thay đổi trước khi lưu. Android đã có luồng đọc cấu hình này |
| `home_banners` và dữ liệu playlist, bài hát | Bản nháp biên tập, API xuất bản và luồng đọc phiên bản đã phát hành trên Android |
| `audit_logs` | Tra cứu nhật ký xuyên suốt các phân hệ. Ghi nhận danh tính từ phiên Firebase và dữ liệu thay đổi tại server |

## Phát triển

<details>
<summary><strong>Cấu trúc frontend dự kiến</strong></summary>

```text
src/
├── app/          # Điều hướng, bố cục và cấu hình ứng dụng
├── auth/         # Phiên đăng nhập và quyền truy cập
├── components/   # Bảng, bộ lọc và hộp thoại dùng chung
├── features/     # Màn hình và API theo từng nghiệp vụ
├── lib/          # Firebase SDK và lớp gọi Cloud Functions
└── styles/       # Token màu, chữ và khoảng cách
```

</details>

**Các mốc triển khai**

1. Tạo frontend và xác thực. Xác minh Admin, Editor và tài khoản người nghe có đúng quyền.
2. Nối quản lý người dùng, hạn mức và nhật ký với backend GrandSoniq.
3. Nối kiểm duyệt và xuất bản với Android. Kiểm tra mỗi thay đổi từ web đến trạng thái hiển thị trong app.
4. Kiểm thử trên môi trường phát triển trước khi triển khai Hosting.

**Đóng góp** · Trong pull request, nêu nghiệp vụ thay đổi, cách kiểm tra và vai trò đã dùng. Đính kèm ảnh nếu thay đổi giao diện. Với luồng tác động đến Android, mô tả kết quả trên cả web và ứng dụng.
