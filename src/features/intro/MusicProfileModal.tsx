import { useEffect, useRef } from 'react';
import { Artwork } from '@/components/Artwork';
import { Icon } from '@/components/Icons';
import { useAudio } from '@/lib/audioContext';
import { useDemoStore } from '@/lib/demoStore';
import { formatTime } from '@/lib/format';
import type { Artist, Track } from '@/lib/types';

export function MusicProfileModal({
  selectionKey,
  songs,
  onClose,
}: {
  selectionKey: string | null;
  songs: Track[];
  onClose: () => void;
}) {
  const { data, artistName } = useDemoStore();
  const { introSongId, introPlaying, introContext, startIntroQueue } = useAudio();
  const ref = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (selectionKey && !el.open) {
      el.showModal();
      el.scrollTop = 0;
    } else if (!selectionKey && el.open) {
      el.close();
    }
  }, [selectionKey]);

  const handleBackdrop = (e: React.MouseEvent<HTMLDialogElement>) => {
    const el = ref.current;
    if (!el || e.target !== el) return;
    const box = el.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) {
      onClose();
    }
  };

  if (!selectionKey || !songs.length) {
    return <dialog id="music-profile" ref={ref} aria-labelledby="music-name" onCancel={onClose} />;
  }

  const [type, id] = selectionKey.split('/');
  const isArtist = type === 'artist';
  const item: Artist | Track | undefined = isArtist
    ? data.artists.find((a) => a.id === id)
    : data.tracks.find((t) => t.id === id);

  if (!item) {
    return <dialog id="music-profile" ref={ref} aria-labelledby="music-name" onCancel={onClose} />;
  }

  const note = isArtist
    ? (item as Artist).bio || [...new Set(songs.map((t) => t.genre))].join(' · ')
    : artistName(item as Track);
  const setPlaying = introContext === selectionKey && introPlaying;
  const ctaTitle = isArtist ? 'Nghe ngay' : 'Phát album';

  return (
    <dialog id="music-profile" ref={ref} aria-labelledby="music-name" onCancel={onClose} onClick={handleBackdrop}>
      <button type="button" className="icon-btn" title="Đóng" aria-label="Đóng" onClick={onClose}>
        <Icon name="close" />
      </button>
      <div className="profile-intro">
        <Artwork item={item} />
        <div className="grow">
          <span className="profile-type">{isArtist ? 'Nghệ sĩ' : 'Album'}</span>
          <h2 id="music-name">{item.name}</h2>
          <p>{note}</p>
          <button
            type="button"
            className="pill play-set"
            aria-pressed={setPlaying}
            onClick={() => {
              const same = selectionKey === introContext && songs.some((t) => t.id === introSongId);
              onClose();
              startIntroQueue(selectionKey, songs, same ? introSongId : songs[0].id);
            }}
          >
            <Icon name={setPlaying ? 'pause' : 'play'} />
            <span>{setPlaying ? 'Tạm dừng' : ctaTitle}</span>
          </button>
        </div>
      </div>
      <div className="mix-tracks">
        {songs.map((song, i) => {
          const playing = introSongId === song.id && introPlaying;
          return (
            <button
              key={song.id}
              type="button"
              className="mix-song"
              aria-pressed={playing}
              aria-label={`${playing ? 'Tạm dừng' : 'Phát'} ${song.name} · ${artistName(song)}`}
              onClick={() => {
                onClose();
                startIntroQueue(selectionKey, songs, song.id);
              }}
            >
              <span className="mix-order">{String(i + 1).padStart(2, '0')}</span>
              <Artwork item={song} />
              <span className="grow">
                <strong className="cut">{song.name}</strong>
                <small className="cut">{artistName(song)}</small>
              </span>
              <span className="mix-length">{formatTime(song.duration || 24)}</span>
              <span className="line-play">
                <Icon name={playing ? 'pause' : 'play'} />
              </span>
            </button>
          );
        })}
      </div>
    </dialog>
  );
}
