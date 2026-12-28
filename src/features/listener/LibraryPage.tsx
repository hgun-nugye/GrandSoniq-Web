import { useState } from 'react';
import { useAuth } from '@/auth/AuthContext';
import { Artwork } from '@/components/Artwork';
import { DataTable } from '@/components/DataTable';
import { DialogModal } from '@/components/DialogModal';
import { Icon } from '@/components/Icons';
import { EmptyState, PageHeader, SectionBlock } from '@/components/StatusTag';
import { useAudio } from '@/lib/audioContext';
import { useDemoStore } from '@/lib/demoStore';
import type { PlaylistAccess, UserPlaylist } from '@/lib/types';

const ACCESS_LABELS: Record<PlaylistAccess, string> = {
  public: 'Công khai',
  link: 'Chỉ người có liên kết',
  private: 'Riêng tư',
  collab: 'Cộng tác',
};

export function LibraryPage() {
  const { role } = useAuth();
  const { data, artistName, createUserPlaylist, updateUserPlaylist, toggleFavorite } = useDemoStore();
  const { playTrack } = useAudio();

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<UserPlaylist | null>(null);
  const [name, setName] = useState('');
  const [access, setAccess] = useState<PlaylistAccess>('private');
  const [error, setError] = useState('');

  if (role === 'guest') {
    return (
      <>
        <PageHeader title="Thư viện" />
        <EmptyState message="Hãy đăng nhập để lưu bài hát yêu thích và tạo playlist cá nhân." />
      </>
    );
  }

  const favSongs = data.tracks.filter((t) => data.favorites.includes(t.id) && t.status === 'approved');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const tn = name.trim();
    if (!tn) {
      setError('Hãy nhập đầy đủ nội dung bắt buộc.');
      return;
    }
    createUserPlaylist(tn, access, role);
    setCreateOpen(false);
    setName('');
    setError('');
  };

  const handleEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const tn = name.trim();
    if (!tn) {
      setError('Hãy nhập đầy đủ nội dung bắt buộc.');
      return;
    }
    updateUserPlaylist(editing.id, tn, access, role);
    setEditing(null);
    setError('');
  };

  return (
    <>
      <PageHeader
        title="Thư viện cá nhân"
        actions={
          <button
            type="button"
            className="btn primary"
            onClick={() => {
              setName('');
              setAccess('private');
              setError('');
              setCreateOpen(true);
            }}
          >
            <Icon name="plus" />
            Tạo playlist mới
          </button>
        }
      />

      <SectionBlock title={`Playlist của tôi (${data.userPlaylists.length})`}>
        <div className="lib-grid">
          {data.userPlaylists.map((pl) => (
            <article key={pl.id} className="lib-card">
              <h3>{pl.name}</h3>
              <small>
                {ACCESS_LABELS[pl.access] || 'Riêng tư'} · {pl.songs.length} bài hát
              </small>
              <div className="tools">
                <button
                  type="button"
                  className="btn small"
                  onClick={() => {
                    setEditing(pl);
                    setName(pl.name);
                    setAccess(pl.access);
                    setError('');
                  }}
                >
                  Đổi quyền truy cập
                </button>
              </div>
            </article>
          ))}
        </div>
      </SectionBlock>

      <SectionBlock title={`Bài hát yêu thích (${favSongs.length})`}>
        {favSongs.length ? (
          <DataTable
            columns={[
              { label: 'Bài hát', width: 48 },
              { label: 'Nghệ sĩ', width: 24, cls: 'medium' },
              { label: 'Thao tác', width: 28 },
            ]}
            rows={favSongs.map((t) => [
              <button key={t.id} type="button" className="song-info" onClick={() => void playTrack(t.id, role)}>
                <Artwork item={t} />
                <span className="grow">
                  <b className="cut">{t.name}</b>
                </span>
              </button>,
              artistName(t),
              <div key="act" className="tools" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="btn small" onClick={() => void playTrack(t.id, role)}>
                  <Icon name="play" />
                  Phát
                </button>
                <button type="button" className="btn small" onClick={() => toggleFavorite(t.id, role)}>
                  Bỏ thích
                </button>
              </div>,
            ])}
          />
        ) : (
          <EmptyState message="Chưa có bài hát yêu thích nào." />
        )}
      </SectionBlock>

      <DialogModal open={createOpen} title="Tạo playlist mới" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate}>
          <div className="form-grid">
            <label className="field">
              Tên playlist
              <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} />
            </label>
            <label className="field">
              Quyền truy cập
              <select value={access} onChange={(e) => setAccess(e.target.value as PlaylistAccess)}>
                <option value="public">Công khai</option>
                <option value="link">Chỉ người có liên kết</option>
                <option value="private">Riêng tư</option>
                <option value="collab">Cộng tác</option>
              </select>
            </label>
          </div>
          {error ? <p className="error" role="alert">{error}</p> : null}
          <div className="modal-actions">
            <button type="button" className="btn" onClick={() => setCreateOpen(false)}>
              Hủy
            </button>
            <button type="submit" className="btn primary">
              Tạo playlist
            </button>
          </div>
        </form>
      </DialogModal>

      <DialogModal open={!!editing} title="Quyền truy cập playlist" onClose={() => setEditing(null)}>
        <form onSubmit={handleEdit}>
          <div className="form-grid">
            <label className="field">
              Tên playlist
              <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} />
            </label>
            <label className="field">
              Ai có thể xem / chỉnh sửa
              <select value={access} onChange={(e) => setAccess(e.target.value as PlaylistAccess)}>
                <option value="public">Công khai</option>
                <option value="link">Chỉ người có liên kết</option>
                <option value="private">Riêng tư</option>
                <option value="collab">Cộng tác</option>
              </select>
            </label>
          </div>
          {error ? <p className="error" role="alert">{error}</p> : null}
          <div className="modal-actions">
            <button type="button" className="btn" onClick={() => setEditing(null)}>
              Hủy
            </button>
            <button type="submit" className="btn primary">
              Lưu
            </button>
          </div>
        </form>
      </DialogModal>
    </>
  );
}
