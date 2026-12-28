import { useDemoStore } from '@/lib/useDemoStore';
import { getInitials } from '@/lib/format';
import type { RoleKey, Track } from '@/lib/types';
import { isPlayable } from '@/lib/trend';
import { useAudio } from '@/lib/useAudio';
import { Icon } from '@/components/Icons';

export interface ArtworkSource {
  photo?: number;
  art?: number;
  cover?: string | null;
}

export function Artwork({ item, className = '' }: { item: ArtworkSource; className?: string }) {
  const { mediaURLs } = useDemoStore();
  const isFace = Number.isInteger(item.photo);
  const i = isFace ? (item.photo as number) : (item.art ?? 0);
  const sprite = isFace ? 'faces' : i < 6 ? 'covers' : 'land';
  const index = isFace || i < 6 ? i : i - 6;
  const cols = sprite === 'land' ? 2 : 3;
  const src = item.cover ? mediaURLs.get(item.cover) : undefined;

  return (
    <span
      aria-hidden="true"
      className={`art ${isFace ? 'face' : ''} ${className}`.trim()}
      style={{
        backgroundImage: `var(--${sprite})`,
        backgroundSize: `${cols * 100}% 200%`,
        backgroundPosition: `${((index % cols) * 100) / (cols - 1)}% ${index >= cols ? 100 : 0}%`,
      }}
    >
      {src ? <img alt="" src={src} /> : null}
    </span>
  );
}

export function InitialAvatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <span className="avatar-init" style={{ ['--size' as string]: `${size}px` }} aria-hidden="true">
      {getInitials(name)}
    </span>
  );
}

export function PlayArt({ item, role }: { item: Track; role: RoleKey }) {
  const { currentSongId, playerPlaying, playTrack } = useAudio();
  if (!isPlayable(item)) return <Artwork item={item} />;
  const active = playerPlaying && currentSongId === item.id;
  return (
    <button
      type="button"
      className="play-art"
      aria-label={`Nghe thử ${item.name}`}
      aria-pressed={active}
      onClick={(e) => {
        e.stopPropagation();
        void playTrack(item.id, role);
      }}
    >
      <Artwork item={item} />
      <span className="listen-icon">
        <Icon name={active ? 'pause' : 'play'} />
      </span>
    </button>
  );
}
