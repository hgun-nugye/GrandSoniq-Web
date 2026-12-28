import { useCallback, useEffect, useRef } from 'react';
import { Artwork } from '@/components/Artwork';
import { Icon } from '@/components/Icons';
import { useAudio } from '@/lib/audioContext';
import { useDemoStore } from '@/lib/demoStore';
import { formatTime } from '@/lib/format';

export function WaveDeck() {
  const { data, artistName } = useDemoStore();
  const { introSongId, introPlaying, introCurrentTime, introDuration, toggleSample, stepSample, seekSample, closeSample } =
    useAudio();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const song = data.tracks.find((t) => t.id === introSongId);

  const drawWave = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !song) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const scale = window.devicePixelRatio || 1;
    canvas.width = w * scale;
    canvas.height = h * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(scale, scale);
    const count = Math.floor(w / 4);
    const fraction = introDuration > 0 ? introCurrentTime / introDuration : 0;
    const seed = song.id.charCodeAt(1) || 48;
    for (let i = 0; i < count; i++) {
      const barH = 3 + Math.round((h - 6) * (0.62 + 0.38 * Math.cos(0.25 * i)) * (0.6 + 0.4 * Math.sin(i * 8.4 + seed)));
      ctx.fillStyle = i / count < fraction ? '#d1fa59' : '#ffffff80';
      ctx.fillRect(1 + 4 * i, Math.floor((h - barH) / 2), 2, barH);
    }
  }, [introCurrentTime, introDuration, song]);

  useEffect(() => {
    drawWave();
  }, [drawWave]);

  useEffect(() => {
    const onResize = () => drawWave();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [drawWave]);

  if (!song) return null;

  return (
    <div className="deck" aria-label="Trình nghe thử" role="region">
      <div className="deck-track" aria-live="polite">
        <Artwork item={song} />
        <span className="cut">
          {song.name}
          <small className="cut">{artistName(song)}</small>
        </span>
      </div>
      <div className="deck-tools">
        <button type="button" className="icon-btn" title="Bài trước" aria-label="Bài trước" onClick={() => stepSample(-1)}>
          <Icon name="prev" />
        </button>
        <button
          type="button"
          className="intro-play deck-play"
          aria-pressed={introPlaying}
          aria-label={`${introPlaying ? 'Tạm dừng' : 'Nghe thử'} ${song.name} · ${artistName(song)}`}
          onClick={() => void toggleSample(song.id)}
        >
          <Icon name={introPlaying ? 'pause' : 'play'} />
        </button>
        <button type="button" className="icon-btn" title="Bài tiếp theo" aria-label="Bài tiếp theo" onClick={() => stepSample(1)}>
          <Icon name="next" />
        </button>
      </div>
      <div className="deck-progress">
        <span className="elapsed">{formatTime(introCurrentTime)}</span>
        <label className="wave-seek">
          <canvas ref={canvasRef} aria-hidden="true" />
          <input
            type="range"
            min={0}
            max={introDuration || 24}
            step={0.1}
            value={Math.min(introCurrentTime, introDuration || 24)}
            aria-label="Vị trí nghe thử"
            aria-valuetext={`${formatTime(introCurrentTime)} / ${formatTime(introDuration)}`}
            onChange={(e) => seekSample(Number(e.target.value))}
          />
        </label>
        <span className="deck-duration">{formatTime(introDuration)}</span>
      </div>
      <button type="button" className="icon-btn" title="Đóng trình phát" aria-label="Đóng trình phát" onClick={closeSample}>
        <Icon name="close" />
      </button>
    </div>
  );
}
