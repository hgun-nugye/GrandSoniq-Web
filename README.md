# GrandSoniq Web (SPA)

Ứng dụng web **Single Page Application (SPA)** xây dựng bằng **React 19 + TypeScript + Vite 6**, tái hiện trọn vẹn giao diện và luồng tương tác của bản demo **GrandSoniq**:

1. **Trang khám phá công khai (`#index`)**: Hero carousel toàn màn hình với ảnh sân khấu, thanh tìm kiếm pill, tab *Đang thịnh hành / Mới phát hành*, dải bìa nhạc cuộn ngang, trình phát nghe thử dạng **sóng âm Canvas (`WaveDeck`)**, khu vực *Playlist chọn lọc*, *Nghệ sĩ nổi bật*, *Album mới*, modal hồ sơ nghệ sĩ/album và footer có biểu tượng sóng âm chuyển động.
2. **Không gian làm việc đa vai trò (`#<role>/<page>`)**: Giao diện nền xanh ngọc chuyển sắc tối, topbar kính mờ kèm tìm kiếm nhanh `Ctrl+K`, bộ chuyển nhanh **9 vai trò**, sidebar phân nhóm với icon badge màu, biểu đồ lượt nghe **Canvas Bezier** tương tác + xuất CSV, thẻ phát hành màu pastel mặt nạ ảnh, 3 bảng xếp hạng gradient và **Mini Player đĩa quay Vinyl** (ẩn với Admin & tài khoản bị khóa).

---

## Cấu trúc thư mục dự án

