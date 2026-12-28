import { useState } from 'react';
import { useAuth } from '@/auth/useAuth';
import { accessSummary } from '@/auth/permissions';
import { Artwork } from '@/components/Artwork';
import { DialogModal, InfoList } from '@/components/DialogModal';
import { Icon } from '@/components/Icons';
import { StatusTag } from '@/components/StatusTag';
import { isPlayable } from '@/lib/trend';
import { useAudio } from '@/lib/useAudio';
import { useDemoStore } from '@/lib/useDemoStore';
import { formatDate, formatTime } from '@/lib/format';

function toYouTubeEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace(/^\/+/, '');
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const id = parsed.searchParams.get('v');
      if (id) return `https://www.youtube.com/embed/${id}`;
      if (parsed.pathname.startsWith('/embed/')) return url;
    }
  } catch {
    return null;
  }
  return null;
}

function formatLyricsLines(raw: string): Array<{ time: string; text: string }> {
  return raw
    .split(/\r?\n/)
    .map((line) => {
      const match = line.match(/^\[(\d{1,2}:\d{2})(?:\.\d+)?\]\s*(.*)$/);
      if (match) {
        return { time: match[1], text: match[2].trim() };
      }
      return { time: '', text: line.trim() };
    })
    .filter((entry) => entry.text.length > 0);
}

