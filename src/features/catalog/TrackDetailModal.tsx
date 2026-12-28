import { useState } from 'react';
import { useAuth } from '@/auth/useAuth';
import { accessSummary, canModerateRole } from '@/auth/permissions';
import { Artwork } from '@/components/Artwork';
import { DialogModal, InfoList } from '@/components/DialogModal';
import { Icon } from '@/components/Icons';
import { StatusTag } from '@/components/StatusTag';
import { isPlayable } from '@/lib/trend';
import { useAudio } from '@/lib/useAudio';
import { useDemoStore } from '@/lib/useDemoStore';
import { formatDate } from '@/lib/format';
import { ROLES } from '@/auth/permissions';

export function TrackDetailModal({
  trackId,
  onClose,
  onEdit,
}: {
  trackId: string | null;
  onClose: () => void;
  onEdit: (id: string) => void;
}) {
  const { role } = useAuth();
  const { data, artistName, companyName, mutate, toggleFavorite } = useDemoStore();
  const { currentSongId, playerPlaying, playTrack, stopPlayer } = useAudio();

  const [decision, setDecision] = useState<'approve' | 'reject' | 'remove' | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const track = trackId ? data.tracks.find((t) => t.id === trackId) : undefined;
  const closeAll = () => {
    setDecision(null);
    setNote('');
    setError('');
    onClose();
  };

  if (!track) {
    return <DialogModal open={false} title="" onClose={closeAll} children={null} />;
  }

  if (decision) {
    const label = decision === 'approve' ? 'Duyệt phát hành' : decision === 'reject' ? 'Từ chối' : 'Gỡ nội dung';
    const nextStatus = decision === 'approve' ? 'approved' : decision === 'reject' ? 'rejected' : 'removed';

    const submitDecision = (e: React.FormEvent) => {
      e.preventDefault();
      setError('');
      const trimmed = note.trim();
      if (decision !== 'approve' && !trimmed) {
        setError('Hãy nhập đầy đủ nội dung bắt buộc.');
        return;
      }
      if (decision === 'approve') {
        const comp = data.companies.find((c) => c.id === track.publisher);
        if (comp && !comp.active) {
          setError('Đơn vị phát hành đang bị đình chỉ.');
          return;
        }
      }
      mutate(
        (prev) => {
          const reviewer = ROLES[role].displayName;
          const childIds = decision === 'approve' && track.kind === 'Album' ? track.songs : [];
          return {
            ...prev,
            tracks: prev.tracks.map((t) => {
              if (t.id === track.id) {
                return { ...t, note: trimmed, status: nextStatus, created: Date.now(), reviewer };
              }
              if (childIds.includes(t.id) && t.status === 'pending') {
                return { ...t, status: 'approved', reviewer };
              }
              return t;
            }),
          };
        },
        { toast: 'Đã cập nhật trạng thái bản phát hành.', audit: { role, what: label, target: track.name, note: trimmed } }
      );
      if (currentSongId === track.id) stopPlayer();
      closeAll();
    };

    return (
      <DialogModal open={!!trackId} title={label} onClose={closeAll}>
        <form onSubmit={submitDecision}>
          <div className="form-grid">
            <div className="song-info">
              <Artwork item={track} />
              <span>
                {track.name} · {artistName(track)}
              </span>
            </div>
            <label className="field">
              {decision === 'approve' ? 'Ghi chú (tùy chọn)' : 'Lý do'}
              <textarea
                maxLength={400}
                required={decision !== 'approve'}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
          </div>
          {error ? <p className="error" role="alert">{error}</p> : null}
          <div className="modal-actions">
            <button type="button" className="btn" onClick={() => setDecision(null)}>
              Hủy
            </button>
            <button type="submit" className={`btn ${decision === 'approve' ? 'primary' : 'danger'}`}>
              {label}
            </button>
          </div>
        </form>
      </DialogModal>
    );
  }

  const s = accessSummary(role);
  const canEdit = !canModerateRole(role) && ['artist', 'publisher'].includes(role) && ['draft', 'ready', 'rejected'].includes(track.status);
  const canReview = role === 'editor' && track.status === 'pending';
  const canRemove = role === 'editor' && track.status === 'approved';
  const canListen = !s.isAdminOnly && !s.isLocked && isPlayable(track) && (Boolean(track.audio) || track.id.startsWith('t'));
  const isPlaying = playerPlaying && currentSongId === track.id;
  const isFav = data.favorites.includes(track.id);
  const canFav = !s.isRestrictedDiscoveryLibrary && !s.isLocked && track.status === 'approved';

  const creditLabels =
    (track.credits || [])
      .map((c) => {
        const nm = data.artists.find((a) => a.id === c.artistId)?.name || c.artistId;
        const rl = c.role === 'producer' ? 'Nhà sản xuất' : c.role === 'featured' ? 'Hát góp' : 'Nghệ sĩ chính';
        return `${nm} (${rl})`;
      })
      .join(', ') || artistName(track);

  const tierLabels = track.audioTiers
    ? [track.audioTiers.normal ? '128k' : '', track.audioTiers.high ? '320k' : '', track.audioTiers.lossless ? 'FLAC' : '']
        .filter(Boolean)
        .join(' / ')
    : '128k / 320k';

  const fields: Array<[string, string]> = [
    ['Đơn vị phát hành', companyName(track)],
    ['Người thực hiện', creditLabels],
    ['Chất lượng âm thanh', tierLabels],
    ['Nội dung đính kèm', `${track.hasCanvas ? 'Có video Canvas' : 'Chưa có video Canvas'} · ${track.hasLyrics ? 'Có lời bài hát' : 'Chưa có lời'}`],
    ['Ngày cập nhật', formatDate(track.created)],
  ];
  if (track.kind === 'Album') {
    fields.push([
      'Danh sách bài hát',
      track.songs.map((sid) => data.tracks.find((x) => x.id === sid)?.name).filter(Boolean).join(', ') || 'Chưa chọn bài',
    ]);
  }
  if (track.note) fields.push(['Ý kiến kiểm duyệt', track.note]);

  return (
    <DialogModal open={!!trackId} title={track.kind} onClose={closeAll}>
      <div className="detail flex">
        <Artwork item={track} />
        <div className="grow">
          <h2>{track.name}</h2>
          <p className="sub">
            {artistName(track)} · {track.genre}
            {track.isPremium ? ' · PREMIUM' : ''}
          </p>
          <StatusTag code={track.status} />
        </div>
      </div>
      <InfoList rows={fields} />
      <div className="modal-actions">
        {canListen ? (
          <button type="button" className="btn" id="case-play" onClick={() => void playTrack(track.id, role)}>
            <Icon name={isPlaying ? 'pause' : 'play'} />
            {isPlaying ? 'Tạm dừng' : 'Nghe thử'}
          </button>
        ) : null}
        {canFav ? (
          <button type="button" className="btn" onClick={() => toggleFavorite(track.id, role)}>
            {isFav ? 'Bỏ yêu thích' : 'Yêu thích'}
          </button>
        ) : null}
        {canEdit ? (
          <button
            type="button"
            className="btn primary"
            onClick={() => {
              closeAll();
              onEdit(track.id);
            }}
          >
            <Icon name="edit" />
            {track.status === 'ready' && role === 'publisher' ? 'Kiểm tra và gửi duyệt' : 'Chỉnh sửa'}
          </button>
        ) : null}
        {canRemove ? (
          <button type="button" className="btn danger" onClick={() => setDecision('remove')}>
            Gỡ nội dung
          </button>
        ) : null}
        {canReview ? (
          <>
            <button type="button" className="btn danger" onClick={() => setDecision('reject')}>
              Từ chối
            </button>
            <button type="button" className="btn primary" onClick={() => setDecision('approve')}>
              Duyệt phát hành
            </button>
          </>
        ) : null}
      </div>
    </DialogModal>
  );
}