```text
GrandSoniq-Web/
├── .github/
│   ├── PULL_REQUEST_TEMPLATE.md      # Mẫu mô tả Pull Request
│   └── workflows/
│       └── ci.yml                    # GitHub Actions CI chạy lint, typecheck, test & build
├── index.html                        # Trang HTML gốc, tiêu đề & favicon logo GrandSoniq
├── package.json                      # Scripts (dev, lint, test, typecheck, build) & dependencies
├── eslint.config.js                  # Cấu hình ESLint 9 (TypeScript, React Hooks, React Refresh)
├── tsconfig.json                     # Cấu hình TypeScript (strict mode, alias @/*)
├── vite.config.ts                    # Cấu hình Vite + React plugin + alias @ -> src
├── .env.example                      # Biến môi trường mẫu cho kết nối Firebase sau này
├── public/
│   ├── favicon.svg                   # Favicon SVG dự phòng
│   └── assets/                       # Tài nguyên ảnh & font tĩnh (đã tách khỏi HTML demo)
│       ├── logo.png                  # Logo GrandSoniq
│       ├── concert.jpg               # Ảnh nền hero slide 1 & spotlight
│       ├── gig.jpg                   # Ảnh nền hero slide 2 & biểu đồ lượt nghe
│       ├── city.jpg                  # Ảnh nền hero slide 3 & spotlight nhà phát hành
│       ├── covers.jpg                # Sprite 3×2 ảnh bìa bài hát/playlist
│       ├── land.jpg                  # Sprite 2×2 ảnh bìa mở rộng
│       ├── faces.jpg                 # Sprite 3×2 ảnh đại diện nghệ sĩ
│       └── fonts/                    # Font biến thiên Inter (vietnamese, latin-ext, latin)
│           ├── inter-vietnamese.woff2
│           ├── inter-latin-ext.woff2
│           └── inter-latin.woff2
└── src/
    ├── main.tsx                      # Điểm khởi chạy React & nạp hệ thống CSS
    ├── vite-env.d.ts                 # Khai báo kiểu cho Vite client
    ├── styles/                       # Hệ thống giao diện CSS tách module
    │   ├── tokens.css                # @font-face Inter, biến màu, sprite vars, modal/form/toast
    │   ├── intro.css                 # Toàn bộ style cho trang khám phá công khai (#intro)
    │   └── console.css               # Toàn bộ style cho không gian đa vai trò (#console-app)
    ├── app/                          # Khung ứng dụng, layout & điều hướng tổng
    │   ├── App.tsx                   # Gắn Providers & chuyển đổi giữa Intro / Console
    │   ├── ConsoleLayout.tsx         # Topbar, Sidebar rail, Mini Player, Global dialogs & routes
    │   ├── config.ts                 # Thông tin cấu hình ứng dụng (tên, version, store key)
    │   └── routes.ts                 # Re-export định nghĩa vai trò, trang & điều hướng
    ├── auth/                         # Phân quyền RBAC & ngữ cảnh tài khoản
    │   ├── permissions.ts            # 9 vai trò, 22 trang, menu theo vai trò, accessSummary & checkPerm
    │   ├── useAuth.ts                # AuthContext & hook useAuth tách riêng cho Fast Refresh
    │   ├── AuthContext.tsx           # Quản lý route hash (#<role>/<page>), lịch sử Back/Forward & filter
    │   └── AccessModal.tsx           # Hộp thoại chọn tài khoản trải nghiệm (#access)
    ├── lib/                          # Dữ liệu mẫu, âm thanh & lưu trữ trình duyệt
    │   ├── types.ts                  # Kiểu dữ liệu TypeScript cho toàn bộ thực thể
    │   ├── format.ts                 # Hàm tiện ích (chuẩn hóa tiếng Việt, số, ngày, giờ, status labels)
    │   ├── mediaDb.ts                # Tổng hợp nhạc WAV mẫu (sampleWave) & lưu tệp bằng IndexedDB
    │   ├── seedData.ts               # Cấu hình mặc định & bộ dữ liệu khởi tạo demo (initialData)
    │   ├── trend.ts                  # Tính chuỗi lượt nghe, xuất CSV & helper kiểm tra bài phát được
    │   ├── useDemoStore.ts           # DemoStoreContext & hook useDemoStore
    │   ├── demoStore.tsx             # Kho dữ liệu demo (localStorage), audit log & toàn bộ mutations
    │   ├── useAudio.ts               # AudioEngineContext & hook useAudio
    │   ├── audioContext.tsx          # Engine âm thanh hợp nhất (Intro WaveDeck & Console Mini Player)
    │   └── firebase.ts               # Khung sẵn sàng kết nối Firebase SDK khi triển khai backend
    ├── __tests__/                    # Unit tests bằng Vitest
    │   ├── permissions.test.ts       # Kiểm thử ma trận phân quyền 9 vai trò
    │   └── core.test.ts              # Kiểm thử helpers định dạng, sampleWave, seed data & trend
    ├── components/                   # Thành phần UI dùng chung
    │   ├── Icons.tsx                 # Bộ icon SVG đồng nhất theo thiết kế GrandSoniq
    │   ├── Artwork.tsx               # Hiển thị ảnh bìa/avatar từ sprite hoặc ảnh tải lên + nút play hover
    │   ├── StatusTag.tsx             # Tag trạng thái, TierPill, EmptyState, PageHeader, SectionBlock
    │   ├── DataTable.tsx             # Bảng responsive, FilterTabs, SearchField, PeriodPicker
    │   ├── PerformanceChart.tsx      # Biểu đồ đường cong Bezier tương tác (Canvas) + xuất CSV
    │   ├── DialogModal.tsx           # Wrapper <dialog> chuẩn truy cập (Esc, click backdrop) + InfoList
    │   └── Toast.tsx                 # Thông báo nổi toàn cục
    └── features/                     # Các màn hình nghiệp vụ tách theo module
        ├── intro/                    # Trang khám phá công khai
        │   ├── IntroPage.tsx         # Carousel hero, tìm kiếm, dải bài hát, playlist, nghệ sĩ, album
        │   ├── WaveDeck.tsx          # Thanh nghe thử dạng sóng âm Canvas ở cuối trang Intro
        │   ├── MusicProfileModal.tsx # Hộp thoại hồ sơ nghệ sĩ / album kèm danh sách bài phát được
        │   └── IntroFooter.tsx       # Footer có SVG sóng âm chuyển động & dialog giới thiệu/điều khoản
        ├── overview/                 # Trang tổng quan thích ứng theo từng vai trò
        │   ├── OverviewPage.tsx      # Trang chủ Admin, Publisher, Artist, Editor, Listener & Locked
        │   └── StudioBlocks.tsx      # MediaHero, SpotlightCard, ReleaseStrip, TopSongsCard, PeopleRank, StatusPanel
        ├── catalog/                  # Kho nhạc, kiểm duyệt & bản phát hành
        │   ├── TracksPage.tsx        # Danh sách dùng cho releases, review và catalog
        │   ├── TopChartsPage.tsx     # Bảng xếp hạng lượt nghe theo kỳ (7/28/90 ngày)
        │   ├── TrackDetailModal.tsx  # Chi tiết bài hát/album, phát thử, duyệt/từ chối/gỡ & yêu thích
        │   └── ReleaseFormModal.tsx  # Tạo/sửa bài hát/album kèm upload ảnh & audio vào IndexedDB
        ├── users/                    # Người dùng, đơn vị phát hành & nghệ sĩ
        │   ├── UsersPage.tsx         # Quản lý tài khoản, vai trò & khóa/mở khóa
        │   ├── PublishersPage.tsx    # Danh sách nhà phát hành (Admin) & thông tin đơn vị (Publisher)
        │   └── ArtistsPage.tsx       # Thư mục nghệ sĩ (Editor) & hồ sơ nghệ sĩ (Artist)
        ├── moderation/               # Kiểm duyệt phản hồi & yêu cầu chỉnh sửa
        │   ├── ReportsPage.tsx       # Xử lý báo cáo vi phạm / lỗi ứng dụng / góp ý
        │   └── ArtistReportsPage.tsx # Nghệ sĩ gửi & nhà phát hành phản hồi yêu cầu sửa bài hát
        ├── editorial/                # Biên tập nội dung trang khám phá
        │   ├── CurationPage.tsx      # Chọn playlist tiêu điểm, biên tập & sắp xếp BXH
        │   └── BannersPage.tsx       # Tạo, ẩn/hiện & xóa banner trang chủ
        ├── tiers/                    # Chính sách gói & doanh thu
        │   ├── TiersPage.tsx         # Chỉnh sửa hạn mức Khách / Free / Premium
        │   └── OrdersPage.tsx        # Danh sách & chi tiết giao dịch Premium
        ├── system/                   # Quản trị hệ thống & nhật ký
        │   ├── GenresPage.tsx        # Quản lý thể loại (chặn xóa khi còn bài hát tham chiếu)
        │   ├── RoomsPage.tsx         # Phòng nghe chung Live Jam (tạo / đóng / khóa chủ phòng)
        │   ├── ExportsPage.tsx       # Nhật ký xuất dữ liệu cá nhân ẩn danh
        │   └── AuditPage.tsx         # Nhật ký hoạt động toàn hệ thống
        └── listener/                 # Thư viện & cài đặt cá nhân
            ├── LibraryPage.tsx       # Playlist cá nhân & danh sách bài hát yêu thích
            └── SettingsPage.tsx      # Hồ sơ, mật khẩu, xuất JSON, chất lượng, EQ, Crossfade & đĩa quay
```