export function TrackDetailModal({
  trackId,
  onClose,
  onEdit,
}: {
  trackId: string | null;
  onClose: () => void;
  onEdit: (id: string) => void;
}) {
  const { role, activeArtistId, activePublisherId, activeUserId } = useAuth();
  const { data, artistName, companyName, reviewTrack, toggleFavorite, submitArtistReport } = useDemoStore();
  const { currentSongId, playerPlaying, playTrack, stopPlayer, pausePlayer } = useAudio();

  const [decision, setDecision] = useState<'approve' | 'reject' | 'remove' | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'info' | 'video' | 'lyrics'>('info');

  const track = trackId ? data.tracks.find((t) => t.id === trackId) : undefined;
  const closeAll = () => {
    setDecision(null);
    setReportOpen(false);
    setNote('');
    setError('');
    setTab('info');
    onClose();
  };

  if (!track) {
    return <DialogModal open={false} title="" onClose={closeAll} children={null} />;
  }

  if (decision) {
    const label = decision === 'approve' ? 'Duyệt phát hành' : decision === 'reject' ? 'Từ chối' : 'Gỡ nội dung';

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
      reviewTrack(track.id, decision, trimmed, role);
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
          {error ? (
            <p className="error" role="alert">
              {error}
            </p>
          ) : null}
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

  if (reportOpen) {
    const submitPubReport = (e: React.FormEvent) => {
      e.preventDefault();
      setError('');
      const trimmed = note.trim();
      if (!trimmed) {
        setError('Hãy nhập lý do cần nhà phát hành chỉnh sửa.');
        return;
      }
      submitArtistReport(track.id, trimmed, role);
      closeAll();
    };
    return (
      <DialogModal open={!!trackId} title="Báo cáo chỉnh sửa tới nhà phát hành" onClose={closeAll}>
        <form onSubmit={submitPubReport}>
          <div className="form-grid">
            <div className="song-info">
              <Artwork item={track} />
              <span>
                {track.name} · {companyName(track) || 'Nhà phát hành'}
              </span>
            </div>
            <label className="field">
              Lý do / nội dung cần chỉnh sửa
              <textarea
                maxLength={400}
                required
                placeholder="Ví dụ: Cập nhật lời bài hát, sửa tên nghệ sĩ hợp tác, thay ảnh bìa..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
          </div>
          {error ? (
            <p className="error" role="alert">
              {error}
            </p>
          ) : null}
          <div className="modal-actions">
            <button type="button" className="btn" onClick={() => setReportOpen(false)}>
              Hủy
            </button>
            <button type="submit" className="btn primary">
              Gửi yêu cầu
            </button>
          </div>
        </form>
      </DialogModal>
    );
  }

  const s = accessSummary(role);
  const ownsAsArtist = role === 'artist' && track.artist === activeArtistId;
  const ownsAsPublisher = role === 'publisher' && track.publisher === activePublisherId;
  const canReportToPublisher = ownsAsArtist && Boolean(track.publisher);
  const isOwnEditorWork =
    role === 'editor' &&
    Boolean(
      (activeUserId && track.submittedByUid === activeUserId) ||
        (activePublisherId && track.publisher === activePublisherId) ||
        (activeArtistId && track.artist === activeArtistId)
    );
  const canEdit =
    (role === 'admin' || (role === 'editor' && !isOwnEditorWork)) ||
    ownsAsArtist ||
    ownsAsPublisher;
  const canReview =
    (role === 'admin' || (role === 'editor' && !isOwnEditorWork)) &&
    track.status === 'pending';
  const canRemove =
    (role === 'admin' || (role === 'editor' && !isOwnEditorWork)) &&
    track.status === 'approved';
  const canListen =
    !s.isAdminOnly &&
    !s.isLocked &&
    isPlayable(track) &&
    (Boolean(track.audio) || track.id.startsWith('t'));
  const isPlaying = playerPlaying && currentSongId === track.id;
  const isFav = data.favorites.includes(track.id);
  const canFav = !s.isRestrictedDiscoveryLibrary && !s.isLocked && track.status === 'approved';

  const hasVideo = Boolean(track.canvasUrl || track.mvUrl);
  const hasLyricsText = Boolean(track.lyrics && track.lyrics.trim());
  const mvEmbedUrl = track.mvUrl ? toYouTubeEmbedUrl(track.mvUrl) : null;
  const lyricsLines = hasLyricsText ? formatLyricsLines(track.lyrics || '') : [];

  const creditLabels =
    (track.credits || [])
      .map((c) => {
      // Credits label with all 4 roles: main, featured, composer, producer
      const roleLabels: Record<string, string> = {
        main: 'Nghệ sĩ chính',
        featured: 'Nghệ sĩ hợp tác',
        composer: 'Nhạc sĩ',
        producer: 'Nhà sản xuất',
      };
      const nm = data.artists.find((a) => a.id === c.artistId)?.name || (role === 'admin' || role === 'editor' ? c.artistId : 'Nghệ sĩ');
      const rl = roleLabels[c.role] || 'Nghệ sĩ chính';
      return `${nm} (${rl})`;
      })
      .join(', ') || artistName(track);

  const tierLabels = track.audioTiers
    ? [track.audioTiers.normal ? '128k' : '', track.audioTiers.high ? '320k' : '', track.audioTiers.lossless ? 'FLAC' : '']
        .filter(Boolean)
        .join(' / ') || 'Chưa cập nhật'
    : '128k / 320k';

  const isStaffMod = role === 'editor' || role === 'admin';
  const showReviewNote =
    Boolean(track.note) &&
    (track.status !== 'approved' || isStaffMod);
  const pubDisplay = track.publisher
    ? isStaffMod
      ? `${companyName(track) || 'Chưa rõ'} (${track.publisher})`
      : companyName(track) || '—'
    : 'Nghệ sĩ tự phát hành';
  const fields: Array<[string, string]> = [
    ['Đơn vị phát hành', pubDisplay],
    ['Người thực hiện', creditLabels],
    ...(isStaffMod && track.submittedByUid
      ? ([['Người gửi duyệt', `${data.users.find((u) => u.id === track.submittedByUid)?.name || 'Tài khoản'} (${track.submittedByUid})`]] as Array<[string, string]>)
      : []),
    ...(track.kind === 'Bài hát'
      ? ([['Thời lượng', track.duration && track.duration > 0 ? formatTime(track.duration) : 'Chưa cập nhật']] as Array<[string, string]>)
      : []),
    ['Chất lượng âm thanh', tierLabels],
    [
      'Nội dung đính kèm',
      `${track.canvasUrl || track.hasCanvas ? 'Có video Canvas' : 'Chưa có Canvas'} · ${track.mvUrl ? 'Có MV' : 'Chưa có MV'} · ${hasLyricsText || track.hasLyrics ? 'Có lời bài hát' : 'Chưa có lời'}`,
    ],
    ['Ngày cập nhật', formatDate(track.created)],
  ];
  if (track.kind === 'Album') {
    fields.push([
      'Danh sách bài hát',
      track.songs.map((sid) => data.tracks.find((x) => x.id === sid)?.name).filter(Boolean).join(', ') || 'Chưa chọn bài',
    ]);
  }
  if (showReviewNote && track.note) fields.push(['Ý kiến kiểm duyệt', track.note]);

  const activeTab =
    tab === 'video' && !hasVideo ? 'info' : tab === 'lyrics' && !hasLyricsText ? 'info' : tab;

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

      {hasVideo || hasLyricsText ? (
        <div className="track-tabs" role="tablist" aria-label="Chi tiết bản phát hành">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'info'}
            className={activeTab === 'info' ? 'active' : ''}
            onClick={() => setTab('info')}
          >
            Thông tin
          </button>
          {hasVideo ? (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'video'}
              className={activeTab === 'video' ? 'active' : ''}
              onClick={() => setTab('video')}
            >
              Video {track.mvUrl && track.canvasUrl ? '(MV & Canvas)' : track.mvUrl ? '(MV)' : '(Canvas)'}
            </button>
          ) : null}
          {hasLyricsText ? (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'lyrics'}
              className={activeTab === 'lyrics' ? 'active' : ''}
              onClick={() => setTab('lyrics')}
            >
              Lời bài hát
            </button>
          ) : null}
        </div>
      ) : null}

      {activeTab === 'info' ? (
        <InfoList rows={fields} />
      ) : activeTab === 'video' ? (
        <div className="track-video-panel">
          {track.mvUrl ? (
            <div className="video-block">
              <h4>Video MV</h4>
              {mvEmbedUrl ? (
                <iframe
                  className="video-embed"
                  src={mvEmbedUrl}
                  title={`MV ${track.name}`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <video className="video-player" controls playsInline src={track.mvUrl} onPlay={pausePlayer} />
              )}
            </div>
          ) : null}
          {track.canvasUrl ? (
            <div className="video-block">
              <h4>Video Canvas</h4>
              <video
                className="canvas-preview"
                controls
                loop
                muted
                playsInline
                autoPlay
                src={track.canvasUrl}
              />
            </div>
          ) : null}
        </div>
      ) : (
        <div className="lyrics-box">
          {lyricsLines.map((line, idx) => (
            <p key={idx}>
              {line.time ? <span className="lyric-time">{line.time}</span> : null}
              <span>{line.text}</span>
            </p>
          ))}
        </div>
      )}

      <div className="modal-actions">
        {isOwnEditorWork && track.status === 'pending' ? (
          <small className="sub" style={{ marginRight: 'auto' }}>
            Không thể tự kiểm duyệt tác phẩm do chính bạn đăng hoặc quản lý.
          </small>
        ) : null}
        {canListen ? (
          <button type="button" className="btn" id="case-play" onClick={() => void playTrack(track.id, role)}>
            <Icon name={isPlaying ? 'pause' : 'play'} />
            {isPlaying ? 'Tạm dừng' : 'Nghe nhạc'}
          </button>
        ) : null}
        {canFav ? (
          <button type="button" className="btn" onClick={() => toggleFavorite(track.id, role)}>
            {isFav ? 'Bỏ yêu thích' : 'Yêu thích'}
          </button>
        ) : null}
        {canReportToPublisher ? (
          <button
            type="button"
            className="btn"
            onClick={() => {
              setNote('');
              setError('');
              setReportOpen(true);
            }}
          >
            <Icon name="report" />
            Báo cáo NPH chỉnh sửa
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
