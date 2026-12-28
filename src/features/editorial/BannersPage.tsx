import { useState } from 'react';
import { useAuth } from '@/auth/AuthContext';
import { DialogModal } from '@/components/DialogModal';
import { Icon } from '@/components/Icons';
import { PageHeader, StatusTag, TierPill } from '@/components/StatusTag';
import { useDemoStore } from '@/lib/demoStore';
import type { BannerTargetType } from '@/lib/types';

export function BannersPage() {
  const { role } = useAuth();
  const { data, createBanner, toggleBanner, deleteBanner } = useDemoStore();
  const canEdit = role === 'editor';

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [targetType, setTargetType] = useState<BannerTargetType>('news');
  const [attachment, setAttachment] = useState('');
  const [error, setError] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const tt = title.trim();
    if (!tt) {
      setError('Hãy nhập đầy đủ nội dung bắt buộc.');
      return;
    }
    createBanner(tt, subtitle.trim(), targetType, attachment.trim(), role);
    setOpen(false);
    setTitle('');
    setSubtitle('');
    setAttachment('');
    setError('');
  };

  return (
    <>
      <PageHeader
        title="Banner trang chủ"
        actions={
          canEdit ? (
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                setError('');
                setOpen(true);
              }}
            >
              <Icon name="plus" />
              Thêm banner
            </button>
          ) : undefined
        }
      />
      <p className="role-note">
        Quản lý banner tin tức, bài hát, album và playlist nổi bật hiển thị trên trang chủ người nghe.
      </p>
      <div className="banner-grid">
        {data.banners.map((b) => (
          <article key={b.id} className="banner-card">
            <header style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <TierPill tone={b.active ? 'lime' : ''}>
                {b.targetType === 'news'
                  ? 'TIN TỨC'
                  : b.targetType === 'playlist'
                    ? 'PLAYLIST'
                    : b.targetType === 'album'
                      ? 'ALBUM'
                      : b.targetType === 'artist'
                        ? 'NGHỆ SĨ'
                        : 'BÀI HÁT'}
              </TierPill>
              <StatusTag code={b.active ? 'active' : 'draft'} />
            </header>
            <h3>{b.title}</h3>
            <p className="room-meta">{b.subtitle}</p>
            {b.hasAttachment ? <TierPill>Đính kèm: {b.attachmentName}</TierPill> : null}
            {canEdit ? (
              <div className="tools">
                <button type="button" className="btn small" onClick={() => toggleBanner(b.id, role)}>
                  {b.active ? 'Ẩn' : 'Hiện'}
                </button>
                <button type="button" className="btn small danger" onClick={() => deleteBanner(b.id, role)}>
                  Xóa
                </button>
              </div>
            ) : null}
          </article>
        ))}
      </div>

      <DialogModal open={open} title="Tạo banner trang chủ" onClose={() => setOpen(false)}>
        <form onSubmit={handleSave}>
          <div className="form-grid">
            <label className="field">
              Tiêu đề
              <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={100} />
            </label>
            <label className="field">
              Mô tả ngắn
              <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} maxLength={120} />
            </label>
            <label className="field">
              Loại nội dung
              <select value={targetType} onChange={(e) => setTargetType(e.target.value as BannerTargetType)}>
                <option value="news">Tin tức</option>
                <option value="song">Bài hát</option>
                <option value="album">Album</option>
                <option value="playlist">Playlist</option>
                <option value="artist">Nghệ sĩ</option>
              </select>
            </label>
            <label className="field">
              Tệp đính kèm (tùy chọn)
              <input value={attachment} onChange={(e) => setAttachment(e.target.value)} maxLength={100} />
            </label>
          </div>
          {error ? <p className="error" role="alert">{error}</p> : null}
          <div className="modal-actions">
            <button type="button" className="btn" onClick={() => setOpen(false)}>
              Hủy
            </button>
            <button type="submit" className="btn primary">
              Lưu banner
            </button>
          </div>
        </form>
      </DialogModal>
    </>
  );
}