---

## Giải thích nhanh vai trò từng thư mục

| Thư mục | Vai trò chính |
| --- | --- |
| `public/assets/` | Chứa ảnh sân khấu, sprite ảnh bìa/nghệ sĩ, logo và bộ font Inter bản địa hóa để Vite phục vụ trực tiếp với tốc độ cao. |
| `src/styles/` | Tách riêng design tokens, style trang khám phá công khai và style không gian đa vai trò để dễ bảo trì. |
| `src/app/` | Tổ chức khung SPA, shell topbar/sidebar/mini-player và kết nối các trang nghiệp vụ theo route hash. |
| `src/auth/` | Định nghĩa ma trận quyền của 9 vai trò, quản lý điều hướng kèm lịch sử duyệt trang và modal đăng nhập trải nghiệm. |
| `src/lib/` | Lưu trữ dữ liệu mẫu (`localStorage` + `IndexedDB`), bộ sinh âm thanh WAV trực tiếp trên trình duyệt và ngữ cảnh phát nhạc. |
| `src/components/` | Các khối giao diện dùng chung (icon SVG, artwork sprite, bảng dữ liệu, biểu đồ Canvas, modal dialog, toast). |
| `src/features/` | Các nhóm chức năng độc lập theo miền nghiệp vụ (`intro`, `overview`, `catalog`, `users`, `moderation`, `editorial`, `tiers`, `system`, `listener`). |

