import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/auth/AuthContext';
import { Artwork } from '@/components/Artwork';
import { DialogModal } from '@/components/DialogModal';
import { Icon } from '@/components/Icons';
import { useAudio } from '@/lib/audioContext';
import { useDemoStore } from '@/lib/demoStore';
import { uid } from '@/lib/format';
import type { Track, TrackKind, TrackStatus } from '@/lib/types';

export function ReleaseFormModal({
  open,
  initialKind,
  editTrackId,
  onClose,
}: {
  open: boolean;
  initialKind?: TrackKind;
  editTrackId?: string;
  onClose: () => void;
}) {
  const { role, setFilter, setQuery } = useAuth();
  const { data, artistName, mutate, saveFiles } = useDemoStore();
  const { currentSongId, stopPlayer, pausePlayer } = useAudio();

  const existing = editTrackId ? data.tracks.find((t) => t.id === editTrackId) : undefined;
  const [kind, setKind] = useState<TrackKind | ''>(existing?.kind || initialKind || '');
  const [name, setName] = useState('');
  const [artist, setArtist] = useState('a0');
  const [genre, setGenre] = useState('Pop');
  const [selectedSongs, setSelectedSongs] = useState<string[]>([]);
  const [artIndex, setArtIndex] = useState(0);
  const [status, setStatus] = useState<TrackStatus>('draft');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState('');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioPreview, setAudioPreview] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setError('');
    setBusy(false);
    setCoverFile(null);
    setAudioFile(null);
    setCoverPreview('');
    setAudioPreview('');
    if (existing) {
      setKind(existing.kind);
      setName(existing.name);
      setArtist(existing.artist);
      setGenre(existing.genre);
      setSelectedSongs(existing.songs || []);
      setArtIndex(existing.art ?? 0);
      setStatus(existing.status === 'ready' && role !== 'artist' ? 'pending' : 'draft');
    } else {
      setKind(initialKind || '');
      setName('');
      setArtist('a0');
      setGenre('Pop');
      setSelectedSongs([]);
      setArtIndex(0);
      setStatus('draft');
    }
  }, [existing, initialKind, open, role]);

  useEffect(() => {
    return () => {
      if (coverPreview) URL.revokeObjectURL(coverPreview);
      if (audioPreview) URL.revokeObjectURL(audioPreview);
    };
  }, [audioPreview, coverPreview]);

  if (!open) return <DialogModal open={false} title="" onClose={onClose} children={null} />;

  if (!kind) {
    return (
      <DialogModal open={open} title="Tạo bản phát hành" onClose={onClose}>
        <div className="split">
          <button type="button" className="btn primary" onClick={() => setKind('Bài hát')}>
            <Icon name="music" />
            Bài hát
          </button>
          <button type="button" className="btn" onClick={() => setKind('Album')}>
            <Icon name="disc" />
            Album
          </button>
        </div>
      </DialogModal>
    );
  }

  const isAlbum = kind === 'Album';
  const isArtist = role === 'artist';
  const publisherId = existing?.publisher || 'p0';
  const people = isArtist ? [data.artists[0]] : data.artists;
  const availableSongs = data.tracks.filter(
    (t) => t.kind === 'Bài hát' && t.status === 'approved' && t.publisher === publisherId && (!isArtist || t.artist === 'a0')
  );
  const submitChoice: [TrackStatus, string] = isArtist ? ['ready', 'Chuyển cho nhà phát hành'] : ['pending', 'Gửi kiểm duyệt'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    setBusy(true);

    try {
      const trimmedName = name.trim();
      const trimmedGenre = genre.trim();
      if (!trimmedName || !trimmedGenre) throw new Error('Hãy nhập đầy đủ nội dung bắt buộc.');
      const comp = data.companies.find((c) => c.id === publisherId);
      if (status !== 'draft' && comp && !comp.active) {
        throw new Error('Nhà phát hành đang bị đình chỉ. Bạn có thể lưu bản nháp.');
      }

      const files: Array<[string, File]> = [];
      let nextCover: string | null = existing && artIndex === existing.art ? (existing.cover ?? null) : null;
      let nextAudio = existing?.audio;
      let nextFileName = existing?.fileName;
      let nextDuration = existing?.duration;

      if (isAlbum) {
        if (status !== 'draft' && !selectedSongs.length) throw new Error('Chọn bài hát cho album trước khi gửi.');
        if (selectedSongs.some((sid) => data.tracks.find((x) => x.id === sid)?.artist !== artist)) {
          throw new Error('Chọn bài hát của nghệ sĩ trong album.');
        }
      } else if (audioFile) {
        if (audioFile.size > 70 * 1024 * 1024) throw new Error('Chọn tệp âm thanh dưới 70 MB.');
        const dur = audioRef.current?.duration;
        if (!dur || !Number.isFinite(dur) || dur <= 0) {
          throw new Error('Hãy đợi tệp âm thanh tải xong hoặc chọn tệp phát được.');
        }
        nextAudio = uid();
        nextFileName = audioFile.name;
        nextDuration = dur;
        files.push([nextAudio, audioFile]);
      } else if (!existing?.id.startsWith('t') && !existing?.audio && status !== 'draft') {
        throw new Error('Cần có tệp âm thanh để gửi duyệt.');
      }

      if (coverFile) {
        if (!['image/png', 'image/jpeg', 'image/webp'].includes(coverFile.type) || coverFile.size > 12 * 1024 * 1024) {
          throw new Error('Chọn ảnh JPG, PNG hoặc WebP dưới 12 MB.');
        }
        try {
          const bitmap = await createImageBitmap(coverFile);
          bitmap.close();
        } catch {
          throw new Error('Tệp ảnh không đọc được.');
        }
        nextCover = uid();
        files.push([nextCover, coverFile]);
      }

      await saveFiles(files);

      const nextTrack: Track = {
        ...(existing ?? { id: uid(), kind, plays: 0, publisher: publisherId, songs: [] }),
        kind,
        name: trimmedName,
        genre: trimmedGenre,
        artist,
        art: artIndex,
        cover: nextCover,
        audio: nextAudio,
        fileName: nextFileName,
        duration: nextDuration,
        songs: isAlbum ? selectedSongs : [],
        status,
        created: Date.now(),
        note: '',
      };

      const msg = status === 'draft' ? 'Lưu bản nháp' : isArtist ? 'Chuyển cho nhà phát hành' : 'Gửi kiểm duyệt';
      mutate(
        (prev) => ({
          ...prev,
          tracks: existing ? prev.tracks.map((t) => (t.id === existing.id ? nextTrack : t)) : [nextTrack, ...prev.tracks],
        }),
        { toast: `${msg} thành công.`, audit: { role, what: msg, target: trimmedName } }
      );
      if (currentSongId === nextTrack.id) stopPlayer();
      setFilter('all');
      setQuery('');
      setBusy(false);
      onClose();
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : 'Không thể lưu thay đổi.');
    }
  };

  return (
    <DialogModal open={open} title={existing ? 'Sửa bản phát hành' : `Thêm ${kind.toLowerCase()}`} onClose={onClose} busy={busy}>
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <label className="field">
            Tên {kind.toLowerCase()}
            <input name="name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} />
          </label>
          <div className="split">
            <label className="field">
              Nghệ sĩ
              <select name="artist" value={artist} onChange={(e) => setArtist(e.target.value)}>
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Thể loại
              <input name="genre" value={genre} onChange={(e) => setGenre(e.target.value)} required maxLength={100} />
            </label>
          </div>

          {isAlbum ? (
            <div className="field">
              Bài hát trong album
              <div className="checklist">
                {availableSongs.length ? (
                  availableSongs.map((t) => (
                    <label key={t.id} className="check-row">
                      <input
                        type="checkbox"
                        checked={selectedSongs.includes(t.id)}
                        onChange={(e) =>
                          setSelectedSongs((prev) => (e.target.checked ? [...prev, t.id] : prev.filter((id) => id !== t.id)))
                        }
                      />
                      <Artwork item={t} />
                      <span>
                        {t.name} · {artistName(t)}
                      </span>
                    </label>
                  ))
                ) : (
                  <small>Chưa có bài hát đã duyệt.</small>
                )}
              </div>
            </div>
          ) : (
            <>
              <label className="field">
                Tệp âm thanh
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    setAudioFile(f);
                    if (audioPreview) URL.revokeObjectURL(audioPreview);
                    setAudioPreview(f ? URL.createObjectURL(f) : '');
                  }}
                />
                <small>{existing?.audio ? existing.fileName : 'MP3, WAV, M4A · Tối đa 70 MB'}</small>
              </label>
              {audioPreview ? (
                <audio ref={audioRef} className="media-preview" controls src={audioPreview} onPlay={pausePlayer} />
              ) : null}
            </>
          )}

          <label className="field">
            Tải ảnh lên
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                const f = e.target.files?.[0] || null;
                setCoverFile(f);
                if (coverPreview) URL.revokeObjectURL(coverPreview);
                setCoverPreview(f ? URL.createObjectURL(f) : '');
              }}
            />
            {coverPreview ? <img className="form-preview" alt="Ảnh xem trước" src={coverPreview} /> : null}
          </label>

          <div className="field">
            Bìa có sẵn
            <div className="art-choices">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <label key={i}>
                  <input
                    type="radio"
                    name="art"
                    aria-label={`Bìa ${i + 1}`}
                    checked={artIndex === i}
                    onChange={() => setArtIndex(i)}
                  />
                  <Artwork item={{ art: i }} />
                </label>
              ))}
            </div>
          </div>

          <label className="field">
            Sau khi lưu
            <select name="status" value={status} onChange={(e) => setStatus(e.target.value as TrackStatus)}>
              <option value="draft">Lưu bản nháp</option>
              <option value={submitChoice[0]}>{submitChoice[1]}</option>
            </select>
          </label>
        </div>

        {error ? <p className="error" role="alert">{error}</p> : null}
        <div className="modal-actions">
          <button type="button" className="btn" disabled={busy} onClick={onClose}>
            Hủy
          </button>
          <button type="submit" className="btn primary" disabled={busy}>
            Lưu bản phát hành
          </button>
        </div>
      </form>
    </DialogModal>
  );
}
