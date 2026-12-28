import { DataTable } from '@/components/DataTable';
import { PageHeader } from '@/components/StatusTag';
import { useDemoStore } from '@/lib/useDemoStore';
import { formatDate } from '@/lib/format';

export function ExportsPage() {
  const { data } = useDemoStore();
  return (
    <>
      <PageHeader title="Nhật ký xuất dữ liệu" />
      <p className="role-note">
        Mọi lượt tải bản sao dữ liệu cá nhân đều được ghi nhận ẩn danh để bảo vệ quyền riêng tư.
      </p>
      <DataTable
        columns={[
          { label: 'Mã yêu cầu', width: 18 },
          { label: 'Tài khoản (ẩn danh)', width: 28 },
          { label: 'Playlist', width: 12, cls: 'medium' },
          { label: 'Yêu thích', width: 14, cls: 'medium' },
          { label: 'Theo dõi', width: 12, cls: 'medium' },
          { label: 'Ngày tạo', width: 16 },
        ]}
        rows={data.exports.map((e) => [
          <b key={e.id}>{e.id}</b>,
          e.uidHash,
          e.playlists,
          e.favorites,
          e.following,
          formatDate(e.at),
        ])}
      />
    </>
  );
}