---

## Hướng dẫn cài đặt và chạy demo

### Yêu cầu
- **Node.js** phiên bản 18+ (khuyến nghị 20 hoặc 22/24)
- **npm** đi kèm Node.js

### Các bước chạy

1. Mở terminal tại thư mục dự án:
   ```powershell
   cd G:\H\STUDY\TTNGANH\GrandSoniq-Web
   ```
2. Cài đặt thư viện (nếu chưa cài):
   ```powershell
   npm install
   ```
3. Chạy máy chủ phát triển:
   ```powershell
   npm run dev
   ```
4. Mở URL hiển thị trên terminal (thường là `http://localhost:5173`).

### Các lệnh kiểm tra, test & đóng gói

```powershell
# Kiểm tra quy tắc ESLint (React Hooks, TypeScript, React Refresh)
npm run lint

# Kiểm tra kiểu TypeScript nghiêm ngặt
npm run typecheck

# Chạy bộ unit test (Vitest)
npm test

# Build bản production vào thư mục dist/
npm run build

# Xem thử bản build production
npm run preview
```

### Tự động hóa CI với GitHub Actions
- Workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) kích hoạt trên sự kiện `push` và `pull_request`, tự động cài dependencies bằng `npm ci` trên Node 22 và chạy lần lượt `npm run lint`, `npm run typecheck`, `npm test` và `npm run build`.

---

## 9 vai trò trải nghiệm có sẵn

Nhấn nút **Đăng nhập** trên trang khám phá `#index` hoặc dùng **bộ chuyển vai trò màu lime** trên topbar để chuyển đổi tức thì:

| Vai trò | Route | Điểm nổi bật |
| --- | --- | --- |
| Khách | `#guest/home` | Nghe thử 30s, khám phá trang chủ & BXH công khai |
| Người nghe · Free | `#free/home` | Nghe 128 kbps, giới hạn skip/ngày, thư viện cá nhân, tham gia phòng nghe |
| Người nghe · Premium | `#premium/home` | Lossless, tạo phòng nghe chung, AI Playlist & cài đặt âm thanh đầy đủ |
| Nghệ sĩ | `#artist/home` | Studio nghệ sĩ, đăng bài hát/album (lưu ảnh & audio thật vào IndexedDB), gửi yêu cầu sửa |
| Nhà phát hành | `#publisher/home` | Tổng quan đơn vị, gửi kiểm duyệt, phản hồi yêu cầu chỉnh sửa từ nghệ sĩ |
| Biên tập viên | `#editor/home` | Kiểm duyệt hàng đợi (duyệt Album tự duyệt bài con), xử lý báo cáo, curated playlist, banner & BXH |
| Quản trị viên | `#admin/home` | KPI quản trị, người dùng, nhà phát hành, thể loại (`RESTRICT`), gói hạn mức, giao dịch, phòng nghe & audit log |
| Premium hết hạn | `#expired/home` | Tự động hạ quyền lợi về gói Free kèm thông báo gia hạn |
| Tài khoản bị khóa | `#locked/home` | Màn hình tạm khóa, chặn thao tác và chỉ cho gửi phản hồi hỗ trợ |

---

## Lưu ý về dữ liệu demo
- Mọi thay đổi (duyệt bài, chỉnh sửa gói, thêm thể loại, tạo phòng nghe, lưu playlist, đổi cài đặt...) đều lưu cục bộ trên `localStorage` (`grandsoniq-console-v2`).
- Ảnh bìa và tệp âm thanh bạn tải lên được lưu bền vững bằng **IndexedDB** (`GrandSoniqConsoleDemo`) ngay trong trình duyệt.
- Không cần backend hay Firebase để chạy đầy đủ bản demo; tệp `src/lib/firebase.ts` và `.env.example` đã được chuẩn bị sẵn để tích hợp khi nối hệ thống thật.
