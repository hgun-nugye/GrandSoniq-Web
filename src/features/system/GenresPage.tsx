import { useState } from 'react';
import { useAuth } from '@/auth/AuthContext';
import { DialogModal } from '@/components/DialogModal';
import { Icon } from '@/components/Icons';
import { PageHeader } from '@/components/StatusTag';
import { useDemoStore } from '@/lib/demoStore';

export function GenresPage() {
  const { role } = useAuth();
  const { data, createGenre, deleteGenre } = useDemoStore();
  const isAdmin = role === 'admin';

  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const tn = name.trim();
      if (!tn) throw new Error('Hãy nhập đầy đủ nội dung bắt buộc.');
      createGenre(tn, role);
      setOpen(false);
      setName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể thêm thể loại.');
    }
  };

  return (
    <>
      <PageHeader
        title="Quản lý thể loại"
        actions={
          isAdmin ? (
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                setError('');
                setName('');
                setOpen(true);
              }}
            >
              <Icon name="plus" />
              Thêm thể loại
            </button>
          ) : undefined
        }
      />
      <p className="role-note">Không thể xóa thể loại khi vẫn còn bài hát đang sử dụng.</p>
      <div className="genre-list">
        {data.genres.map((g) => {
          const count = data.tracks.filter((t) => t.genreId === g.id).length;
          return (
            <div key={g.id} className="genre-row">
              <div>
                <b>{g.name}</b>
                <small>{count} bài hát</small>
              </div>
              {isAdmin ? (
                <button type="button" className="btn small danger" onClick={() => deleteGenre(g.id, role)}>
                  Xóa
                </button>
              ) : null}
            </div>
          );
        })}
      </div>

      <DialogModal open={open} title="Thêm thể loại" onClose={() => setOpen(false)}>
        <form onSubmit={handleSave}>
          <label className="field">
            Tên thể loại
            <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} />
          </label>
          {error ? <p className="error" role="alert">{error}</p> : null}
          <div className="modal-actions">
            <button type="button" className="btn" onClick={() => setOpen(false)}>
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
